import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { signVoterToken, VOTING_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { memberId, code } = await req.json();

    if (!memberId || !code) {
      return NextResponse.json({ error: 'Member ID and code are required.' }, { status: 400 });
    }

    // Check election status - only allow during open window
    const settings = await prisma.electionSettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      return NextResponse.json({ error: 'Election has not been configured yet.' }, { status: 403 });
    }

    const now = new Date();
    const endTime = new Date(settings.startTime.getTime() + settings.durationMinutes * 60 * 1000);
    if (now < settings.startTime) {
      return NextResponse.json({ error: 'Voting has not started yet.' }, { status: 403 });
    }
    if (now >= endTime) {
      return NextResponse.json({ error: 'Voting is closed.' }, { status: 403 });
    }

    // Validate member credentials
    const member = await prisma.member.findUnique({ where: { memberId } });
    if (!member || member.code !== code) {
      return NextResponse.json(
        { error: 'Invalid Member ID or code. Please check your credentials.' },
        { status: 401 }
      );
    }

    if (member.hasVoted) {
      return NextResponse.json({ error: 'already_voted', alreadyVoted: true }, { status: 409 });
    }

    // Issue JWT cookie
    const token = await signVoterToken(memberId);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(VOTING_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 15, // 15 minutes
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('/api/verify error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
