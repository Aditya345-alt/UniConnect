import test from "node:test";
import assert from "node:assert/strict";
import { Response } from "express";
import { UserRole } from "@prisma/client";

// Ensure test env satisfies config schema even without external .env
process.env.DATABASE_URL ||= "postgresql://postgres:postgres@127.0.0.1:5432/postgres";
process.env.FRONTEND_URL ||= "http://localhost:3005";
process.env.NEXTAUTH_URL ||= "http://localhost:3005";
process.env.NEXTAUTH_SECRET ||= "test-secret-key-minimum-32-characters-long";

import { resolveInitialRole, isAdminBootstrapEmail } from "../socket-server/src/lib/admin";
import { signToken, verifyToken } from "../socket-server/src/lib/jwt";
import { groupReactions, formatPoll } from "../socket-server/src/lib/serializers";
import { requireRole, AuthRequest } from "../socket-server/src/middleware/auth";
import {
  buildSafeObjectKey,
  signS3PutHeaders,
  ALLOWED_MIME_TYPES,
  verifyMagicBytes,
} from "../socket-server/src/lib/storage";
import { isSafeMediaUrl } from "../socket-server/src/lib/urlSafety";
import { getAllowedOrigins } from "../socket-server/src/socket";
import { checkMemoryRateLimit } from "../src/lib/rate-limit";
import { getGoogleCallbackUrl, isGoogleAuthConfigured } from "../src/lib/env";

test("Admin Bootstrap assigns ADMIN role when email matches ADMIN_EMAILS", () => {
  const admins = ["dean@campus.edu", "admin@university.ac.in"];
  assert.equal(isAdminBootstrapEmail("DEAN@campus.edu", admins), true);
  assert.equal(resolveInitialRole("dean@campus.edu", admins), UserRole.ADMIN);
  assert.equal(resolveInitialRole("student@campus.edu", admins), UserRole.STUDENT);
});

test("JWT signToken and verifyToken roundtrip user identity and role", () => {
  const token = signToken({
    userId: "usr_123",
    email: "faculty@campus.edu",
    role: UserRole.FACULTY,
  });
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, "usr_123");
  assert.equal(decoded.email, "faculty@campus.edu");
  assert.equal(decoded.role, UserRole.FACULTY);
});

test("groupReactions aggregates counts and voter IDs per emoji", () => {
  const grouped = groupReactions([
    { emoji: "🔥", userId: "u1" },
    { emoji: "🔥", userId: "u2" },
    { emoji: "👍", userId: "u1" },
  ]);

  assert.equal(grouped.length, 2);
  const fire = grouped.find((g) => g.emoji === "🔥");
  assert.deepEqual(fire, { emoji: "🔥", count: 2, userIds: ["u1", "u2"] });
});

test("formatPoll computes percentages and unique voter counts accurately", () => {
  const poll = formatPoll({
    id: "poll_1",
    messageId: "msg_1",
    question: "Extra session slot?",
    allowMultiple: false,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    options: [
      { id: "opt1", text: "2 PM" },
      { id: "opt2", text: "5 PM" },
    ],
    votes: [
      { userId: "u1", optionId: "opt1" },
      { userId: "u2", optionId: "opt2" },
      { userId: "u3", optionId: "opt2" },
      { userId: "u4", optionId: "opt2" },
    ],
  });

  assert.ok(poll);
  assert.equal(poll.totalVotes, 4);
  assert.equal(poll.totalVoters, 4);
  assert.equal(poll.options[0].percentage, 25);
  assert.equal(poll.options[1].percentage, 75);
});

