import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();

    // Check election timing
    const settings = await prisma.electionSettings.findUnique({ where: { id: 1 } });
    const now = new Date();

    if (!settings) {
      return NextResponse.json({ error: 'Election not configured.' }, { status: 404 });
    }

    const endTime = new Date(settings.startTime.getTime() + settings.durationMinutes * 60 * 1000);
    const resultsTime = new Date(endTime.getTime() + settings.resultsDelayMin * 60 * 1000);

    if (!isAdmin && now < resultsTime) {
      return NextResponse.json(
        { available: false, resultsTime: resultsTime.toISOString() },
        { status: 403 }
      );
    }

    // Fetch results
    const candidates = await prisma.candidate.findMany({
      include: {
        votes: {
          select: { weightApplied: true },
        },
      },
    });

    const results = candidates.map((c) => ({
      id: c.id,
      name: c.name,
      position: c.position,
      imageUrl: c.imageUrl,
      rawVotes: c.votes.length,
      weightedVotes: c.votes.reduce((sum, v) => sum + v.weightApplied, 0),
    }));

    const totalByPosition: Record<string, number> = {};
    for (const r of results) {
      totalByPosition[r.position] = (totalByPosition[r.position] || 0) + r.weightedVotes;
    }

    const resultsWithPct = results.map((r) => ({
      ...r,
      percentage: totalByPosition[r.position]
        ? Math.round((r.weightedVotes / totalByPosition[r.position]) * 100)
        : 0,
    }));

    return NextResponse.json({ available: true, results: resultsWithPct });
  } catch (error) {
    console.error('/api/results error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
