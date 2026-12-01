import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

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

    const totalVoters = await prisma.member.count();
    const votedCount = await prisma.member.count({ where: { hasVoted: true } });

    return NextResponse.json({ results: resultsWithPct, totalVoters, votedCount });
  } catch (error) {
    console.error('/api/admin/results error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