test("requireRole RBAC middleware blocks STUDENT and allows FACULTY/ADMIN", () => {
  const middleware = requireRole(UserRole.FACULTY, UserRole.ADMIN);

  let statusCode = 200;
  let jsonBody: unknown = null;
  let nextCalled = false;

  const mockRes = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      jsonBody = body;
      return this;
    },
  } as unknown as Response;

  const studentReq = {
    user: { id: "u1", role: UserRole.STUDENT },
  } as unknown as AuthRequest;

  middleware(studentReq, mockRes, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.ok(JSON.stringify(jsonBody).includes("Forbidden"));

  statusCode = 200;
  nextCalled = false;
  const facultyReq = {
    user: { id: "u2", role: UserRole.FACULTY },
  } as unknown as AuthRequest;

  middleware(facultyReq, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test("safe file uploads validate UUID naming, strict MIME allowlist, and magic bytes", () => {
  const safeKey = buildSafeObjectKey("<script>evil.pdf", "application/pdf");
  assert.match(safeKey, /^[0-9a-f-]{36}\.pdf$/);
  assert.equal(ALLOWED_MIME_TYPES.has("application/pdf"), true);
  assert.equal(ALLOWED_MIME_TYPES.has("image/png"), true);
  assert.equal(ALLOWED_MIME_TYPES.has("image/svg+xml"), false);
  assert.equal(ALLOWED_MIME_TYPES.has("text/html"), false);
  assert.equal(ALLOWED_MIME_TYPES.has("application/x-msdownload"), false);

  assert.equal(verifyMagicBytes(Buffer.from("%PDF-1.7\n"), "application/pdf"), true);
  assert.equal(verifyMagicBytes(Buffer.from("<html><script>"), "application/pdf"), false);
  assert.equal(
    verifyMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]), "image/png"),
    true
  );

  const headers = signS3PutHeaders({
    host: "bucket.s3.us-east-1.amazonaws.com",
    canonicalUri: "/uniconnect/notes.pdf",
    region: "us-east-1",
    accessKeyId: "AKIAEXAMPLE",
    secretAccessKey: "secret",
    contentType: "application/pdf",
    payloadHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    amzDate: "20261214T120000Z",
  });

  assert.ok(
    headers.Authorization.startsWith(
      "AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE/20261214/us-east-1/s3/aws4_request"
    )
  );
});

test("isSafeMediaUrl blocks XSS javascript:/data: schemes and path traversal", () => {
  assert.equal(isSafeMediaUrl("/uploads/123e4567.pdf"), true);
  assert.equal(isSafeMediaUrl("https://cdn.example.com/avatar.png"), true);
  assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
  assert.equal(isSafeMediaUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeMediaUrl("/uploads/../.env"), false);
});

test("checkMemoryRateLimit enforces threshold and returns retryAfterSeconds", () => {
  const key = `test-limit-${Date.now()}`;
  assert.equal(checkMemoryRateLimit(key, 2, 10000).allowed, true);
  assert.equal(checkMemoryRateLimit(key, 2, 10000).allowed, true);
  const blocked = checkMemoryRateLimit(key, 2, 10000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
});

test("getAllowedOrigins includes configured FRONTEND_URL for socket CORS", () => {
  const origins = getAllowedOrigins();
  assert.ok(origins.includes("http://localhost:3005"));
});

test("isGoogleAuthConfigured requires both trimmed Google OAuth keys and resolves callback URL", () => {
  const prevId = process.env.GOOGLE_CLIENT_ID;
  const prevSecret = process.env.GOOGLE_CLIENT_SECRET;
  const prevUrl = process.env.NEXTAUTH_URL;
  try {
    process.env.GOOGLE_CLIENT_ID = "   ";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    assert.equal(isGoogleAuthConfigured(), false);

    process.env.GOOGLE_CLIENT_ID = " id.apps.googleusercontent.com ";
    process.env.GOOGLE_CLIENT_SECRET = " GOCSPX-secret ";
    assert.equal(isGoogleAuthConfigured(), true);

    process.env.NEXTAUTH_URL = "https://uniconnect-cyan-omega.vercel.app/";
    assert.equal(
      getGoogleCallbackUrl(),
      "https://uniconnect-cyan-omega.vercel.app/api/auth/callback/google"
    );
  } finally {
    process.env.GOOGLE_CLIENT_ID = prevId;
    process.env.GOOGLE_CLIENT_SECRET = prevSecret;
    process.env.NEXTAUTH_URL = prevUrl;
  }
});
