import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const candidates = await prisma.candidate.findMany({
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, position: true, imageUrl: true },
    });
    return NextResponse.json(candidates);
  } catch (error) {
    console.error('/api/candidates error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
