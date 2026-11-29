import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const isAdmin = await getAdminSession();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { action } = await req.json();

    if (action === 'reset_votes') {
      // Delete all votes and mark all members as not voted
      await prisma.vote.deleteMany({});
      await prisma.member.updateMany({
        data: {
          hasVoted: false,
          votedAt: null,
        },
      });

      return NextResponse.json({
        ok: true,
        message: 'All test votes have been wiped. All members have been reset to not-voted status.',
      });
    }

    if (action === 'clear_all') {
      // Delete all votes and all members
      await prisma.vote.deleteMany({});
      await prisma.member.deleteMany({});

      return NextResponse.json({
        ok: true,
        message: 'All members and votes have been completely deleted. System is clean for new entry.',
      });
    }

    return NextResponse.json({ error: 'Invalid action provided.' }, { status: 400 });
  } catch (error) {
    console.error('/api/admin/reset error:', error);
    return NextResponse.json({ error: 'Internal server error while resetting data.' }, { status: 500 });
  }
}
