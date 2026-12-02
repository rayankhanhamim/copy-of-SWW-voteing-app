# Deploy Your Own Voting App

This guide starts with a downloaded copy of this repository and ends with a live voting site. It uses GitHub, a PostgreSQL database, Vercel, and the optional WhatsApp sender.

## What this template includes

The app has a voter login page, a two-position ballot (President and Secretary), weighted votes, a server-checked voting window, delayed public results, an admin dashboard, CSV import/export, branding controls, and a local WhatsApp Web sender. It starts with no real candidates or voters.

## 1. Install the required apps

Install Node.js 18 or newer from [nodejs.org](https://nodejs.org). Install GitHub Desktop from [desktop.github.com](https://desktop.github.com) if you want a point-and-click Git workflow. You also need a GitHub account, a Vercel account, and a PostgreSQL database account.

## 2. Make a local configuration file

Open Terminal on macOS or PowerShell on Windows in the `voting-app` folder.

macOS:

```bash
cd /path/to/voting-app
cp .env.example .env
```

Windows PowerShell:

```powershell
cd C:\path\to\voting-app
Copy-Item .env.example .env
```

Do not put real credentials in GitHub. The `.env` file stays only on your computer.

## 3. Create a PostgreSQL database

Supabase is one option. Create a project, wait for it to finish, open the project, and click **Connect**. Choose a connection string appropriate for serverless use, copy it, and replace the password placeholder. If the password contains characters such as `&`, `#`, `?`, or spaces, percent-encode them in the URL.

Put the values in `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
JWT_SECRET="a-unique-random-secret-with-at-least-32-characters"
ADMIN_PASSWORD="a-strong-private-admin-password"
VOTING_URL="http://localhost:3000"
NEXT_PUBLIC_VOTING_URL="http://localhost:3000"
```

`DATABASE_URL`, `JWT_SECRET`, and `ADMIN_PASSWORD` are secrets. Never paste them into source files, screenshots, messages, or a public issue.

## 4. Install and test locally

Run these commands in the project folder:

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`, then open `http://localhost:3000/admin` and log in with `ADMIN_PASSWORD`. The seed command intentionally adds no candidates or voters.

## 5. Configure a test election

In the admin dashboard:

1. In **Header & Logo**, enter your organization title, subtitle, optional SVG logo, and footer text.
2. In **Candidates**, add candidates for President and Secretary. Those are the two ballot positions currently built into the app.
3. In **Add Voters**, add one dummy voter or paste rows as `WhatsApp, Name, Member ID, Weight`. Leave codes blank to generate them automatically.
4. In **Election Timing**, set a start time a few minutes ahead, a short duration, and a short results delay.
5. Visit the public page in a private browser window, sign in as the dummy voter, vote, and confirm the admin results and CSV export.

The reset tools can clear test votes or clear all members and votes. They do not remove candidates or settings.

## 6. Prepare a public GitHub repository

Before publishing, make sure these are not staged: `.env`, `.next`, `node_modules`, `.wwebjs_auth`, `.wwebjs_cache`, voter exports, and any real voter data. This template already ignores them. The existing browser cache has been removed from Git tracking.

In GitHub Desktop, choose **File > Add Local Repository**, select `voting-app`, commit the template changes, click **Publish repository**, choose a name, and turn off **Keep this code private** for an open-source repository. Do not make the repository public until `git status` shows no secret files.

## 7. Deploy with Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repository.
2. Vercel detects Next.js automatically. Keep the default build command.
3. Before deploying, add these variables in **Project Settings > Environment Variables** for Production. Add them to Preview too only if you want preview deployments to use a database.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | The production PostgreSQL connection string. |
| `JWT_SECRET` | A new random secret, at least 32 characters. |
| `ADMIN_PASSWORD` | Your strong admin password. |
| `VOTING_URL` | The final Vercel URL, such as `https://your-project.vercel.app`. |
| `NEXT_PUBLIC_VOTING_URL` | The same final Vercel URL, used for the dashboard message preview. |

4. Deploy the project. If you add or change variables later, redeploy for Vercel to use them.
5. Update the local `.env` `VOTING_URL` to the same final URL if you plan to use the WhatsApp sender.

## 8. Set up the production database

The Vercel site and your local commands must point to the same production database. With its `DATABASE_URL` in `.env`, run once:

```bash
npm run db:push
npm run db:seed
```

Then visit `https://your-project.vercel.app/admin` and repeat the configuration and dummy-voter test from step 5. Do not use real voters until the whole flow works.

## 9. Set up optional WhatsApp messages

Install Google Chrome on the computer that will send messages. In the app’s **WhatsApp Messages** tab, set the public URL and message template. Use full international phone numbers, for example `+15551234567`.

On macOS Terminal or Windows PowerShell, in the project folder:

```bash
npm run whatsapp:login
npm run whatsapp:test -- +15551234567
```

Scan the QR code in WhatsApp: **Settings > Linked Devices > Link a Device**. Test with your own number before election day.

About 90 minutes before the election, keep the computer awake and run:

```bash
npm run whatsapp:auto
```

It waits until one hour before the configured start time and sends to voters whose messages are still marked unsent. To send remaining messages immediately, use `npm run whatsapp:now`. The browser session is stored locally in `whatsapp-sender/.wwebjs_auth`; never upload it.

## 10. Election-day checklist

- Confirm the public URL, time zone, start time, duration, and results delay.
- Confirm the candidate list and voter import count.
- Test one dummy voter, then use the reset tools to remove only test data.
- Keep the WhatsApp computer awake if using automatic messages.
- Monitor the admin dashboard; it shows voting status and results.
- Export the CSV after voting if you need an offline record.

## Limits and changes

This version has one choice for President and one for Secretary. It does not offer a general position builder, password recovery, or hosted WhatsApp automation. Change the application code before promising any feature outside those limits.

## Troubleshooting

- **Vercel build fails:** confirm all required environment variables exist and use `npm run build` locally.
- **Database connection fails:** copy the connection string again from the database provider and verify the encoded password.
- **WhatsApp cannot open Chrome:** install Chrome in its standard location and run `npm install` again.
- **Messages were skipped:** check the voter’s phone number and `code_sent` status in the dashboard.
- **Results do not show:** wait until the configured voting duration and results delay have both passed.
