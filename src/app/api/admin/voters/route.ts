import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/admin/voters — full voter list
export async function GET(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const members = await prisma.member.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        memberId: true,
        weight: true,
        hasVoted: true,
        votedAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ members });
  } catch (error) {
    console.error('/api/admin/voters GET error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// POST /api/admin/voters — add single voter
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId, code, weight } = await req.json();
    if (!memberId || !code) {
      return NextResponse.json({ error: 'memberId and code are required.' }, { status: 400 });
    }

    const member = await prisma.member.upsert({
      where: { memberId },
      update: { code, weight: weight ? Number(weight) : 1 },
      create: { memberId, code, weight: weight ? Number(weight) : 1 },
    });

    return NextResponse.json({ ok: true, member });
  } catch (error) {
    console.error('/api/admin/voters POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
