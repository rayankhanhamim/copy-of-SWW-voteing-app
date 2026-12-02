const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const qrcode = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');

// Prisma stores PostgreSQL `timestamp` values as UTC fields without a timezone
// marker. The default `pg` parser treats those fields as the computer's local
// timezone, which can shift the election time on machines set to UTC+6.
// Parse them as UTC so the sender uses the same instant as the website.
types.setTypeParser(types.builtins.TIMESTAMP, (value) =>
  new Date(`${value.replace(' ', 'T')}Z`)
);

// Load root .env
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DEFAULT_VOTING_URL = process.env.VOTING_URL || '';
const DEFAULT_WHATSAPP_TEMPLATE = [
  'Dear [Name],',
  'Here are your voting details:',
  'Member ID: [Member ID]',
  'Unique Code: [Unique Code]',
  'URL: [URL]',
  'Use your Member ID and Unique Code to cast your vote. Do not share your code with anyone. Thank you.',
].join('\n');

const args = process.argv.slice(2);
const isLoginOnly = args.includes('--login-only');
const isSendNow = args.includes('--now');
const testIndex = args.indexOf('--test');
const testPhoneArg = testIndex !== -1 ? args[testIndex + 1] : null;

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL is missing in .env file.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('supabase.com')
    ? { rejectUnauthorized: false }
    : undefined,
});

function normalizeWhatsAppNumber(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits;
}

function formatWhatsAppMessage({ name, memberId, code, url, template }) {
  const displayName = (name && name.trim()) || memberId;
  const votingUrl = (url && url.trim()) || DEFAULT_VOTING_URL;
  const tpl = (template && template.trim()) || DEFAULT_WHATSAPP_TEMPLATE;

  return tpl
    .replace(/\[Name\]|\{name\}/gi, displayName)
    .replace(/\[Member\s*ID\]|\{memberId\}|\{member_id\}/gi, memberId)
    .replace(/\[Unique\s*Code\]|\{code\}|\{unique_code\}/gi, code)
    .replace(/\[URL\]|\{url\}/gi, votingUrl);
}

async function getSavedMessageSettings() {
  try {
    const { rows } = await pool.query(
      `SELECT voting_url, whatsapp_message_template FROM election_settings WHERE id = 1`
    );
    return {
      votingUrl: rows[0]?.voting_url || DEFAULT_VOTING_URL,
      template: rows[0]?.whatsapp_message_template || DEFAULT_WHATSAPP_TEMPLATE,
    };
  } catch {
    return {
      votingUrl: DEFAULT_VOTING_URL,
      template: DEFAULT_WHATSAPP_TEMPLATE,
    };
  }
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findChromeExecutable() {
  const candidates = process.platform === 'win32'
    ? [
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ]
    : [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
      ];

  return candidates.find((candidate) => candidate && fs.existsSync(candidate));
}

function createWhatsAppClient() {
  const puppeteerOptions = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  };

  const chromeExecutable = findChromeExecutable();
  if (chromeExecutable) {
    puppeteerOptions.executablePath = chromeExecutable;
  }

  return new Client({
    authStrategy: new LocalAuth({
      dataPath: path.join(__dirname, '.wwebjs_auth'),
    }),
    puppeteer: puppeteerOptions,
  });
}

async function sendToNumber(client, rawPhone, message) {
  const normalized = normalizeWhatsAppNumber(rawPhone);
  if (!normalized) {
    throw new Error('Empty or invalid phone number');
  }
  const numberId = await client.getNumberId(normalized);
  if (!numberId) {
    throw new Error(`Number ${normalized} is not registered on WhatsApp`);
  }
  await client.sendMessage(numberId._serialized, message);
  return normalized;
}

async function sendPendingMembers(client) {
  const { rows: members } = await pool.query(
    `SELECT id, member_id, name, whatsapp, code
     FROM members
     WHERE code_sent = false AND whatsapp IS NOT NULL AND TRIM(whatsapp) <> ''
     ORDER BY id ASC`
  );

  if (members.length === 0) {
    return { sent: 0, failed: 0 };
  }

  console.log(`\n📤 Found ${members.length} unsent member(s). Starting delivery...\n`);
  let sent = 0;
  let failed = 0;

  const { votingUrl, template } = await getSavedMessageSettings();

  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    const message = formatWhatsAppMessage({
      name: m.name,
      memberId: m.member_id,
      code: m.code,
      url: votingUrl,
      template,
    });

    try {
      const targetPhone = await sendToNumber(client, m.whatsapp, message);
      await pool.query(
        `UPDATE members SET code_sent = true, code_sent_at = NOW() WHERE id = $1`,
        [m.id]
      );
      sent++;
      console.log(`✅ [${i + 1}/${members.length}] Sent to ${m.name || m.member_id} (${targetPhone})`);
    } catch (err) {
      failed++;
      console.error(`❌ [${i + 1}/${members.length}] Failed for ${m.name || m.member_id} (${m.whatsapp}): ${err.message}`);
    }

    // Safe random pause (6 to 10 seconds) between messages to avoid WhatsApp rate limits
    if (i < members.length - 1) {
      const delayMs = 6000 + Math.floor(Math.random() * 4000);
      await sleep(delayMs);
    }
  }

  console.log(`\n📊 Batch complete — Sent: ${sent}, Failed: ${failed}\n`);
  return { sent, failed };
}

