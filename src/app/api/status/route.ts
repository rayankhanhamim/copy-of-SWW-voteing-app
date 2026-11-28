import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await prisma.electionSettings.findUnique({ where: { id: 1 } });
    const serverTime = new Date();

    if (!settings) {
      return NextResponse.json({
        status: 'pending',
        serverTime: serverTime.toISOString(),
        startTime: null,
        endTime: null,
        resultsTime: null,
      });
    }

    const startTime = settings.startTime;
    const endTime = new Date(startTime.getTime() + settings.durationMinutes * 60 * 1000);
    const resultsTime = new Date(endTime.getTime() + settings.resultsDelayMin * 60 * 1000);

    let status: 'pending' | 'open' | 'closed';
    if (serverTime < startTime) {
      status = 'pending';
    } else if (serverTime >= startTime && serverTime < endTime) {
      status = 'open';
    } else {
      status = 'closed';
    }

    return NextResponse.json({
      status,
      serverTime: serverTime.toISOString(),
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      resultsTime: resultsTime.toISOString(),
    });
  } catch (error) {
    console.error('/api/status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
