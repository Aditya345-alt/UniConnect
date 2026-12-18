import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { ChannelType, UserStatus } from "@prisma/client";
import { z } from "zod";
import { config } from "../config";
import { verifyToken } from "../lib/jwt";
import { prisma } from "../lib/prisma";
import { userPublicSelect } from "../lib/serializers";

export interface VoiceParticipant {
  userId: string;
  socketId: string;
  spaceId: string;
  channelId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  isMuted: boolean;
  isDeafened: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  joinedAt: number;
}

let ioInstance: SocketIOServer | null = null;

// channelId -> Map<userId, VoiceParticipant>
const voiceRooms = new Map<string, Map<string, VoiceParticipant>>();
// userId -> Set<socketId>
const userSockets = new Map<string, Set<string>>();
// callId -> { callerId, calleeId } (prevents unauthorized 1-on-1 WebRTC signaling spoofing)
const activeDmCalls = new Map<string, { callerId: string; calleeId: string }>();

const idSchema = z.string().trim().min(1).max(120);
const typingSchema = z
  .object({
    channelId: idSchema.optional(),
    targetUserId: idSchema.optional(),
  })
  .strict();

const joinRoomSchema = z
  .object({
    channelId: idSchema,
    spaceId: idSchema,
    isMuted: z.boolean().optional(),
    isDeafened: z.boolean().optional(),
    isCameraOn: z.boolean().optional(),
  })
  .strict();

const voiceStateSchema = z
  .object({
    channelId: idSchema,
    isMuted: z.boolean().optional(),
    isDeafened: z.boolean().optional(),
    isCameraOn: z.boolean().optional(),
    isScreenSharing: z.boolean().optional(),
  })
  .strict();

const sdpRelaySchema = z
  .object({
    targetUserId: idSchema,
    channelId: idSchema,
    sdp: z.object({
      type: z.enum(["offer", "answer", "pranswer", "rollback"]),
      sdp: z.string().max(100000).optional(),
    }),
  })
  .strict();

const iceRelaySchema = z
  .object({
    targetUserId: idSchema,
    channelId: idSchema,
    candidate: z.record(z.unknown()),
  })
  .strict();

const dmInviteSchema = z
  .object({
    targetUserId: idSchema,
    callType: z.enum(["audio", "video"]),
    callId: idSchema,
  })
  .strict();

const dmAcceptSchema = z
  .object({
    callerId: idSchema,
    callId: idSchema,
    callType: z.enum(["audio", "video"]),
  })
  .strict();

const dmRejectSchema = z
  .object({
    callerId: idSchema,
    callId: idSchema,
    reason: z.string().max(120).optional(),
  })
  .strict();

const dmTargetCallSchema = z
  .object({
    targetUserId: idSchema,
    callId: idSchema,
  })
  .strict();

const dmSignalSchema = z
  .object({
    targetUserId: idSchema,
    callId: idSchema,
    signal: z.record(z.unknown()),
  })
  .strict();

export function getIO(): SocketIOServer {
  if (!ioInstance) {
    throw new Error("Socket.io has not been initialized");
  }
  return ioInstance;
}

export function getAllowedOrigins(): string[] {
  if (config.nodeEnv === "production") {
    return config.frontendUrls;
  }
  return Array.from(
    new Set([
      ...config.frontendUrls,
      "http://localhost:3000",
      "http://localhost:3005",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3005",
    ])
  );
}

export function getVoiceStateForSpace(spaceId: string): Record<string, VoiceParticipant[]> {
  const result: Record<string, VoiceParticipant[]> = {};
  for (const [channelId, participants] of voiceRooms.entries()) {
    const list = Array.from(participants.values()).filter((p) => p.spaceId === spaceId);
    if (list.length > 0) {
      result[channelId] = list;
    }
  }
  return result;
}