async function runAutoLoop(client) {
  console.log('⏱️  Auto-scheduler active! Watching election start time (sends 1 hour before)...\n');
  let lastNotice = '';

  while (true) {
    try {
      const { rows: settingsRows } = await pool.query(
        `SELECT start_time, duration_minutes FROM election_settings WHERE id = 1`
      );
      const { rows: countRows } = await pool.query(
        `SELECT COUNT(*)::int AS pending FROM members WHERE code_sent = false AND whatsapp IS NOT NULL AND TRIM(whatsapp) <> ''`
      );
      const pendingCount = countRows[0]?.pending || 0;

      if (settingsRows.length === 0) {
        const msg = '⏳ Election start time not set in Admin Dashboard yet. Checking again in 30s...';
        if (msg !== lastNotice) {
          console.log(msg);
          lastNotice = msg;
        }
        await sleep(30000);
        continue;
      }

      const startTime = new Date(settingsRows[0].start_time);
      const durationMin = Number(settingsRows[0].duration_minutes || 30);
      const triggerTime = new Date(startTime.getTime() - 60 * 60 * 1000); // 1 hour before
      const endTime = new Date(startTime.getTime() + durationMin * 60 * 1000);
      const now = new Date();

      if (now < triggerTime) {
        const msLeft = triggerTime.getTime() - now.getTime();
        console.log(
          `⏳ Waiting for 1-hour mark (${triggerTime.toLocaleString()}) | Time until auto-send: ${formatDuration(msLeft)} | Queued members: ${pendingCount}`
        );
        await sleep(Math.min(30000, Math.max(2000, msLeft)));
        continue;
      }

      if (now >= endTime) {
        console.log('🔒 Election window has already closed. Stopping auto-sender.');
        break;
      }

      // We are inside the [startTime - 1h, endTime) window!
      if (pendingCount > 0) {
        await sendPendingMembers(client);
      } else {
        const msg = `✅ All members with WhatsApp numbers have already received their codes! Watching for any new additions until voting closes (${endTime.toLocaleTimeString()})...`;
        if (msg !== lastNotice) {
          console.log(msg);
          lastNotice = msg;
        }
      }
    } catch (err) {
      console.error('⚠️ Scheduler check error:', err.message);
    }

    await sleep(30000);
  }
}

async function main() {
  console.log('🚀 Starting Voting App WhatsApp Sender...');
  if (testIndex !== -1 && !testPhoneArg) {
    console.error('❌ Please provide a phone number for testing. Example:\n   npm run whatsapp:test -- 01712345678');
    process.exit(1);
  }

  const client = createWhatsAppClient();

  client.on('qr', (qr) => {
    console.log('\n📱 Scan this QR code with your WhatsApp app (Settings → Linked Devices → Link a Device):\n');
    qrcode.generate(qr, { small: true });
  });

  client.on('authenticated', () => {
    console.log('🔐 WhatsApp session authenticated!');
  });

  client.on('auth_failure', (msg) => {
    console.error('❌ WhatsApp authentication failed:', msg);
    process.exit(1);
  });

  client.on('ready', async () => {
    console.log('✅ WhatsApp Web client is READY!\n');

    try {
      if (isLoginOnly) {
        console.log('🎉 Login saved! You can now run "npm run whatsapp:auto" before the election.');
      } else if (testPhoneArg) {
        const { votingUrl, template } = await getSavedMessageSettings();
        const sampleMsg = formatWhatsAppMessage({
          name: 'Test Member',
          memberId: 'TEST-001',
          code: 'TEST1',
          url: votingUrl,
          template,
        });
        const sentTo = await sendToNumber(client, testPhoneArg, sampleMsg);
        console.log(`✅ Test message sent to ${sentTo}! Check your WhatsApp.`);
      } else if (isSendNow) {
        await sendPendingMembers(client);
      } else {
        await runAutoLoop(client);
      }
    } finally {
      await client.destroy();
      await pool.end();
      process.exit(0);
    }
  });

  await client.initialize();
}

process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

main().catch(async (err) => {
  console.error('❌ Fatal error:', err);
  await pool.end();
  process.exit(1);
});
