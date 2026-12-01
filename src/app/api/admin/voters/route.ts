import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { allocateUniqueCode } from '@/lib/codes';

export const dynamic = 'force-dynamic';

// GET /api/admin/voters — full voter list
export async function GET() {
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

// POST /api/admin/voters — add or update single voter with auto-generated unique code
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId, code, weight, name, whatsapp, regenerateCode } = await req.json();
    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required.' }, { status: 400 });
    }

    const cleanMemberId = String(memberId).trim();
    const cleanName = name ? String(name).trim() : null;
    const cleanWhatsapp = whatsapp ? String(whatsapp).trim() : null;
    const numWeight = weight ? Number(weight) : 1;
    const validWeight = isNaN(numWeight) || numWeight < 1 ? 1 : numWeight;

    const allMembers = await prisma.member.findMany({
      select: { memberId: true, code: true },
    });
    const existingRecord = allMembers.find((m) => m.memberId === cleanMemberId);
    const existingCodes = new Set(allMembers.map((m) => m.code));

    let finalCode = code ? String(code).trim().toUpperCase() : '';

    if (!finalCode || regenerateCode) {
      if (existingRecord && !regenerateCode) {
        finalCode = existingRecord.code;
      } else {
        finalCode = allocateUniqueCode(existingCodes);
      }
    } else {
      const collision = allMembers.find(
        (m) => m.code.toUpperCase() === finalCode && m.memberId !== cleanMemberId
      );
      if (collision) {
        return NextResponse.json(
          { error: `Code "${finalCode}" is already assigned to ${collision.memberId}. Leave blank to auto-generate a unique code.` },
          { status: 409 }
        );
      }
    }

    const member = await prisma.member.upsert({
      where: { memberId: cleanMemberId },
      update: {
        code: finalCode,
        weight: validWeight,
        name: cleanName,
        whatsapp: cleanWhatsapp,
      },
      create: {
        memberId: cleanMemberId,
        code: finalCode,
        weight: validWeight,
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

// PATCH /api/admin/voters — mark codeSent or regenerate unique code
export async function PATCH(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId, codeSent, regenerateCode } = await req.json();
    if (!memberId) {
      return NextResponse.json({ error: 'memberId is required.' }, { status: 400 });
    }

    const cleanMemberId = String(memberId).trim();

    if (regenerateCode) {
      const allMembers = await prisma.member.findMany({ select: { code: true } });
      const existingCodes = new Set(allMembers.map((m) => m.code));
      const newCode = allocateUniqueCode(existingCodes);
      const member = await prisma.member.update({
        where: { memberId: cleanMemberId },
        data: { code: newCode, codeSent: false, codeSentAt: null },
      });
      return NextResponse.json({ ok: true, member });
    }

    const sentBool = Boolean(codeSent);
    const member = await prisma.member.update({
      where: { memberId: cleanMemberId },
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

// DELETE /api/admin/voters — remove a voter (if they haven't voted)
export async function DELETE(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { memberId } = await req.json();
    if (!memberId) {
      return NextResponse.json({ error: 'memberId is required.' }, { status: 400 });
    }

    const existing = await prisma.member.findUnique({
      where: { memberId: String(memberId).trim() },
      include: { _count: { select: { votes: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
    }
    if (existing.hasVoted || existing._count.votes > 0) {
      return NextResponse.json(
        { error: 'Cannot delete a member who has already voted.' },
        { status: 409 }
      );
    }

    await prisma.member.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('/api/admin/voters DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
