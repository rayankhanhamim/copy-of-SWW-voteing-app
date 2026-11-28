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

    const lines = csv.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
    const results = { imported: 0, skipped: 0, errors: [] as string[] };

    for (const line of lines) {
      const parts = line.split(',').map((p: string) => p.trim());
      if (parts.length < 2) {
        results.errors.push(`Invalid line: "${line}"`);
        results.skipped++;
        continue;
      }
      const [memberId, code, weightStr] = parts;
      const weight = weightStr ? parseInt(weightStr, 10) : 1;

      if (!memberId || !code) {
        results.errors.push(`Missing fields in line: "${line}"`);
        results.skipped++;
        continue;
      }

      try {
        await prisma.member.upsert({
          where: { memberId },
          update: { code, weight: isNaN(weight) ? 1 : weight },
          create: { memberId, code, weight: isNaN(weight) ? 1 : weight },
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
