import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/admin/settings
export async function GET() {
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

// POST /api/admin/settings — supports partial updates from Timing, Branding, or WhatsApp tabs
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json();
    const existing = await prisma.electionSettings.findUnique({ where: { id: 1 } });

    const fallbackStartTime = existing?.startTime ?? new Date(Date.now() + 24 * 60 * 60 * 1000);
    const startTime = body.startTime ? new Date(body.startTime) : fallbackStartTime;

    const updateData: Record<string, unknown> = {};
    if (body.startTime !== undefined) updateData.startTime = startTime;
    if (body.durationMinutes !== undefined) updateData.durationMinutes = Number(body.durationMinutes) || 30;
    if (body.resultsDelayMin !== undefined) updateData.resultsDelayMin = Number(body.resultsDelayMin) ?? 10;
    if (body.orgName !== undefined) updateData.orgName = body.orgName;
    if (body.headerSubtitle !== undefined) updateData.headerSubtitle = body.headerSubtitle;
    if (body.logoSvg !== undefined) updateData.logoSvg = body.logoSvg || null;
    if (body.footerText !== undefined) updateData.footerText = body.footerText;
    if (body.votingUrl !== undefined) updateData.votingUrl = body.votingUrl?.trim() || null;
    if (body.whatsappMessageTemplate !== undefined) {
      updateData.whatsappMessageTemplate = body.whatsappMessageTemplate?.trim() || null;
    }

    const settings = await prisma.electionSettings.upsert({
      where: { id: 1 },
      update: updateData,
      create: {
        id: 1,
        startTime,
        durationMinutes: body.durationMinutes !== undefined ? Number(body.durationMinutes) : 30,
        resultsDelayMin: body.resultsDelayMin !== undefined ? Number(body.resultsDelayMin) : 10,
        orgName: body.orgName || 'Committee Election 2027',
        headerSubtitle: body.headerSubtitle || 'Official Voting Portal',
        logoSvg: body.logoSvg || null,
        footerText: body.footerText || '© 2027 Organization Committee. All rights reserved.',
        votingUrl: body.votingUrl?.trim() || null,
        whatsappMessageTemplate: body.whatsappMessageTemplate?.trim() || null,
      },
    });

    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    console.error('/api/admin/settings POST error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
