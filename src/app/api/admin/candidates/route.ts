import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/admin/candidates — list all candidates with vote counts
export async function GET() {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const candidates = await prisma.candidate.findMany({
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: {
        _count: { select: { votes: true } },
      },
    });

    return NextResponse.json({
      candidates: candidates.map((c) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        imageUrl: c.imageUrl,
        voteCount: c._count.votes,
      })),
    });
  } catch (error) {
    console.error('/api/admin/candidates GET error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// POST /api/admin/candidates — add a new candidate
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { name, position, imageUrl } = await req.json();
    const cleanName = String(name || '').trim();
    const cleanPos = String(position || '').trim().toLowerCase();

    if (!cleanName) {
      return NextResponse.json({ error: 'Candidate name is required.' }, { status: 400 });
    }
    if (cleanPos !== 'president' && cleanPos !== 'secretary') {
      return NextResponse.json({ error: 'Position must be president or secretary.' }, { status: 400 });
    }

    const candidate = await prisma.candidate.create({
      data: {
        name: cleanName,
        position: cleanPos,
        imageUrl: imageUrl ? String(imageUrl).trim() : null,
      },
    });

    return NextResponse.json({ ok: true, candidate });
  } catch (error) {
    console.error('/api/admin/candidates POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// PATCH /api/admin/candidates — rename, move position, or update/remove image
export async function PATCH(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { id, name, position, imageUrl } = await req.json();
    const candidateId = Number(id);
    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate id is required.' }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName) {
        return NextResponse.json({ error: 'Candidate name cannot be empty.' }, { status: 400 });
      }
      data.name = cleanName;
    }
    if (position !== undefined) {
      const cleanPos = String(position).trim().toLowerCase();
      if (cleanPos !== 'president' && cleanPos !== 'secretary') {
        return NextResponse.json({ error: 'Position must be president or secretary.' }, { status: 400 });
      }
      data.position = cleanPos;
    }
    if (imageUrl !== undefined) {
      data.imageUrl = imageUrl ? String(imageUrl).trim() : null;
    }

    const candidate = await prisma.candidate.update({
      where: { id: candidateId },
      data,
    });

    return NextResponse.json({ ok: true, candidate });
  } catch (error) {
    console.error('/api/admin/candidates PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// DELETE /api/admin/candidates — remove a candidate (only if no votes recorded for them)
export async function DELETE(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { id } = await req.json();
    const candidateId = Number(id);
    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate id is required.' }, { status: 400 });
    }

    const existing = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: { _count: { select: { votes: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
    }

    if (existing._count.votes > 0) {
      return NextResponse.json(
        {
          error: `Cannot remove "${existing.name}" because ${existing._count.votes} vote(s) have already been cast for them. Reset test votes first, or rename the candidate instead.`,
        },
        { status: 409 }
      );
    }

    await prisma.candidate.delete({ where: { id: candidateId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('/api/admin/candidates DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
