"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { Channel, User, VoiceParticipant } from "@/types";
import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";
import { apiFetch } from "@/lib/api";
import { formatDuration } from "@/lib/utils";

export interface CallParticipantTileData {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  stream: MediaStream | null;
  isLocal: boolean;
  isMuted: boolean;
  isDeafened: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  isSpeaking: boolean;
}

export interface ActiveCallSession {
  mode: "group" | "dm";
  callId: string;
  channelId?: string;
  spaceId?: string;
  title: string;
  peer?: User;
  callType: "audio" | "video";
  status: "ringing" | "connected";
  startedAt: number | null;
}

export interface IncomingDMCall {
  callId: string;
  callType: "audio" | "video";
  caller: User;
}

interface CallContextValue {
  activeCall: ActiveCallSession | null;
  incomingCall: IncomingDMCall | null;
  participants: CallParticipantTileData[];
  callDuration: number;
  isMuted: boolean;
  isDeafened: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  isMinimized: boolean;
  isSplitChatOpen: boolean;
  spotlightUserId: string | null;
  mediaWarning: string | null;
  joinVoiceChannel: (channel: Channel, spaceId: string) => Promise<void>;
  startDMCall: (peer: User, callType: "audio" | "video") => Promise<void>;
  acceptIncomingCall: (asType: "audio" | "video") => Promise<void>;
  declineIncomingCall: () => void;
  hangUp: () => Promise<void>;
  toggleMute: () => void;
  toggleDeafen: () => void;
  toggleCamera: () => Promise<void>;
  toggleScreenShare: () => Promise<void>;
  setIsMinimized: (v: boolean) => void;
  setIsSplitChatOpen: (v: boolean) => void;
  setSpotlightUserId: (userId: string | null) => void;
  clearMediaWarning: () => void;
}

