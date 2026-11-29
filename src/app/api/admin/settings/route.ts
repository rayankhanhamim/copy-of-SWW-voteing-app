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

    const {
      startTime,
      durationMinutes,
      resultsDelayMin,
      orgName,
      headerSubtitle,
      logoSvg,
      footerText,
    } = await req.json();

    if (!startTime) {
      return NextResponse.json({ error: 'startTime is required.' }, { status: 400 });
    }

    const settings = await prisma.electionSettings.upsert({
      where: { id: 1 },
      update: {
        startTime: new Date(startTime),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
        resultsDelayMin: resultsDelayMin ? Number(resultsDelayMin) : 10,
        orgName: orgName !== undefined ? orgName : 'Committee Election 2027',
        headerSubtitle: headerSubtitle !== undefined ? headerSubtitle : 'Official Voting Portal',
        logoSvg: logoSvg !== undefined ? logoSvg : null,
        footerText: footerText !== undefined ? footerText : '© 2027 Organization Committee. All rights reserved.',
      },
      create: {
        id: 1,
        startTime: new Date(startTime),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
        resultsDelayMin: resultsDelayMin ? Number(resultsDelayMin) : 10,
        orgName: orgName || 'Committee Election 2027',
        headerSubtitle: headerSubtitle || 'Official Voting Portal',
        logoSvg: logoSvg || null,
        footerText: footerText || '© 2027 Organization Committee. All rights reserved.',
      },
    });

    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    console.error('/api/admin/settings POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
