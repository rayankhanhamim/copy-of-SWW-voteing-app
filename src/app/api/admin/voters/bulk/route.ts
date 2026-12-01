import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { csv } = await req.json();
    if (!csv || typeof csv !== 'string') {
      return NextResponse.json({ error: 'CSV text is required.' }, { status: 400 });
    }

    const lines = csv
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter((l: string) => l.length > 0);

    const results = { imported: 0, skipped: 0, errors: [] as string[] };

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      // Support both comma-separated CSV and tab-separated Excel/Google Sheets copy-paste
      const delimiter = line.includes('\t') ? '\t' : ',';
      const parts = line.split(delimiter).map((p: string) => p.trim().replace(/^["']|["']$/g, ''));

      // Skip header row if detected
      if (idx === 0) {
        const lower = line.toLowerCase();
        if (
          (lower.includes('member') && lower.includes('code')) ||
          (lower.includes('whatsapp') && lower.includes('name'))
        ) {
          continue;
        }
      }

      let whatsapp: string | null = null;
      let name: string | null = null;
      let memberId = '';
      let code = '';
      let weight = 1;

      if (parts.length >= 4) {
        // Format: WhatsApp, Name, Member ID, Unique Code, [Weight]
        whatsapp = parts[0] || null;
        name = parts[1] || null;
        memberId = parts[2] || '';
        code = parts[3] || '';
        weight = parts[4] ? parseInt(parts[4], 10) : 1;
      } else if (parts.length >= 2) {
        // Legacy format: Member ID, Unique Code, [Weight]
        memberId = parts[0] || '';
        code = parts[1] || '';
        weight = parts[2] ? parseInt(parts[2], 10) : 1;
      } else {
        results.errors.push(`Invalid line: "${line}"`);
        results.skipped++;
        continue;
      }

      if (!memberId || !code) {
        results.errors.push(`Missing Member ID or Code in line: "${line}"`);
        results.skipped++;
        continue;
      }

      const validWeight = isNaN(weight) || weight < 1 ? 1 : weight;

      try {
        await prisma.member.upsert({
          where: { memberId },
          update: {
            code,
            weight: validWeight,
            ...(name !== null ? { name } : {}),
            ...(whatsapp !== null ? { whatsapp } : {}),
          },
          create: {
            memberId,
            code,
            weight: validWeight,
            name,
            whatsapp,
          },
        });
        results.imported++;
      } catch {
        results.errors.push(`Failed to import member: ${memberId}`);
        results.skipped++;
      }
    }

    return NextResponse.json({ ok: true, ...results });
  } catch (error) {
    console.error('/api/admin/voters/bulk error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
