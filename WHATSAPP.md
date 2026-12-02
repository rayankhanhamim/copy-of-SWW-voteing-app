# WhatsApp Sender Guide

The WhatsApp sender runs locally on a computer. It connects to your database and uses the WhatsApp account you link through WhatsApp Web. It sends messages one hour before voting begins, or on demand with `whatsapp:now`.

## Requirements

- Node.js 18 or newer.
- Google Chrome installed.
- A `.env` file in the project root with `DATABASE_URL` and `VOTING_URL`.
- Voters stored with full international phone numbers, such as `+15551234567`.

Run this once after cloning the repository:

```bash
npm install
```

## macOS

Open Terminal and run:

```bash
cd /path/to/voting-app
npm run whatsapp:login
```

Scan the displayed QR code in WhatsApp: Settings, Linked Devices, Link a Device. Keep the Terminal open until it confirms that the login was saved.

To prevent sleep while the automatic sender is waiting, run:

```bash
caffeinate -d npm run whatsapp:auto
```

## Windows

Open PowerShell and run:

```powershell
cd C:\path\to\voting-app
npm run whatsapp:login
```

Scan the QR code in WhatsApp: Settings, Linked Devices, Link a Device.

Keep the computer awake while the automatic sender is running. You can change Windows sleep settings in Settings, System, Power & battery.

## Test before election day

Send yourself a test message first:

```bash
npm run whatsapp:test -- +15551234567
```

The sender uses a generic sample member. It does not change any real voter record during this test.

## Send messages

Start the automatic sender about 90 minutes before voting starts:

```bash
npm run whatsapp:auto
```

It waits until one hour before the configured start time. Successful deliveries are marked in the database, so later runs skip them.

To send every remaining unsent message immediately:

```bash
npm run whatsapp:now
```

## Browser support

The sender detects Google Chrome in the standard macOS and Windows locations. If it cannot find Chrome, install Google Chrome and run the command again. The linked-device session stays on the local computer in `whatsapp-sender/.wwebjs_auth`; never commit that folder.
