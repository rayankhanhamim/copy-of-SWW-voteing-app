import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-change-in-production'
);

export const VOTING_COOKIE = 'voting_session';
export const ADMIN_COOKIE = 'admin_session';

// ── Voter JWT ──────────────────────────────────────────────────────────────

export async function signVoterToken(memberId: string): Promise<string> {
  return new SignJWT({ memberId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(JWT_SECRET);
}

export async function verifyVoterToken(
  token: string
): Promise<{ memberId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return { memberId: payload.memberId as string };
  } catch {
    return null;
  }
}

export async function getVoterSession(): Promise<{ memberId: string } | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(VOTING_COOKIE)?.value;
  if (!token) return null;
  return verifyVoterToken(token);
}

// ── Admin JWT ──────────────────────────────────────────────────────────────

export async function signAdminToken(): Promise<string> {
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('4h')
    .sign(JWT_SECRET);
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload.role === 'admin';
  } catch {
    return false;
  }
}

export async function getAdminSession(): Promise<boolean> {
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  return verifyAdminToken(token);
}
