import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function csvEscape(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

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

    const rows: string[] = [];

    // Section 1: Voter list
    rows.push('=== VOTER LIST ===');
    rows.push('Name,WhatsApp,Member ID,Weight,Code Sent,Has Voted,Voted At');
    for (const m of members) {
      rows.push(
        [
          csvEscape(m.name || ''),
          csvEscape(m.whatsapp || ''),
          csvEscape(m.memberId),
          csvEscape(m.weight),
          csvEscape(m.codeSent ? 'Yes' : 'No'),
          csvEscape(m.hasVoted ? 'Yes' : 'No'),
          csvEscape(m.votedAt ? m.votedAt.toISOString() : ''),
        ].join(',')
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
      rows.push(
        [
          csvEscape(c.position),
          csvEscape(c.name),
          csvEscape(c.votes.length),
          csvEscape(weighted),
          csvEscape(`${pct}%`),
        ].join(',')
      );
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
