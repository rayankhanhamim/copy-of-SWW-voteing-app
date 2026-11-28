import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const members = await prisma.member.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const candidates = await prisma.candidate.findMany({
      include: {
        votes: { select: { weightApplied: true } },
      },
    });

    // Build CSV
    const rows: string[] = [];

    // Section 1: Voter list
    rows.push('=== VOTER LIST ===');
    rows.push('Member ID,Weight,Has Voted,Voted At');
    for (const m of members) {
      rows.push(
        `${m.memberId},${m.weight},${m.hasVoted ? 'Yes' : 'No'},${m.votedAt ? m.votedAt.toISOString() : ''}`
      );
    }

    rows.push('');

    // Section 2: Results
    rows.push('=== ELECTION RESULTS ===');
    rows.push('Position,Candidate,Raw Votes,Weighted Votes,Percentage');

    const totalByPosition: Record<string, number> = {};
    for (const c of candidates) {
      const weighted = c.votes.reduce((s, v) => s + v.weightApplied, 0);
      totalByPosition[c.position] = (totalByPosition[c.position] || 0) + weighted;
    }

    for (const c of candidates) {
      const weighted = c.votes.reduce((s, v) => s + v.weightApplied, 0);
      const pct = totalByPosition[c.position]
        ? Math.round((weighted / totalByPosition[c.position]) * 100)
        : 0;
      rows.push(`${c.position},${c.name},${c.votes.length},${weighted},${pct}%`);
    }

    const csvContent = rows.join('\n');

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="election-results.csv"',
      },
    });
  } catch (error) {
    console.error('/api/admin/voters/export error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
