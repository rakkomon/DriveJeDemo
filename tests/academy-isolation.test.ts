import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { eq } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import type { FastifyInstance } from 'fastify';
import type postgres from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academies, academyUsers, bookings, monthlySlots, sessions } from '../src/db/schema.js';
import { getRollingMonths, monthToDateString } from '../src/lib/months.js';

const pgBin = execFileSync('pg_config', ['--bindir'], { encoding: 'utf8' }).trim();
const cookieName = 'driveje_academy_session';
const password = 'DriveJeDemo!2026';
let temporaryDirectory: string;
let connection: postgres.Sql;
let database: PostgresJsDatabase<typeof import('../src/db/schema.js')>;
let app: FastifyInstance;
let academyA: number;
let academyB: number;
let userA: number;
let pendingA: string;
let confirmedA: string;
let pendingB: string;
let tokenA = '';
let tokenB = '';
let month: string;
let nextMonth: string;
let logs = '';

const logStream = new PassThrough();
logStream.on('data', (chunk: Buffer) => {
  logs += chunk.toString('utf8');
});

async function availablePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test port');
  const port = address.port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

function academySeed(name: string, city: string) {
  return {
    name,
    city,
    state: 'Test State',
    description: 'Synthetic academy used only by academy isolation tests.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-1.svg',
    badgeTag: null,
    isVerified: true,
    priceMinSen: 100000,
    priceMaxSen: 120000,
    ratingAvg: '4.5',
    ratingCount: 10,
    passRatePct: 85,
    yearsOperating: 5,
    studentsTrained: 100,
    daysToFirstLesson: 7,
  };
}

function bookingSeed(academyId: number, sequence: string, status: string) {
  return {
    academyId,
    month: monthToDateString(month),
    studentName: `Synthetic ${sequence} Student`,
    phone: `+6012000${sequence}`,
    email: `${sequence.toLowerCase()}@example.test`,
    licenseType: 'PDL',
    transmission: 'AUTO',
    status,
  };
}

function headers(token?: string) {
  return {
    host: 'localhost',
    origin: 'http://localhost',
    ...(token ? { cookie: `${cookieName}=${token}` } : {}),
  };
}

async function login(email: string, existingToken?: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/academy/login',
    headers: headers(existingToken),
    payload: { email, password },
  });
  expect(response.statusCode).toBe(200);
  const cookie = String(response.headers['set-cookie']);
  expect(cookie).toContain('HttpOnly');
  expect(cookie).toContain('SameSite=Strict');
  const token = /driveje_academy_session=([^;]+)/.exec(cookie)?.[1];
  if (!token) throw new Error('Missing session cookie');
  return token;
}

