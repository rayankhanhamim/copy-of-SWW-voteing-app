import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { allocateUniqueCode } from '@/lib/codes';

export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { csv, autoGenerateCodes = true } = await req.json();
    if (!csv || typeof csv !== 'string') {
      return NextResponse.json({ error: 'CSV text is required.' }, { status: 400 });
    }

    const lines = csv
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter((l: string) => l.length > 0);

    // Load all existing codes & member IDs to guarantee zero collisions across entire DB + batch
    const existingMembers = await prisma.member.findMany({
      select: { memberId: true, code: true },
    });
    const existingCodes = new Set(existingMembers.map((m) => m.code.toUpperCase()));
    const memberCodeMap = new Map(existingMembers.map((m) => [m.memberId, m.code]));

    const results = { imported: 0, skipped: 0, errors: [] as string[] };

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const delimiter = line.includes('\t') ? '\t' : ',';
      const parts = line.split(delimiter).map((p: string) => p.trim().replace(/^["']|["']$/g, ''));

      // Skip header row if detected
      if (idx === 0) {
        const lower = line.toLowerCase();
        if (
          lower.includes('whatsapp') ||
          lower.includes('member') ||
          (lower.includes('name') && lower.includes('id'))
        ) {
          continue;
        }
      }

      let whatsapp: string | null = null;
      let name: string | null = null;
      let memberId = '';
      let providedCode = '';
      let weight = 1;

      if (parts.length >= 5) {
        // WhatsApp, Name, Member ID, Unique Code, Weight
        whatsapp = parts[0] || null;
        name = parts[1] || null;
        memberId = parts[2] || '';
        providedCode = parts[3] || '';
        weight = parts[4] ? parseInt(parts[4], 10) : 1;
      } else if (parts.length === 4) {
        // Could be: WhatsApp, Name, Member ID, Weight  OR  WhatsApp, Name, Member ID, Code
        whatsapp = parts[0] || null;
        name = parts[1] || null;
        memberId = parts[2] || '';
        const col4 = parts[3] || '';
        if (/^\d+$/.test(col4) && Number(col4) <= 100) {
          weight = parseInt(col4, 10);
        } else {
          providedCode = col4;
        }
      } else if (parts.length === 3) {
        // WhatsApp, Name, Member ID (auto-generate code, weight=1)
        whatsapp = parts[0] || null;
        name = parts[1] || null;
        memberId = parts[2] || '';
      } else if (parts.length === 2) {
        // Legacy: Member ID, Code
        memberId = parts[0] || '';
        providedCode = parts[1] || '';
      } else {
        results.errors.push(`Invalid line: "${line}"`);
        results.skipped++;
        continue;
      }

      if (!memberId) {
        results.errors.push(`Missing Member ID in line: "${line}"`);
        results.skipped++;
        continue;
      }

      const validWeight = isNaN(weight) || weight < 1 ? 1 : weight;
      const existingMemberCode = memberCodeMap.get(memberId);

      let finalCode = '';
      if (autoGenerateCodes || !providedCode) {
        if (existingMemberCode) {
          // Preserve already-assigned unique code on re-import
          finalCode = existingMemberCode;
        } else {
          finalCode = allocateUniqueCode(existingCodes);
        }
      } else {
        const cleanProvided = providedCode.toUpperCase();
        if (existingMemberCode === cleanProvided) {
          finalCode = cleanProvided;
        } else if (existingCodes.has(cleanProvided)) {
          // Duplicate provided code — auto-allocate a unique one instead of failing or colliding
          finalCode = allocateUniqueCode(existingCodes);
        } else {
          existingCodes.add(cleanProvided);
          finalCode = cleanProvided;
        }
      }

      try {
        await prisma.member.upsert({
          where: { memberId },
          update: {
            code: finalCode,
            weight: validWeight,
            ...(name !== null ? { name } : {}),
            ...(whatsapp !== null ? { whatsapp } : {}),
          },
          create: {
            memberId,
            code: finalCode,
            weight: validWeight,
            name,
            whatsapp,
          },
        });
        memberCodeMap.set(memberId, finalCode);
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