function removeUserFromAllVoiceRooms(socket: Socket, io: SocketIOServer) {
  const userId = socket.data.user?.id as string | undefined;
  if (!userId) return;

  for (const [channelId, participants] of voiceRooms.entries()) {
    const existing = participants.get(userId);
    if (existing && existing.socketId === socket.id) {
      participants.delete(userId);
      const spaceId = existing.spaceId;
      if (participants.size === 0) {
        voiceRooms.delete(channelId);
      }
      socket.leave(`voice:${channelId}`);
      io.to(`voice:${channelId}`).emit("user-left", { channelId, userId });
      io.to(`space:${spaceId}`).emit("space:voice-state", {
        spaceId,
        voiceState: getVoiceStateForSpace(spaceId),
      });
    }
  }
}

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.startsWith("Bearer ")
          ? socket.handshake.headers.authorization.slice(7)
          : undefined);

      if (!token) {
        return next(new Error("Unauthorized: token required"));
      }

      const payload = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: userPublicSelect,
      });

      if (!user) {
        return next(new Error("Unauthorized: user not found"));
      }

      socket.data.user = user;
      next();
    } catch {
      next(new Error("Unauthorized: invalid token"));
    }
  });

  io.on("connection", async (socket) => {
    const user = socket.data.user as {
      id: string;
      name: string;
      avatarUrl: string | null;
      role: string;
      status: UserStatus;
    };

    const sockets = userSockets.get(user.id) || new Set<string>();
    const wasOffline = sockets.size === 0;
    sockets.add(socket.id);
    userSockets.set(user.id, sockets);

    socket.join(`user:${user.id}`);

    const memberships = await prisma.spaceMember.findMany({
      where: { userId: user.id },
      select: { spaceId: true },
    });
    for (const m of memberships) {
      socket.join(`space:${m.spaceId}`);
      socket.emit("space:voice-state", {
        spaceId: m.spaceId,
        voiceState: getVoiceStateForSpace(m.spaceId),
      });
    }

    if (wasOffline && user.status === UserStatus.OFFLINE) {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: UserStatus.ONLINE },
      });
      io.emit("presence:update", { userId: user.id, status: UserStatus.ONLINE });
    }

    // Verified channel subscription (must be a member of channel's space)
    socket.on("channel:join", async (channelId: unknown) => {
      const parsed = idSchema.safeParse(channelId);
      if (!parsed.success) return;

      const channel = await prisma.channel.findUnique({
        where: { id: parsed.data },
        select: { id: true, spaceId: true },
      });
      if (!channel) return;

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: channel.spaceId, userId: user.id } },
      });
      if (!membership) return;

      socket.join(`channel:${channel.id}`);
    });

    socket.on("channel:leave", (channelId: unknown) => {
      const parsed = idSchema.safeParse(channelId);
      if (parsed.success) socket.leave(`channel:${parsed.data}`);
    });

    // Verified space subscription
    socket.on("space:join", async (spaceId: unknown) => {
      const parsed = idSchema.safeParse(spaceId);
      if (!parsed.success) return;

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: parsed.data, userId: user.id } },
      });
      if (!membership) return;

      socket.join(`space:${parsed.data}`);
      socket.emit("space:voice-state", {
        spaceId: parsed.data,
        voiceState: getVoiceStateForSpace(parsed.data),
      });
    });

    // Real-time typing indicators (only within joined channels or valid targets)
    socket.on("typing:start", (raw: unknown) => {
      const parsed = typingSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;
      if (data.channelId && socket.rooms.has(`channel:${data.channelId}`)) {
        socket.to(`channel:${data.channelId}`).emit("typing:update", {
          channelId: data.channelId,
          userId: user.id,
          userName: user.name,
          isTyping: true,
        });
      } else if (data.targetUserId && data.targetUserId !== user.id) {
        io.to(`user:${data.targetUserId}`).emit("dm:typing", {
          fromUserId: user.id,
          userName: user.name,
          isTyping: true,
        });
      }
    });

    socket.on("typing:stop", (raw: unknown) => {
      const parsed = typingSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;
      if (data.channelId && socket.rooms.has(`channel:${data.channelId}`)) {
        socket.to(`channel:${data.channelId}`).emit("typing:update", {
          channelId: data.channelId,
          userId: user.id,
          userName: user.name,
          isTyping: false,
        });
      } else if (data.targetUserId && data.targetUserId !== user.id) {
        io.to(`user:${data.targetUserId}`).emit("dm:typing", {
          fromUserId: user.id,
          userName: user.name,
          isTyping: false,
        });
      }
    });

    // Group Voice / Video Study Lounge WebRTC Signaling (DB-verified membership)
    socket.on("join-room", async (raw: unknown) => {
      const parsed = joinRoomSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const channel = await prisma.channel.findUnique({
        where: { id: data.channelId },
        select: { id: true, spaceId: true, type: true },
      });
      if (!channel || channel.type !== ChannelType.VOICE || channel.spaceId !== data.spaceId) {
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: channel.spaceId, userId: user.id } },
      });
      if (!membership) return;

      removeUserFromAllVoiceRooms(socket, io);

      const roomMap = voiceRooms.get(data.channelId) || new Map<string, VoiceParticipant>();
      const existingParticipants = Array.from(roomMap.values());

      const participant: VoiceParticipant = {
        userId: user.id,
        socketId: socket.id,
        spaceId: data.spaceId,
        channelId: data.channelId,
        name: user.name,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isMuted: Boolean(data.isMuted),
        isDeafened: Boolean(data.isDeafened),
        isCameraOn: Boolean(data.isCameraOn),
        isScreenSharing: false,
        joinedAt: Date.now(),
      };

      roomMap.set(user.id, participant);
      voiceRooms.set(data.channelId, roomMap);
      socket.join(`voice:${data.channelId}`);

      socket.emit("room-participants", {
        channelId: data.channelId,
        participants: existingParticipants,
      });

      socket.to(`voice:${data.channelId}`).emit("user-joined", {
        channelId: data.channelId,
        participant,
      });

      io.to(`space:${data.spaceId}`).emit("space:voice-state", {
        spaceId: data.spaceId,
        voiceState: getVoiceStateForSpace(data.spaceId),
      });
    });

    socket.on("leave-room", () => {
      removeUserFromAllVoiceRooms(socket, io);
    });

    socket.on("voice:state-update", (raw: unknown) => {
      const parsed = voiceStateSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const roomMap = voiceRooms.get(data.channelId);
      if (!roomMap) return;
      const participant = roomMap.get(user.id);
      if (!participant || participant.socketId !== socket.id) return;

      if (typeof data.isMuted === "boolean") participant.isMuted = data.isMuted;
      if (typeof data.isDeafened === "boolean") participant.isDeafened = data.isDeafened;
      if (typeof data.isCameraOn === "boolean") participant.isCameraOn = data.isCameraOn;
      if (typeof data.isScreenSharing === "boolean") {
        participant.isScreenSharing = data.isScreenSharing;
      }

      io.to(`voice:${data.channelId}`).emit("voice:participant-updated", {
        channelId: data.channelId,
        participant,
      });
      io.to(`space:${participant.spaceId}`).emit("space:voice-state", {
        spaceId: participant.spaceId,
        voiceState: getVoiceStateForSpace(participant.spaceId),
      });
    });

    // Peer-authorized WebRTC room signaling (both peers must be in the same room)
    socket.on("offer", (raw: unknown) => {
      const parsed = sdpRelaySchema.safeParse(raw);
      if (!parsed.success) return;
      const { targetUserId, channelId, sdp } = parsed.data;
      const room = voiceRooms.get(channelId);
      if (!room || !room.has(user.id) || !room.has(targetUserId)) return;

      io.to(`user:${targetUserId}`).emit("offer", {
        fromUserId: user.id,
        channelId,
        sdp,
      });
    });

    socket.on("answer", (raw: unknown) => {
      const parsed = sdpRelaySchema.safeParse(raw);
      if (!parsed.success) return;
      const { targetUserId, channelId, sdp } = parsed.data;
      const room = voiceRooms.get(channelId);
      if (!room || !room.has(user.id) || !room.has(targetUserId)) return;

      io.to(`user:${targetUserId}`).emit("answer", {
        fromUserId: user.id,
        channelId,
        sdp,
      });
    });

    socket.on("ice-candidate", (raw: unknown) => {
      const parsed = iceRelaySchema.safeParse(raw);
      if (!parsed.success) return;
      const { targetUserId, channelId, candidate } = parsed.data;
      const room = voiceRooms.get(channelId);
      if (!room || !room.has(user.id) || !room.has(targetUserId)) return;

      io.to(`user:${targetUserId}`).emit("ice-candidate", {
        fromUserId: user.id,
        channelId,
        candidate,
      });
    });

    // 1-on-1 DM Call Signaling (paired callId verification)
    socket.on("dm-call:invite", async (raw: unknown) => {
      const parsed = dmInviteSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;
      if (data.targetUserId === user.id) return;

      const [caller, targetExists] = await Promise.all([
        prisma.user.findUnique({ where: { id: user.id }, select: userPublicSelect }),
        prisma.user.findUnique({ where: { id: data.targetUserId }, select: { id: true } }),
      ]);
      if (!caller || !targetExists) return;

      activeDmCalls.set(data.callId, {
        callerId: user.id,
        calleeId: data.targetUserId,
      });

      io.to(`user:${data.targetUserId}`).emit("dm-call:incoming", {
        callId: data.callId,
        callType: data.callType,
        caller,
      });
    });

    socket.on("dm-call:accept", (raw: unknown) => {
      const parsed = dmAcceptSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const pair = activeDmCalls.get(data.callId);
      if (!pair || pair.callerId !== data.callerId || pair.calleeId !== user.id) return;

      io.to(`user:${data.callerId}`).emit("dm-call:accepted", {
        callId: data.callId,
        callType: data.callType,
        calleeId: user.id,
      });
    });

    socket.on("dm-call:reject", (raw: unknown) => {
      const parsed = dmRejectSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const pair = activeDmCalls.get(data.callId);
      if (!pair || pair.callerId !== data.callerId || pair.calleeId !== user.id) return;

      activeDmCalls.delete(data.callId);
      io.to(`user:${data.callerId}`).emit("dm-call:rejected", {
        callId: data.callId,
        calleeId: user.id,
        reason: data.reason || "Declined",
      });
    });

    socket.on("dm-call:cancel", (raw: unknown) => {
      const parsed = dmTargetCallSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const pair = activeDmCalls.get(data.callId);
      if (!pair || pair.callerId !== user.id || pair.calleeId !== data.targetUserId) return;

      activeDmCalls.delete(data.callId);
      io.to(`user:${data.targetUserId}`).emit("dm-call:cancelled", {
        callId: data.callId,
        callerId: user.id,
      });
    });

    socket.on("dm-call:end", (raw: unknown) => {
      const parsed = dmTargetCallSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const pair = activeDmCalls.get(data.callId);
      if (
        !pair ||
        !((pair.callerId === user.id && pair.calleeId === data.targetUserId) ||
          (pair.calleeId === user.id && pair.callerId === data.targetUserId))
      ) {
        return;
      }

      activeDmCalls.delete(data.callId);
      io.to(`user:${data.targetUserId}`).emit("dm-call:ended", {
        callId: data.callId,
        endedBy: user.id,
      });
    });

    socket.on("dm-call:signal", (raw: unknown) => {
      const parsed = dmSignalSchema.safeParse(raw);
      if (!parsed.success) return;
      const data = parsed.data;

      const pair = activeDmCalls.get(data.callId);
      if (
        !pair ||
        !((pair.callerId === user.id && pair.calleeId === data.targetUserId) ||
          (pair.calleeId === user.id && pair.callerId === data.targetUserId))
      ) {
        return;
      }

      io.to(`user:${data.targetUserId}`).emit("dm-call:signal", {
        fromUserId: user.id,
        callId: data.callId,
        signal: data.signal,
      });
    });

    socket.on("disconnect", async () => {
      removeUserFromAllVoiceRooms(socket, io);

      for (const [callId, pair] of activeDmCalls.entries()) {
        if (pair.callerId === user.id || pair.calleeId === user.id) {
          const otherId = pair.callerId === user.id ? pair.calleeId : pair.callerId;
          activeDmCalls.delete(callId);
          io.to(`user:${otherId}`).emit("dm-call:ended", {
            callId,
            endedBy: user.id,
          });
        }
      }

      const userSet = userSockets.get(user.id);
      if (userSet) {
        userSet.delete(socket.id);
        if (userSet.size === 0) {
          userSockets.delete(user.id);
          await prisma.user.update({
            where: { id: user.id },
            data: { status: UserStatus.OFFLINE },
          });
          io.emit("presence:update", { userId: user.id, status: UserStatus.OFFLINE });
        }
      }
    });
  });

  return io;
}