const CallContext = createContext<CallContextValue | null>(null);

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const { socket } = useSocket();
  const iceServersRef = useRef<RTCIceServer[]>(DEFAULT_ICE_SERVERS);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ iceServers: RTCIceServer[] }>("/api/ice-servers")
      .then((res) => {
        if (Array.isArray(res.iceServers) && res.iceServers.length > 0) {
          iceServersRef.current = res.iceServers;
        }
      })
      .catch(() => {});
  }, [token]);

  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingDMCall | null>(null);
  const [remoteParticipants, setRemoteParticipants] = useState<
    Record<string, Omit<CallParticipantTileData, "isLocal" | "isSpeaking">>
  >({});
  const [speakingIds, setSpeakingIds] = useState<Set<string>>(new Set());
  const [callDuration, setCallDuration] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isSplitChatOpen, setIsSplitChatOpen] = useState(false);
  const [spotlightUserId, setSpotlightUserId] = useState<string | null>(null);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);
  const [localStreamState, setLocalStreamState] = useState<MediaStream | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const activeCallRef = useRef<ActiveCallSession | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserMapRef = useRef<
    Map<string, { analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> }>
  >(new Map());

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    if (!activeCall || activeCall.status !== "connected" || !activeCall.startedAt) {
      setCallDuration(0);
      return;
    }
    const interval = setInterval(() => {
      setCallDuration(Math.floor((Date.now() - activeCall.startedAt!) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeCall]);

  // Real Voice Activity Detection (VAD) via Web Audio API AnalyserNode
  const registerAudioMonitor = useCallback((userId: string, stream: MediaStream | null) => {
    if (!stream || stream.getAudioTracks().length === 0) {
      analyserMapRef.current.delete(userId);
      return;
    }
    try {
      if (!audioCtxRef.current && typeof window !== "undefined") {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyserMapRef.current.set(userId, { analyser, data });
    } catch {
      // AudioContext unavailable
    }
  }, []);

  useEffect(() => {
    if (!activeCall) {
      analyserMapRef.current.clear();
      setSpeakingIds(new Set());
      return;
    }
    const timer = setInterval(() => {
      const active = new Set<string>();
      for (const [uid, entry] of analyserMapRef.current.entries()) {
        entry.analyser.getByteFrequencyData(entry.data);
        let sum = 0;
        for (let i = 0; i < entry.data.length; i++) sum += entry.data[i];
        const avg = sum / entry.data.length;
        if (avg > 14) {
          if (uid === user?.id && isMuted) continue;
          active.add(uid);
        }
      }
      setSpeakingIds(active);
    }, 160);
    return () => clearInterval(timer);
  }, [activeCall, isMuted, user?.id]);

  const acquireMedia = useCallback(
    async (wantVideo: boolean): Promise<MediaStream | null> => {
      setMediaWarning(null);
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setMediaWarning("Browser media devices unavailable. Connected in listen-only mode.");
        return null;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
          video: wantVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        });
        localStreamRef.current = stream;
        setLocalStreamState(stream);
        setIsCameraOn(wantVideo && stream.getVideoTracks().length > 0);
        setIsMuted(false);
        if (user) registerAudioMonitor(user.id, stream);
        return stream;
      } catch {
        if (wantVideo) {
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            localStreamRef.current = audioOnly;
            setLocalStreamState(audioOnly);
            setIsCameraOn(false);
            setIsMuted(false);
            setMediaWarning("Camera unavailable or denied. Joined with microphone only.");
            if (user) registerAudioMonitor(user.id, audioOnly);
            return audioOnly;
          } catch {
            // Fall through
          }
        }
        setIsMuted(true);
        setIsCameraOn(false);
        setMediaWarning("Microphone/camera permission denied or unavailable. Joined in listen-only mode.");
        return null;
      }
    },
    [registerAudioMonitor, user]
  );

  const cleanupMediaAndPeers = useCallback(() => {
    peerConnectionsRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch {
        // ignore
      }
    });
    peerConnectionsRef.current.clear();
    pendingIceRef.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setLocalStreamState(null);
    setRemoteParticipants({});
    setIsScreenSharing(false);
    setIsCameraOn(false);
    setIsMuted(false);
    setIsDeafened(false);
    setIsMinimized(false);
    setIsSplitChatOpen(false);
    setSpotlightUserId(null);
    analyserMapRef.current.clear();
  }, []);

  const sendRenegotiationOffer = useCallback(
    async (targetUserId: string, pc: RTCPeerConnection) => {
      const current = activeCallRef.current;
      if (!socket || !current) return;
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await pc.setLocalDescription(offer);
      if (current.mode === "group" && current.channelId) {
        socket.emit("offer", { targetUserId, channelId: current.channelId, sdp: offer });
      } else if (current.mode === "dm") {
        socket.emit("dm-call:signal", {
          targetUserId,
          callId: current.callId,
          signal: { type: "offer", sdp: offer },
        });
      }
    },
    [socket]
  );

  const createPeerConnection = useCallback(
    (
      targetUserId: string,
      signalChannel: "voice" | "dm",
      channelIdOrCallId: string,
      peerMeta?: { name: string; avatarUrl: string | null; role: string }
    ): RTCPeerConnection => {
      const existing = peerConnectionsRef.current.get(targetUserId);
      if (existing) existing.close();

      const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
      peerConnectionsRef.current.set(targetUserId, pc);

      const activeStream = localStreamRef.current;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => {
          pc.addTrack(track, activeStream);
        });
      }

      if (screenStreamRef.current) {
        const screenTrack = screenStreamRef.current.getVideoTracks()[0];
        if (screenTrack) {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) {
            sender.replaceTrack(screenTrack).catch(() => {});
          } else {
            pc.addTrack(screenTrack, screenStreamRef.current);
          }
        }
      }

      pc.onicecandidate = (ev) => {
        if (!ev.candidate || !socket) return;
        if (signalChannel === "voice") {
          socket.emit("ice-candidate", {
            targetUserId,
            channelId: channelIdOrCallId,
            candidate: ev.candidate,
          });
        } else {
          socket.emit("dm-call:signal", {
            targetUserId,
            callId: channelIdOrCallId,
            signal: { type: "candidate", candidate: ev.candidate },
          });
        }
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams[0] || new MediaStream([ev.track]);
        registerAudioMonitor(targetUserId, stream);
        setRemoteParticipants((prev) => {
          const curr = prev[targetUserId];
          return {
            ...prev,
            [targetUserId]: {
              userId: targetUserId,
              name: curr?.name || peerMeta?.name || "Campus Member",
              avatarUrl: curr?.avatarUrl ?? peerMeta?.avatarUrl ?? null,
              role: curr?.role || peerMeta?.role || "STUDENT",
              stream,
              isMuted: curr?.isMuted ?? false,
              isDeafened: curr?.isDeafened ?? false,
              isCameraOn: stream.getVideoTracks().some((t) => t.enabled) || (curr?.isCameraOn ?? false),
              isScreenSharing: curr?.isScreenSharing ?? false,
            },
          };
        });
      };

      return pc;
    },
    [registerAudioMonitor, socket]
  );

  // Socket signaling listeners
  useEffect(() => {
    if (!socket || !user) return;

    const handleRoomParticipants = async (data: {
      channelId: string;
      participants: VoiceParticipant[];
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;

      for (const p of data.participants) {
        if (p.userId === user.id) continue;
        setRemoteParticipants((prev) => ({
          ...prev,
          [p.userId]: {
            userId: p.userId,
            name: p.name,
            avatarUrl: p.avatarUrl,
            role: p.role,
            stream: prev[p.userId]?.stream || null,
            isMuted: p.isMuted,
            isDeafened: p.isDeafened,
            isCameraOn: p.isCameraOn,
            isScreenSharing: p.isScreenSharing,
          },
        }));

        const pc = createPeerConnection(p.userId, "voice", data.channelId, p);
        const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await pc.setLocalDescription(offer);
        socket.emit("offer", {
          targetUserId: p.userId,
          channelId: data.channelId,
          sdp: offer,
        });
      }
    };

    const handleUserJoined = (data: {
      channelId: string;
      participant: VoiceParticipant;
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      const p = data.participant;
      if (p.userId === user.id) return;
      setRemoteParticipants((prev) => ({
        ...prev,
        [p.userId]: {
          userId: p.userId,
          name: p.name,
          avatarUrl: p.avatarUrl,
          role: p.role,
          stream: prev[p.userId]?.stream || null,
          isMuted: p.isMuted,
          isDeafened: p.isDeafened,
          isCameraOn: p.isCameraOn,
          isScreenSharing: p.isScreenSharing,
        },
      }));
    };

    const handleVoiceParticipantUpdated = (data: {
      channelId: string;
      participant: VoiceParticipant;
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      const p = data.participant;
      if (p.userId === user.id) return;
      setRemoteParticipants((prev) => {
        const curr = prev[p.userId];
        if (!curr) return prev;
        return {
          ...prev,
          [p.userId]: {
            ...curr,
            isMuted: p.isMuted,
            isDeafened: p.isDeafened,
            isCameraOn: p.isCameraOn,
            isScreenSharing: p.isScreenSharing,
          },
        };
      });
    };

    const handleUserLeft = (data: { channelId: string; userId: string }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      const pc = peerConnectionsRef.current.get(data.userId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(data.userId);
      }
      analyserMapRef.current.delete(data.userId);
      setRemoteParticipants((prev) => {
        const next = { ...prev };
        delete next[data.userId];
        return next;
      });
    };

    const handleOffer = async (data: {
      fromUserId: string;
      channelId: string;
      sdp: RTCSessionDescriptionInit;
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      let pc = peerConnectionsRef.current.get(data.fromUserId);
      if (!pc) {
        pc = createPeerConnection(data.fromUserId, "voice", data.channelId);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const queued = pendingIceRef.current.get(data.fromUserId) || [];
      for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
      pendingIceRef.current.delete(data.fromUserId);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", {
        targetUserId: data.fromUserId,
        channelId: data.channelId,
        sdp: answer,
      });
    };

    const handleAnswer = async (data: {
      fromUserId: string;
      channelId: string;
      sdp: RTCSessionDescriptionInit;
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      const pc = peerConnectionsRef.current.get(data.fromUserId);
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const queued = pendingIceRef.current.get(data.fromUserId) || [];
      for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
      pendingIceRef.current.delete(data.fromUserId);
    };

    const handleIceCandidate = async (data: {
      fromUserId: string;
      channelId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      if (activeCallRef.current?.channelId !== data.channelId) return;
      const pc = peerConnectionsRef.current.get(data.fromUserId);
      if (pc && pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } else {
        const list = pendingIceRef.current.get(data.fromUserId) || [];
        list.push(data.candidate);
        pendingIceRef.current.set(data.fromUserId, list);
      }
    };

    // DM Call Signaling
    const handleDmIncoming = (data: IncomingDMCall) => {
      if (activeCallRef.current) {
        socket.emit("dm-call:reject", {
          callerId: data.caller.id,
          callId: data.callId,
          reason: "Busy in another call",
        });
        return;
      }
      setIncomingCall(data);
    };

    const handleDmAccepted = async (data: {
      callId: string;
      callType: "audio" | "video";
      calleeId: string;
    }) => {
      const current = activeCallRef.current;
      if (!current || current.callId !== data.callId || !current.peer) return;

      setActiveCall({
        ...current,
        callType: data.callType,
        status: "connected",
        startedAt: Date.now(),
      });

      const pc = createPeerConnection(current.peer.id, "dm", data.callId, {
        name: current.peer.name,
        avatarUrl: current.peer.avatarUrl,
        role: current.peer.role,
      });
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await pc.setLocalDescription(offer);
      socket.emit("dm-call:signal", {
        targetUserId: current.peer.id,
        callId: data.callId,
        signal: { type: "offer", sdp: offer },
      });
    };

    const handleDmRejected = (data: { callId: string; reason?: string }) => {
      if (activeCallRef.current?.callId !== data.callId) return;
      setMediaWarning(data.reason || "Call was declined");
      cleanupMediaAndPeers();
      setActiveCall(null);
    };

    const handleDmCancelled = (data: { callId: string }) => {
      setIncomingCall((prev) => (prev?.callId === data.callId ? null : prev));
    };

    const handleDmEnded = (data: { callId: string }) => {
      if (activeCallRef.current?.callId !== data.callId) return;
      cleanupMediaAndPeers();
      setActiveCall(null);
    };

    const handleDmSignal = async (data: {
      fromUserId: string;
      callId: string;
      signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
    }) => {
      const current = activeCallRef.current;
      if (!current || current.callId !== data.callId) return;
      let pc = peerConnectionsRef.current.get(data.fromUserId);

      if (data.signal.type === "offer" && data.signal.sdp) {
        if (!pc) {
          pc = createPeerConnection(data.fromUserId, "dm", data.callId, current.peer);
        }
        await pc.setRemoteDescription(new RTCSessionDescription(data.signal.sdp));
        const queued = pendingIceRef.current.get(data.fromUserId) || [];
        for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
        pendingIceRef.current.delete(data.fromUserId);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("dm-call:signal", {
          targetUserId: data.fromUserId,
          callId: data.callId,
          signal: { type: "answer", sdp: answer },
        });
      } else if (data.signal.type === "answer" && data.signal.sdp && pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.signal.sdp));
        const queued = pendingIceRef.current.get(data.fromUserId) || [];
        for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
        pendingIceRef.current.delete(data.fromUserId);
      } else if (data.signal.type === "candidate" && data.signal.candidate) {
        if (pc && pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(data.signal.candidate));
        } else {
          const list = pendingIceRef.current.get(data.fromUserId) || [];
          list.push(data.signal.candidate);
          pendingIceRef.current.set(data.fromUserId, list);
        }
      }
    };

    socket.on("room-participants", handleRoomParticipants);
    socket.on("user-joined", handleUserJoined);
    socket.on("voice:participant-updated", handleVoiceParticipantUpdated);
    socket.on("user-left", handleUserLeft);
    socket.on("offer", handleOffer);
    socket.on("answer", handleAnswer);
    socket.on("ice-candidate", handleIceCandidate);
    socket.on("dm-call:incoming", handleDmIncoming);
    socket.on("dm-call:accepted", handleDmAccepted);
    socket.on("dm-call:rejected", handleDmRejected);
    socket.on("dm-call:cancelled", handleDmCancelled);
    socket.on("dm-call:ended", handleDmEnded);
    socket.on("dm-call:signal", handleDmSignal);

    return () => {
      socket.off("room-participants", handleRoomParticipants);
      socket.off("user-joined", handleUserJoined);
      socket.off("voice:participant-updated", handleVoiceParticipantUpdated);
      socket.off("user-left", handleUserLeft);
      socket.off("offer", handleOffer);
      socket.off("answer", handleAnswer);
      socket.off("ice-candidate", handleIceCandidate);
      socket.off("dm-call:incoming", handleDmIncoming);
      socket.off("dm-call:accepted", handleDmAccepted);
      socket.off("dm-call:rejected", handleDmRejected);
      socket.off("dm-call:cancelled", handleDmCancelled);
      socket.off("dm-call:ended", handleDmEnded);
      socket.off("dm-call:signal", handleDmSignal);
    };
  }, [cleanupMediaAndPeers, createPeerConnection, socket, user]);

  const hangUp = useCallback(async () => {
    const current = activeCallRef.current;
    if (!current) return;

    const elapsed = current.startedAt ? Math.floor((Date.now() - current.startedAt) / 1000) : 0;

    if (current.mode === "group") {
      socket?.emit("leave-room");
    } else if (current.mode === "dm" && current.peer) {
      if (current.status === "ringing") {
        socket?.emit("dm-call:cancel", { targetUserId: current.peer.id, callId: current.callId });
      } else {
        socket?.emit("dm-call:end", { targetUserId: current.peer.id, callId: current.callId });
        try {
          await apiFetch(`/api/dms/${current.peer.id}`, {
            method: "POST",
            body: JSON.stringify({
              content: `📞 ${current.callType === "video" ? "Video" : "Voice"} call ended • Duration ${formatDuration(elapsed)}`,
              isSystem: true,
            }),
          });
        } catch {
          // Ignore log failure
        }
      }
    }

    cleanupMediaAndPeers();
    setActiveCall(null);
  }, [cleanupMediaAndPeers, socket]);

  const joinVoiceChannel = useCallback(
    async (channel: Channel, spaceId: string) => {
      if (!socket || !user) return;
      if (activeCallRef.current?.channelId === channel.id) {
        setIsMinimized(false);
        return;
      }
      if (activeCallRef.current) {
        await hangUp();
      }

      const stream = await acquireMedia(false);
      const session: ActiveCallSession = {
        mode: "group",
        callId: `voice_${channel.id}_${Date.now()}`,
        channelId: channel.id,
        spaceId,
        title: channel.name,
        callType: "audio",
        status: "connected",
        startedAt: Date.now(),
      };
      setActiveCall(session);
      setIsMinimized(false);

      socket.emit("join-room", {
        channelId: channel.id,
        spaceId,
        isMuted: !stream || stream.getAudioTracks().length === 0,
        isDeafened: false,
        isCameraOn: false,
      });
    },
    [acquireMedia, hangUp, socket, user]
  );

  const startDMCall = useCallback(
    async (peer: User, callType: "audio" | "video") => {
      if (!socket || !user) return;
      if (activeCallRef.current) {
        await hangUp();
      }

      await acquireMedia(callType === "video");
      const callId = `dmcall_${user.id}_${peer.id}_${Date.now()}`;
      setActiveCall({
        mode: "dm",
        callId,
        title: peer.name,
        peer,
        callType,
        status: "ringing",
        startedAt: null,
      });
      setRemoteParticipants({
        [peer.id]: {
          userId: peer.id,
          name: peer.name,
          avatarUrl: peer.avatarUrl,
          role: peer.role,
          stream: null,
          isMuted: false,
          isDeafened: false,
          isCameraOn: callType === "video",
          isScreenSharing: false,
        },
      });
      setIsMinimized(false);

      socket.emit("dm-call:invite", {
        targetUserId: peer.id,
        callType,
        callId,
      });
    },
    [acquireMedia, hangUp, socket, user]
  );

  const acceptIncomingCall = useCallback(
    async (asType: "audio" | "video") => {
      if (!incomingCall || !socket || !user) return;
      const call = incomingCall;
      setIncomingCall(null);

      await acquireMedia(asType === "video");

      setActiveCall({
        mode: "dm",
        callId: call.callId,
        title: call.caller.name,
        peer: call.caller,
        callType: asType,
        status: "connected",
        startedAt: Date.now(),
      });
      setRemoteParticipants({
        [call.caller.id]: {
          userId: call.caller.id,
          name: call.caller.name,
          avatarUrl: call.caller.avatarUrl,
          role: call.caller.role,
          stream: null,
          isMuted: false,
          isDeafened: false,
          isCameraOn: call.callType === "video",
          isScreenSharing: false,
        },
      });

      socket.emit("dm-call:accept", {
        callerId: call.caller.id,
        callId: call.callId,
        callType: asType,
      });
    },
    [acquireMedia, incomingCall, socket, user]
  );

  const declineIncomingCall = useCallback(() => {
    if (!incomingCall || !socket) return;
    socket.emit("dm-call:reject", {
      callerId: incomingCall.caller.id,
      callId: incomingCall.callId,
      reason: "Call declined",
    });
    setIncomingCall(null);
  }, [incomingCall, socket]);

  const emitVoiceState = useCallback(
    (
      patch: Partial<{
        isMuted: boolean;
        isDeafened: boolean;
        isCameraOn: boolean;
        isScreenSharing: boolean;
      }>
    ) => {
      const current = activeCallRef.current;
      if (current?.mode === "group" && current.channelId && socket) {
        socket.emit("voice:state-update", {
          channelId: current.channelId,
          ...patch,
        });
      }
    },
    [socket]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    setIsMuted(nextMuted);
    emitVoiceState({ isMuted: nextMuted });
  }, [emitVoiceState, isMuted]);

  const toggleDeafen = useCallback(() => {
    const nextDeaf = !isDeafened;
    setIsDeafened(nextDeaf);
    if (nextDeaf && !isMuted) {
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }
      setIsMuted(true);
      emitVoiceState({ isDeafened: nextDeaf, isMuted: true });
    } else {
      emitVoiceState({ isDeafened: nextDeaf });
    }
  }, [emitVoiceState, isDeafened, isMuted]);

  const toggleCamera = useCallback(async () => {
    const nextCam = !isCameraOn;
    if (nextCam) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        const videoTrack = camStream.getVideoTracks()[0];
        if (!localStreamRef.current) {
          localStreamRef.current = new MediaStream([videoTrack]);
        } else {
          localStreamRef.current.getVideoTracks().forEach((t) => {
            t.stop();
            localStreamRef.current?.removeTrack(t);
          });
          localStreamRef.current.addTrack(videoTrack);
        }
        setLocalStreamState(new MediaStream(localStreamRef.current.getTracks()));

        for (const [peerId, pc] of peerConnectionsRef.current.entries()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) {
            await sender.replaceTrack(videoTrack);
          } else if (localStreamRef.current) {
            pc.addTrack(videoTrack, localStreamRef.current);
            await sendRenegotiationOffer(peerId, pc);
          }
        }

        setIsCameraOn(true);
        emitVoiceState({ isCameraOn: true });
      } catch {
        setMediaWarning("Unable to access camera. Please check browser permissions.");
      }
    } else {
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.stop();
          localStreamRef.current?.removeTrack(t);
        });
        setLocalStreamState(new MediaStream(localStreamRef.current.getTracks()));
      }
      setIsCameraOn(false);
      emitVoiceState({ isCameraOn: false });
    }
  }, [emitVoiceState, isCameraOn, sendRenegotiationOffer]);

  const stopScreenShareInternal = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
    peerConnectionsRef.current.forEach((pc) => {
      const sender = pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        sender.replaceTrack(camTrack).catch(() => {});
      }
    });
    setIsScreenSharing(false);
    emitVoiceState({ isScreenSharing: false });
  }, [emitVoiceState]);

  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      stopScreenShareInternal();
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaWarning("Screen sharing is not supported on this browser.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = displayStream;
      const screenTrack = displayStream.getVideoTracks()[0];

      screenTrack.onended = () => {
        stopScreenShareInternal();
      };

      for (const [peerId, pc] of peerConnectionsRef.current.entries()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender) {
          await sender.replaceTrack(screenTrack);
        } else {
          pc.addTrack(screenTrack, displayStream);
          await sendRenegotiationOffer(peerId, pc);
        }
      }

      setIsScreenSharing(true);
      emitVoiceState({ isScreenSharing: true });
      if (user) setSpotlightUserId(user.id);
    } catch {
      setMediaWarning("Screen share cancelled or permission denied.");
    }
  }, [emitVoiceState, isScreenSharing, sendRenegotiationOffer, stopScreenShareInternal, user]);

  const participants: CallParticipantTileData[] = [];
  if (activeCall && user) {
    const displayedLocalStream =
      isScreenSharing && screenStreamRef.current ? screenStreamRef.current : localStreamState;
    participants.push({
      userId: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      stream: displayedLocalStream,
      isLocal: true,
      isMuted,
      isDeafened,
      isCameraOn,
      isScreenSharing,
      isSpeaking: speakingIds.has(user.id),
    });

    for (const remote of Object.values(remoteParticipants)) {
      participants.push({
        ...remote,
        isLocal: false,
        isSpeaking: speakingIds.has(remote.userId),
      });
    }
  }

  return (
    <CallContext.Provider
      value={{
        activeCall,
        incomingCall,
        participants,
        callDuration,
        isMuted,
        isDeafened,
        isCameraOn,
        isScreenSharing,
        isMinimized,
        isSplitChatOpen,
        spotlightUserId,
        mediaWarning,
        joinVoiceChannel,
        startDMCall,
        acceptIncomingCall,
        declineIncomingCall,
        hangUp,
        toggleMute,
        toggleDeafen,
        toggleCamera,
        toggleScreenShare,
        setIsMinimized,
        setIsSplitChatOpen,
        setSpotlightUserId,
        clearMediaWarning: () => setMediaWarning(null),
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error("useCall must be used inside CallProvider");
  return ctx;
}
