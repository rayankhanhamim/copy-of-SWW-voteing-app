import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getVoterSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getVoterSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized. Please verify your identity first.' }, { status: 401 });
    }

    const { memberId } = session;

    // Server-side time check
    const settings = await prisma.electionSettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      return NextResponse.json({ error: 'Election not configured.' }, { status: 403 });
    }

    const now = new Date();
    const endTime = new Date(settings.startTime.getTime() + settings.durationMinutes * 60 * 1000);
    if (now < settings.startTime) {
      return NextResponse.json({ error: 'Voting has not started yet.' }, { status: 403 });
    }
    if (now >= endTime) {
      return NextResponse.json({ error: 'Voting window has closed. Your vote was not recorded.' }, { status: 403 });
    }

    // Check member exists and hasn't voted
    const member = await prisma.member.findUnique({ where: { memberId } });
    if (!member) {
      return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
    }
    if (member.hasVoted) {
      return NextResponse.json({ error: 'You have already voted.', alreadyVoted: true }, { status: 409 });
    }

    const { presidentCandidateId, secretaryCandidateId } = await req.json();

    if (!presidentCandidateId || !secretaryCandidateId) {
      return NextResponse.json({ error: 'Please select a candidate for each position.' }, { status: 400 });
    }

    // Validate candidates
    const president = await prisma.candidate.findUnique({ where: { id: Number(presidentCandidateId) } });
    if (!president || president.position !== 'president') {
      return NextResponse.json({ error: 'Invalid president candidate.' }, { status: 400 });
    }

    const secretary = await prisma.candidate.findUnique({ where: { id: Number(secretaryCandidateId) } });
    if (!secretary || secretary.position !== 'secretary') {
      return NextResponse.json({ error: 'Invalid secretary candidate.' }, { status: 400 });
    }

    // Record votes and mark member as voted in a transaction
    await prisma.$transaction([
      prisma.vote.create({
        data: {
          memberId,
          candidateId: president.id,
          position: 'president',
          weightApplied: member.weight,
        },
      }),
      prisma.vote.create({
        data: {
          memberId,
          candidateId: secretary.id,
          position: 'secretary',
          weightApplied: member.weight,
        },
      }),
      prisma.member.update({
        where: { memberId },
        data: { hasVoted: true, votedAt: now },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('/api/vote error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
