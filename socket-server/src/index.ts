import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { getAllowedOrigins, initSocketIO } from "./socket";
import { requireAuth } from "./middleware/auth";
import { apiBaselineLimiter } from "./middleware/rateLimit";
import userRoutes from "./routes/users";
import spaceRoutes from "./routes/spaces";
import channelRoutes from "./routes/channels";
import messageRoutes from "./routes/messages";
import pollRoutes from "./routes/polls";
import dmRoutes from "./routes/dms";
import uploadRoutes from "./routes/uploads";
import adminRoutes from "./routes/admin";
import searchRoutes from "./routes/search";

const app = express();
const server = http.createServer(app);

app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
    noSniff: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts:
      config.nodeEnv === "production"
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
  })
);

app.use((_req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    "camera=(self), microphone=(self), display-capture=(self), geolocation=()"
  );
  next();
});

app.use(
  cors({
    origin: getAllowedOrigins(),
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use("/api", apiBaselineLimiter);

if (config.nodeEnv !== "production" && !process.env.VERCEL) {
  // Local-dev-only static serving when cloud storage keys aren't configured
  app.use(
    "/uploads",
    express.static(config.uploadDir, {
      setHeaders: (res) => {
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
      },
    })
  );
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "uniconnect-api", timestamp: new Date().toISOString() });
});

// Authenticated ICE servers endpoint (keeps optional TURN credentials server-only)
app.get("/api/ice-servers", requireAuth, (_req, res) => {
  const defaultStun = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
  if (config.turnServersJson) {
    try {
      const parsed = JSON.parse(config.turnServersJson) as unknown[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        res.json({ iceServers: [...defaultStun, ...parsed] });
        return;
      }
    } catch {
      // Fallback to STUN only
    }
  }
  res.json({ iceServers: defaultStun });
});

app.use("/api/users", userRoutes);
app.use("/api/spaces", spaceRoutes);
app.use("/api", channelRoutes);
app.use("/api", messageRoutes);
app.use("/api", pollRoutes);
app.use("/api/dms", dmRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/search", searchRoutes);

app.use(
  (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Unhandled API error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
);

initSocketIO(server);

server.listen(config.port, () => {
  console.log(`🚀 UniConnect API + Socket.io server running on http://localhost:${config.port}`);
});
