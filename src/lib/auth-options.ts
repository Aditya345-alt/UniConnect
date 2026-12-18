import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import {
  getAdminEmailSet,
  getGoogleCallbackUrl,
  getServerEnv,
} from "./env";
import { checkMemoryRateLimit } from "./rate-limit";

export function isAdminEmail(email: string): boolean {
  return getAdminEmailSet().has(email.trim().toLowerCase());
}

const env = getServerEnv();
const isProd = env.NODE_ENV === "production";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email & Password",
    credentials: {
      identifier: { label: "Email or Roll Number", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const rawId = credentials?.identifier?.trim();
      const password = credentials?.password;
      if (!rawId || !password) return null;

      // Brute-force protection per identifier
      const rl = checkMemoryRateLimit(`login:${rawId.toLowerCase()}`, 12, 15 * 60 * 1000);
      if (!rl.allowed) {
        throw new Error("Too many login attempts. Please wait 15 minutes and try again.");
      }

      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: rawId.toLowerCase() }, { rollNumber: rawId.toUpperCase() }],
        },
      });

      if (!user || !user.passwordHash) return null;
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.avatarUrl,
      };
    },
  }),
];

const googleClientId = env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = env.GOOGLE_CLIENT_SECRET?.trim();

if (googleClientId && googleClientSecret) {
  providers.push(
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    })
  );
  console.info(
    `[UniConnect Auth] Google OAuth active (callback URL: ${getGoogleCallbackUrl()})`
  );
} else {
  console.info(
    `[UniConnect Auth] Google OAuth disabled (missing GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET; callback URL will be ${getGoogleCallbackUrl()})`
  );
}

export const authOptions: NextAuthOptions = {
  secret: env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  useSecureCookies: isProd,
  cookies: {
    sessionToken: {
      name: isProd ? "__Secure-next-auth.session-token" : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
    callbackUrl: {
      name: isProd ? "__Secure-next-auth.callback-url" : "next-auth.callback-url",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
    csrfToken: {
      name: isProd ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
  },
  pages: {
    signIn: "/login",
  },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;
      const email = user.email.trim().toLowerCase();

      if (account?.provider === "google") {
        const existing = await prisma.user.findFirst({
          where: {
            OR: [{ googleId: account.providerAccountId }, { email }],
          },
        });

        if (!existing) {
          const role = isAdminEmail(email) ? UserRole.ADMIN : UserRole.STUDENT;
          await prisma.user.create({
            data: {
              name: user.name || email.split("@")[0],
              email,
              googleId: account.providerAccountId,
              avatarUrl: user.image || null,
              role,
              onboardingComplete: false,
            },
          });
        } else {
          await prisma.user.update({
            where: { id: existing.id },
            data: {
              googleId: existing.googleId || account.providerAccountId,
              avatarUrl: existing.avatarUrl || user.image || null,
              ...(isAdminEmail(email) && existing.role !== UserRole.ADMIN
                ? { role: UserRole.ADMIN }
                : {}),
            },
          });
        }
      }
      return true;
    },

    async jwt({ token, user }) {
      const lookupEmail = (user?.email || token.email)?.toLowerCase();
      if (lookupEmail) {
        const dbUser = await prisma.user.findUnique({
          where: { email: lookupEmail },
          select: {
            id: true,
            name: true,
            email: true,
            rollNumber: true,
            avatarUrl: true,
            role: true,
            department: true,
            semester: true,
            bio: true,
            status: true,
            onboardingComplete: true,
          },
        });

        if (dbUser) {
          token.userId = dbUser.id;
          token.role = dbUser.role;
          token.onboardingComplete = dbUser.onboardingComplete;
          token.dbUser = dbUser;
          token.apiToken = jwt.sign(
            { userId: dbUser.id, email: dbUser.email, role: dbUser.role },
            env.NEXTAUTH_SECRET,
            { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
          );
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.dbUser) {
        session.user = token.dbUser;
      }
      session.apiToken = token.apiToken as string | undefined;
      return session;
    },
  },
};