beforeAll(async () => {
  mkdirSync('.tmp', { recursive: true });
  temporaryDirectory = mkdtempSync(path.join(process.cwd(), '.tmp', 'academy-test-'));
  const socketDirectory = path.join(temporaryDirectory, 'socket');
  const dataDirectory = path.join(temporaryDirectory, 'data');
  mkdirSync(socketDirectory);
  const port = await availablePort();

  execFileSync(path.join(pgBin, 'initdb'), [
    '-D', dataDirectory,
    '--auth=trust',
    '--username=driveje_test',
    '--no-instructions',
  ], { stdio: 'ignore' });
  execFileSync(path.join(pgBin, 'pg_ctl'), [
    '-D', dataDirectory,
    '-l', path.join(temporaryDirectory, 'postgres.log'),
    '-o', `-k "${socketDirectory}" -p ${port} -h 127.0.0.1`,
    'start',
  ], { stdio: 'ignore' });
  execFileSync(path.join(pgBin, 'createdb'), [
    '-h', socketDirectory,
    '-p', String(port),
    '-U', 'driveje_test',
    'driveje_test',
  ], { stdio: 'ignore' });

  process.env.DATABASE_URL = `postgresql://driveje_test@127.0.0.1:${port}/driveje_test`;
  process.env.LOG_LEVEL = 'info';
  process.env.NODE_ENV = 'test';

  const [{ db, sql }, { buildApp }, { hashPassword }] = await Promise.all([
    import('../src/db/index.js'),
    import('../src/app.js'),
    import('../src/lib/passwords.js'),
  ]);
  connection = sql;
  database = db;
  await migrate(database, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  app = await buildApp({ loggerStream: logStream });

  const inserted = await database.insert(academies).values([
    academySeed('Synthetic Academy A', 'City A'),
    academySeed('Synthetic Academy B', 'City B'),
  ]).returning({ id: academies.id });
  if (!inserted[0] || !inserted[1]) throw new Error('Academy seed failed');
  academyA = inserted[0].id;
  academyB = inserted[1].id;

  const passwordHashes = await Promise.all([
    hashPassword(password),
    hashPassword(password),
  ]);
  const users = await database.insert(academyUsers).values([
    { academyId: academyA, email: 'admin.a@driveje.test', passwordHash: passwordHashes[0] },
    { academyId: academyB, email: 'admin.b@driveje.test', passwordHash: passwordHashes[1] },
  ]).returning({ id: academyUsers.id });
  if (!users[0]) throw new Error('User seed failed');
  userA = users[0].id;

  month = getRollingMonths()[0];
  nextMonth = getRollingMonths()[1];
  const seededBookings = await database.insert(bookings).values([
    bookingSeed(academyA, '10001', 'pending'),
    bookingSeed(academyA, '10002', 'confirmed'),
    bookingSeed(academyB, '20001', 'pending'),
  ]).returning({ id: bookings.id });
  if (!seededBookings[0] || !seededBookings[1] || !seededBookings[2]) throw new Error('Booking seed failed');
  pendingA = seededBookings[0].id;
  confirmedA = seededBookings[1].id;
  pendingB = seededBookings[2].id;

  await database.insert(monthlySlots).values([
    { academyId: academyA, month: monthToDateString(month), capacity: 2 },
    { academyId: academyB, month: monthToDateString(month), capacity: 5 },
  ]);

  tokenA = await login('admin.a@driveje.test');
  tokenB = await login('admin.b@driveje.test');
}, 30_000);

beforeEach(async () => {
  await database.update(bookings).set({ status: 'pending' }).where(eq(bookings.id, pendingA));
  await database.update(bookings).set({ status: 'confirmed' }).where(eq(bookings.id, confirmedA));
  await database.update(bookings).set({ status: 'pending' }).where(eq(bookings.id, pendingB));
  await database.update(monthlySlots).set({ capacity: 2 }).where(eq(monthlySlots.academyId, academyA));
  await database.update(monthlySlots).set({ capacity: 5 }).where(eq(monthlySlots.academyId, academyB));
});

afterAll(async () => {
  await app.close();
  await connection.end();
  execFileSync(path.join(pgBin, 'pg_ctl'), [
    '-D', path.join(temporaryDirectory, 'data'),
    '-m', 'fast',
    'stop',
  ], { stdio: 'ignore' });
  rmSync(temporaryDirectory, { recursive: true, force: true });
}, 30_000);

describe('academy isolation and session security', () => {
  it('lists only the session academy bookings and overview', async () => {
    const list = await app.inject({ method: 'GET', url: '/api/academy/bookings', headers: headers(tokenA) });
    expect(list.statusCode).toBe(200);
    const ids = list.json().data.map((booking: { id: string }) => booking.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain(pendingA);
    expect(ids).toContain(confirmedA);
    expect(ids).not.toContain(pendingB);

    const overview = await app.inject({ method: 'GET', url: '/api/academy/overview', headers: headers(tokenA) });
    expect(overview.json().data).toMatchObject({ total: 2, pending: 1, confirmed: 1, reserved: 2, capacity: 2 });
  });

  it('returns 404 for every cross-academy booking read or action and leaves B unchanged', async () => {
    const detail = await app.inject({ method: 'GET', url: `/api/academy/bookings/${pendingB}`, headers: headers(tokenA) });
    expect(detail.statusCode).toBe(404);

    for (const action of ['confirm', 'reject', 'cancel']) {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/academy/bookings/${pendingB}`,
        headers: headers(tokenA),
        payload: { action },
      });
      expect(response.statusCode).toBe(404);
    }
    const [booking] = await database.select({ status: bookings.status }).from(bookings).where(eq(bookings.id, pendingB));
    expect(booking?.status).toBe('pending');
  });

  it('keeps slots scoped and updates only the session academy', async () => {
    const beforeB = await app.inject({ method: 'GET', url: '/api/academy/slots', headers: headers(tokenB) });
    const updated = await app.inject({
      method: 'PUT',
      url: `/api/academy/slots/${month}`,
      headers: headers(tokenA),
      payload: { capacity: 3 },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().data).toMatchObject({ capacity: 3, reserved: 2, remaining: 1 });

    const afterA = await app.inject({ method: 'GET', url: '/api/academy/slots', headers: headers(tokenA) });
    const afterB = await app.inject({ method: 'GET', url: '/api/academy/slots', headers: headers(tokenB) });
    expect(afterA.json().data[0].capacity).toBe(3);
    expect(afterB.json().data[0].capacity).toBe(5);
    expect(beforeB.json().data[0].capacity).toBe(5);
  });

  it('rejects capacity below reserved and creates an unallocated month', async () => {
    const below = await app.inject({
      method: 'PUT',
      url: `/api/academy/slots/${month}`,
      headers: headers(tokenA),
      payload: { capacity: 1 },
    });
    expect(below.statusCode).toBe(409);
    expect(below.json().error.code).toBe('CAPACITY_BELOW_RESERVED');

    const created = await app.inject({
      method: 'PUT',
      url: `/api/academy/slots/${nextMonth}`,
      headers: headers(tokenA),
      payload: { capacity: 4 },
    });
    expect(created.statusCode).toBe(200);
    expect(created.json().data).toMatchObject({ allocated: true, capacity: 4, reserved: 0, remaining: 4 });

    const publicAvailability = await app.inject({ method: 'GET', url: `/api/academies/${academyA}/availability` });
    expect(publicAvailability.json()[1]).toMatchObject({ month: nextMonth, capacity: 4, reserved: 0, status: 'available' });
  });

  it('keeps a seat on confirm and releases seats on reject and cancel', async () => {
    const confirmed = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${pendingA}`,
      headers: headers(tokenA),
      payload: { action: 'confirm' },
    });
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json().slot.reserved).toBe(2);
    expect(confirmed.json().overview.reserved).toBe(2);

    await database.update(bookings).set({ status: 'pending' }).where(eq(bookings.id, pendingA));
    const rejected = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${pendingA}`,
      headers: headers(tokenA),
      payload: { action: 'reject' },
    });
    expect(rejected.statusCode).toBe(200);
    expect(rejected.json().slot.reserved).toBe(1);

    const cancelled = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${confirmedA}`,
      headers: headers(tokenA),
      payload: { action: 'cancel' },
    });
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.json().slot.reserved).toBe(0);

    const availability = await app.inject({ method: 'GET', url: `/api/academies/${academyA}/availability` });
    expect(availability.json()[0]).toMatchObject({ capacity: 2, reserved: 0, remaining: 2, status: 'available' });
  });

  it('rejects an invalid second transition', async () => {
    const first = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${pendingA}`,
      headers: headers(tokenA),
      payload: { action: 'confirm' },
    });
    expect(first.statusCode).toBe(200);
    const second = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${pendingA}`,
      headers: headers(tokenA),
      payload: { action: 'confirm' },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('rejects missing, malformed, unknown, and expired sessions', async () => {
    const missing = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers() });
    const malformed = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers('bad') });
    const unknown = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers('A'.repeat(43)) });
    expect([missing.statusCode, malformed.statusCode, unknown.statusCode]).toEqual([401, 401, 401]);

    const expiredToken = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(expiredToken).digest('hex');
    await database.insert(sessions).values({
      tokenHash,
      academyUserId: userA,
      createdAt: new Date(Date.now() - 10_000),
      expiresAt: new Date(Date.now() - 1_000),
    });
    const expired = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers(expiredToken) });
    expect(expired.statusCode).toBe(401);
  });

  it('rejects cross-origin mutations without changing the booking', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: `/api/academy/bookings/${pendingA}`,
      headers: {
        host: 'localhost',
        origin: 'https://invalid.example.test',
        cookie: `${cookieName}=${tokenA}`,
      },
      payload: { action: 'confirm' },
    });
    expect(response.statusCode).toBe(403);
    const [booking] = await database.select({ status: bookings.status }).from(bookings).where(eq(bookings.id, pendingA));
    expect(booking?.status).toBe('pending');
  });

  it('replaces the session token on login and deletes it on logout without logging secrets', async () => {
    const previousToken = tokenA;
    tokenA = await login('admin.a@driveje.test', previousToken);
    expect(tokenA).not.toBe(previousToken);
    const oldSession = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers(previousToken) });
    expect(oldSession.statusCode).toBe(401);

    const logout = await app.inject({ method: 'POST', url: '/api/academy/logout', headers: headers(tokenA) });
    expect(logout.statusCode).toBe(200);
    const afterLogout = await app.inject({ method: 'GET', url: '/api/academy/me', headers: headers(tokenA) });
    expect(afterLogout.statusCode).toBe(401);

    for (const secret of [password, previousToken, tokenA, tokenB, 'admin.a@driveje.test', '10001@example.test']) {
      expect(logs).not.toContain(secret);
    }
  });

  it('returns 429 after login and lookup rate-limit thresholds', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/academy/login',
        remoteAddress: '10.20.30.40',
        headers: headers(),
        payload: { email: 'unknown@example.test', password: 'wrong-password' },
      });
      expect(response.statusCode).toBe(401);
    }
    const limitedLogin = await app.inject({
      method: 'POST',
      url: '/api/academy/login',
      remoteAddress: '10.20.30.40',
      headers: headers(),
      payload: { email: 'unknown@example.test', password: 'wrong-password' },
    });
    expect(limitedLogin.statusCode).toBe(429);

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/bookings/lookup',
        remoteAddress: '10.20.30.41',
        headers: headers(),
        payload: { phone: '+60120009999' },
      });
      expect(response.statusCode).toBe(200);
    }
    const limitedLookup = await app.inject({
      method: 'POST',
      url: '/api/bookings/lookup',
      remoteAddress: '10.20.30.41',
      headers: headers(),
      payload: { phone: '+60120009999' },
    });
    expect(limitedLookup.statusCode).toBe(429);
  });
});
