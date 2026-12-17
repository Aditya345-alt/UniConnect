import type { NextConfig } from "next";
import path from "path";

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || "http://localhost:4005";
const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), display-capture=(self), geolocation=()",
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/health", destination: `${BACKEND_URL}/api/health` },
      { source: "/api/ice-servers", destination: `${BACKEND_URL}/api/ice-servers` },
      { source: "/api/users/:path*", destination: `${BACKEND_URL}/api/users/:path*` },
      { source: "/api/users", destination: `${BACKEND_URL}/api/users` },
      { source: "/api/spaces/:path*", destination: `${BACKEND_URL}/api/spaces/:path*` },
      { source: "/api/spaces", destination: `${BACKEND_URL}/api/spaces` },
      { source: "/api/channels/:path*", destination: `${BACKEND_URL}/api/channels/:path*` },
      { source: "/api/messages/:path*", destination: `${BACKEND_URL}/api/messages/:path*` },
      { source: "/api/polls/:path*", destination: `${BACKEND_URL}/api/polls/:path*` },
      { source: "/api/dms/:path*", destination: `${BACKEND_URL}/api/dms/:path*` },
      { source: "/api/uploads/:path*", destination: `${BACKEND_URL}/api/uploads/:path*` },
      { source: "/api/uploads", destination: `${BACKEND_URL}/api/uploads` },
      { source: "/api/admin/:path*", destination: `${BACKEND_URL}/api/admin/:path*` },
      { source: "/api/search", destination: `${BACKEND_URL}/api/search` },
      { source: "/uploads/:path*", destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
