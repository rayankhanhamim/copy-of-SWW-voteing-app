# Voting App Template

A configurable voting portal built with Next.js, Prisma, PostgreSQL, and Tailwind CSS. It starts empty: add your own organization name, candidates, voters, election schedule, branding, and WhatsApp message from the admin dashboard.

## What it does

- Verifies voters with a member ID and unique code.
- Supports weighted votes.
- Opens and closes voting automatically using a server-synced timer.
- Shows public results after a configurable delay.
- Provides an admin dashboard to manage candidates, voters, timing, branding, and CSV exports.
- Includes an optional local WhatsApp sender that can run on macOS or Windows.

## Before you publish the code

This repository contains template values only. Keep `.env`, WhatsApp session folders, database credentials, voter lists, and exported CSV files private. The supplied `.gitignore` excludes these files.

## Quick start

Requirements: Node.js 18 or newer and a PostgreSQL database.

```bash
git clone https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
npm install
cp .env.example .env
```

On Windows PowerShell, use this command instead of `cp`:

```powershell
Copy-Item .env.example .env
```

Set these values in `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
JWT_SECRET="use-a-long-random-secret-with-at-least-32-characters"
ADMIN_PASSWORD="choose-a-strong-admin-password"
VOTING_URL="http://localhost:3000"
NEXT_PUBLIC_VOTING_URL="http://localhost:3000"
```

Create the database schema and start the app:

```bash
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`, then sign in at `http://localhost:3000/admin` using `ADMIN_PASSWORD`.

## Configure an election

1. In the admin dashboard, set your organization name, subtitle, footer, and optional logo SVG.
2. Add candidates for the two included ballot positions: President and Secretary.
3. Add voters individually or paste CSV rows in this order: `WhatsApp, Name, Member ID, Weight`.
4. Set the election start time, duration, and results delay.
5. Test with a dummy voter before adding real voters.

The two ballot positions are currently President and Secretary. Rename or extend those positions in the app code if your election uses different offices.

## Deployment

Use [DEPLOYMENT.md](DEPLOYMENT.md) for step-by-step Vercel and PostgreSQL deployment, including the environment variables required in production.

## WhatsApp sender

The optional sender logs into WhatsApp Web on the computer that runs it. It sends only to voters whose `code_sent` flag is false, and marks each successful send to avoid duplicates.

```bash
npm run whatsapp:login
npm run whatsapp:test -- +15551234567
npm run whatsapp:auto
```

Use full international phone numbers in E.164 format, for example `+15551234567`. See [WHATSAPP.md](WHATSAPP.md) for macOS and Windows instructions.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local website. |
| `npm run build` | Create a production build. |
| `npm run db:push` | Apply the Prisma schema to the database. |
| `npm run db:seed` | Confirm the empty starter database is ready. |
| `npm run whatsapp:login` | Link WhatsApp Web on this computer. |
| `npm run whatsapp:test -- +NUMBER` | Send a test message. |
| `npm run whatsapp:auto` | Send one hour before voting starts. |
| `npm run whatsapp:now` | Send to unsent voters immediately. |

## Security notes

- Use a unique, long `JWT_SECRET` and a strong `ADMIN_PASSWORD`.
- Do not commit `.env`, voter lists, exported results, or `whatsapp-sender/.wwebjs_auth`.
- Do not use the WhatsApp sender for people who have not agreed to receive messages.
- Test the election flow and access controls before using the app for a real election.

## License

MIT. See [LICENSE](LICENSE).
