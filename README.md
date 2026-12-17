# UniConnect — Real-Time Campus Communication Platform

UniConnect is a Discord-inspired, student-centric real-time campus communication platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **NextAuth.js (Email + Google OAuth)**, **Express**, **Socket.io**, **Prisma ORM (PostgreSQL)**, and **WebRTC**.

The database starts **100% clean** with **zero mock or fake data**—all members, spaces, channels, polls, messages, and WebRTC calls come strictly from real registered users.

---

## Local Setup

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Set your PostgreSQL connection string (`DATABASE_URL`), `NEXTAUTH_SECRET`, optional Google OAuth keys (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), and `ADMIN_EMAILS` (comma-separated emails that automatically receive the `ADMIN` role on signup).

### 2. Install Dependencies & Initialize Clean PostgreSQL Database
```bash
npm install
npx prisma generate
npx prisma db push
```
*(Or use `npx prisma migrate dev` when migrating against a standard Postgres server.)*

If you do not have PostgreSQL or Docker installed locally, start the built-in PGlite PostgreSQL server in a separate terminal:
```bash
npm run db:local
```

### 3. Run Development Servers
```bash
npm run dev
```

### 4. First User & Admin Bootstrap
- Add your email to `ADMIN_EMAILS` in `.env`, then register or sign in via Google/Email at `/register`.
- Complete the mandatory Onboarding form (`/onboarding`) with your Roll Number, Department, and Semester.
- As `ADMIN`, open the **Admin Panel** (shield icon in the Space Rail) to promote/demote other real users (`FACULTY`, `CR`, `STUDENT`, `ADMIN`) or create official campus spaces.
