# 🗳️ Committee Election 2027 — Voting App

A production-ready, full-stack voting web application built with **Next.js 14**, **Prisma**, **PostgreSQL**, and **Tailwind CSS**.

---

## ✨ Features

- 🔐 **Member verification** via Member ID + Unique Code
- 🗳️ **Weighted voting** — each member has a configurable vote weight
- ⏱️ **Live countdown timers** (server-synced) on every page
- 📊 **Results page** with weighted tallies, raw counts, and percentages
- 🛡️ **Admin dashboard** — set election time, manage voters, view results, export CSV
- 🔒 **JWT session cookies** (voter: 15 min, admin: 4 hrs)
- 📱 **Fully mobile-responsive**

---

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 18+
- A PostgreSQL database (e.g. [Supabase](https://supabase.com) — free tier works great)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
JWT_SECRET="a-long-random-secret-string-at-least-32-chars"
ADMIN_PASSWORD="your-secure-admin-password"
```

### 4. Set up the database

```bash
npm run db:push     # Push schema to your database
npm run db:seed     # Seed the 5 candidates
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📋 Pages

| Route | Description |
|-------|-------------|
| `/` | Voter verification (Member ID + Code) |
| `/vote` | Ballot page — cast your vote |
| `/thankyou` | Confirmation + countdown to results |
| `/results` | Public results (10 min after close) |
| `/admin` | Admin login |
| `/admin/dashboard` | Admin dashboard |

---

## 🎛️ Admin Dashboard

Log in at `/admin` with your `ADMIN_PASSWORD`.

**Features:**
- **Results tab** — Live weighted and raw vote counts, always visible to admin
- **Voters tab** — Full voter list with status (voted / pending) and timestamps
- **Add Voters tab** — Add single voters or bulk-import via CSV paste
- **Settings tab** — Set election start time, duration (default 30 min), results delay (default 10 min)
- **Export CSV** — Downloads a combined voter list + results CSV

---

## 🗂️ CSV Import Format

Bulk import voters using this format (one per line):

```
member_id,unique_code,weight
MEM001,SECRET1,1
MEM002,SECRET2,2
MEM003,SECRET3,1
```

---

## 🌐 Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Set environment variables in the Vercel dashboard under **Settings → Environment Variables**.

After deploying, run:

```bash
vercel env pull .env.local
npm run db:push
npm run db:seed
```

---

## 🏛️ Candidates

| Position | Candidates |
|----------|-----------|
| **President** | Mahamudur Rahman Mahim, Shosi Rani, Ihotashab Imtiaz |
| **Secretary** | Ridrom Ghosh, Kamrunnahar Jannat |

---

## 🔧 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Database ORM | Prisma |
| Database | PostgreSQL (Supabase compatible) |
| Styling | Tailwind CSS |
| Auth | `jose` (JWT) |
| Language | TypeScript |

---

## 📄 License

Internal use only — Committee Election 2027.
