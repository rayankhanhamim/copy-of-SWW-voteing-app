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
        name: true,
        whatsapp: true,
        code: true,
        weight: true,
        codeSent: true,
        codeSentAt: true,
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

// POST /api/admin/voters — add or update single voter
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId, code, weight, name, whatsapp } = await req.json();
    if (!memberId || !code) {
      return NextResponse.json({ error: 'Member ID and Unique Code are required.' }, { status: 400 });
    }

    const cleanMemberId = String(memberId).trim();
    const cleanCode = String(code).trim();
    const cleanName = name ? String(name).trim() : null;
    const cleanWhatsapp = whatsapp ? String(whatsapp).trim() : null;
    const numWeight = weight ? Number(weight) : 1;

    const member = await prisma.member.upsert({
      where: { memberId: cleanMemberId },
      update: {
        code: cleanCode,
        weight: isNaN(numWeight) || numWeight < 1 ? 1 : numWeight,
        name: cleanName,
        whatsapp: cleanWhatsapp,
      },
      create: {
        memberId: cleanMemberId,
        code: cleanCode,
        weight: isNaN(numWeight) || numWeight < 1 ? 1 : numWeight,
        name: cleanName,
        whatsapp: cleanWhatsapp,
      },
    });

    return NextResponse.json({ ok: true, member });
  } catch (error) {
    console.error('/api/admin/voters POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// PATCH /api/admin/voters — mark codeSent status
export async function PATCH(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId, codeSent } = await req.json();
    if (!memberId) {
      return NextResponse.json({ error: 'memberId is required.' }, { status: 400 });
    }

    const sentBool = Boolean(codeSent);
    const member = await prisma.member.update({
      where: { memberId: String(memberId).trim() },
      data: {
        codeSent: sentBool,
        codeSentAt: sentBool ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, member });
  } catch (error) {
    console.error('/api/admin/voters PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
