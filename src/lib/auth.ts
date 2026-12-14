import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { academies, academyUsers, sessions } from '../db/schema.js';

export const ACADEMY_SESSION_COOKIE = 'driveje_academy_session';
export const ACADEMY_SESSION_SECONDS = 8 * 60 * 60;

export type AcademySession = {
  tokenHash: string;
  academyUserId: number;
  academyId: number;
  academyName: string;
  email: string;
  expiresAt: Date;
};

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function getAcademySessionToken(request: FastifyRequest): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (name === ACADEMY_SESSION_COOKIE && /^[A-Za-z0-9_-]{43}$/.test(value)) {
      return value;
    }
  }

  return undefined;
}

function cookieOptions(expiresAt: Date): string {
  const secure = config.nodeEnv === 'production' ? '; Secure' : '';
  return `Path=/; Expires=${expiresAt.toUTCString()}; Max-Age=${ACADEMY_SESSION_SECONDS}; HttpOnly; SameSite=Strict${secure}`;
}

export function setAcademySessionCookie(reply: FastifyReply, token: string, expiresAt: Date): void {
  reply.header('Set-Cookie', `${ACADEMY_SESSION_COOKIE}=${token}; ${cookieOptions(expiresAt)}`);
}

export function clearAcademySessionCookie(reply: FastifyReply): void {
  const secure = config.nodeEnv === 'production' ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${ACADEMY_SESSION_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; HttpOnly; SameSite=Strict${secure}`,
  );
}

export async function createAcademySession(
  academyUserId: number,
  previousToken?: string,
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + ACADEMY_SESSION_SECONDS * 1000);

  await db.transaction(async (tx) => {
    if (previousToken) {
      await tx.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(previousToken)));
    }
    await tx.insert(sessions).values({
      tokenHash,
      academyUserId,
      expiresAt,
    });
  });

  return { token, expiresAt };
}

export async function resolveAcademySession(request: FastifyRequest): Promise<AcademySession | undefined> {
  const token = getAcademySessionToken(request);
  if (!token) return undefined;
  const tokenHash = hashSessionToken(token);

  const [session] = await db.select({
    tokenHash: sessions.tokenHash,
    academyUserId: academyUsers.id,
    academyId: academies.id,
    academyName: academies.name,
    email: academyUsers.email,
    expiresAt: sessions.expiresAt,
  })
    .from(sessions)
    .innerJoin(academyUsers, eq(sessions.academyUserId, academyUsers.id))
    .innerJoin(academies, eq(academyUsers.academyId, academies.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (!session) return undefined;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    return undefined;
  }

  return session;
}

export async function destroyAcademySession(request: FastifyRequest): Promise<boolean> {
  const token = getAcademySessionToken(request);
  if (!token) return false;
  await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
  return true;
}

export function hasValidAcademyOrigin(request: FastifyRequest): boolean {
  const origin = request.headers.origin;
  const referer = request.headers.referer;
  let source: string | undefined;

  try {
    if (origin) source = new URL(origin).origin;
    else if (referer) source = new URL(referer).origin;
  } catch {
    return false;
  }

  if (!source) return false;
  return source === `${request.protocol}://${request.headers.host}`;
}
