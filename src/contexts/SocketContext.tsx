"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { VoiceParticipant } from "@/types";

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  voiceStateBySpace: Record<string, Record<string, VoiceParticipant[]>>;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  voiceStateBySpace: {},
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [voiceStateBySpace, setVoiceStateBySpace] = useState<
    Record<string, Record<string, VoiceParticipant[]>>
  >({});

  useEffect(() => {
    if (!token || !user) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      setIsConnected(false);
      return;
    }

    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      (typeof window !== "undefined"
        ? `${window.location.protocol}//${window.location.hostname}:4000`
        : "http://localhost:4000");

    const s = io(socketUrl, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
    });

    s.on("connect", () => setIsConnected(true));
    s.on("disconnect", () => setIsConnected(false));

    s.on(
      "space:voice-state",
      (data: { spaceId: string; voiceState: Record<string, VoiceParticipant[]> }) => {
        setVoiceStateBySpace((prev) => ({
          ...prev,
          [data.spaceId]: data.voiceState || {},
        }));
      }
    );

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [token, user?.id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, voiceStateBySpace }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

