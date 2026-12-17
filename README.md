# UniConnect — Real-Time Campus Communication Platform

UniConnect is a Discord-inspired, student-centric real-time campus communication platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **NextAuth.js (Email + Google OAuth)**, **Express**, **Socket.io**, **Prisma ORM (PostgreSQL)**, and **WebRTC**.

The database starts **100% clean** with **zero mock or fake data**—all members, spaces, channels, polls, messages, and WebRTC calls come strictly from real registered users.

---

## Local Setup

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Set `DATABASE_URL`, `NEXTAUTH_SECRET` (32+ chars), optional Google OAuth keys (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), and `ADMIN_EMAILS`.

### 2. Install Dependencies & Initialize Clean PostgreSQL Database
```bash
npm install
npx prisma generate
npx prisma db push
```
If you do not have PostgreSQL or Docker installed locally, start the built-in PGlite PostgreSQL server in a separate terminal:
```bash
npm run db:local
```

### 3. Run Development Servers
```bash
npm run dev
```

---

## Permanent Cloud Deployment (Live Website + PWA Download Link)

Because UniConnect uses **Next.js App Router + persistent Socket.io WebSockets + PostgreSQL**, deploy it using **Render** (via the included `render.yaml` Blueprint) or **Vercel (Frontend) + Render (API/Socket.io) + Supabase/Neon (PostgreSQL)**:

### Option 1: Deploy Full Stack with Render Blueprint (`render.yaml`)
1. Go to https://dashboard.render.com/blueprints and click **New Blueprint Instance**.
2. Select `Aditya345-alt/UniConnect`.
3. Provide the prompted URLs (`NEXTAUTH_URL`, `NEXT_PUBLIC_SOCKET_URL`, `BACKEND_INTERNAL_URL`, matching your Render service URLs, and the shared `NEXTAUTH_SECRET`).
4. Once deployed over HTTPS:
   - **Permanent Website Link:** `https://<your-web-service>.onrender.com`
   - **Direct App / PWA Download Link:** `https://<your-web-service>.onrender.com/?download=1`

### Option 2: Vercel (Web) + Render (API/Socket.io) + Supabase/Neon (PostgreSQL)
1. Create a free PostgreSQL database on **Supabase** or **Neon** and copy `DATABASE_URL`.
2. Deploy `uniconnect-api` on **Render** (`buildCommand: npm install && npx prisma generate && npx prisma db push && npm run build:server`, `startCommand: npm run start:server`).
3. Deploy the Next.js frontend on **Vercel** (`buildCommand: npm run build:web`) with `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://<your-vercel-domain>`, `NEXT_PUBLIC_SOCKET_URL=https://<your-render-api-domain>`, and `BACKEND_INTERNAL_URL=https://<your-render-api-domain>`.
4. Add `https://<your-production-domain>/api/auth/callback/google` to Google Cloud Console under Authorized Redirect URIs.
