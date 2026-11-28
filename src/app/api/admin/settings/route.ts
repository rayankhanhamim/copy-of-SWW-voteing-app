import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/admin/settings
export async function GET(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const settings = await prisma.electionSettings.findUnique({ where: { id: 1 } });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('/api/admin/settings GET error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

// POST /api/admin/settings
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { startTime, durationMinutes, resultsDelayMin } = await req.json();

    if (!startTime) {
      return NextResponse.json({ error: 'startTime is required.' }, { status: 400 });
    }

    const settings = await prisma.electionSettings.upsert({
      where: { id: 1 },
      update: {
        startTime: new Date(startTime),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
        resultsDelayMin: resultsDelayMin ? Number(resultsDelayMin) : 10,
      },
      create: {
        id: 1,
        startTime: new Date(startTime),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
        resultsDelayMin: resultsDelayMin ? Number(resultsDelayMin) : 10,
      },
    });

    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    console.error('/api/admin/settings POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
