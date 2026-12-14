import { execFileSync } from 'node:child_process';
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
import { academies, bookings, monthlySlots } from '../src/db/schema.js';
import { getRollingMonths, monthToDateString } from '../src/lib/months.js';

const pgBin = execFileSync('pg_config', ['--bindir'], { encoding: 'utf8' }).trim();
let temporaryDirectory: string;
let connection: postgres.Sql;
let database: PostgresJsDatabase<typeof import('../src/db/schema.js')>;
let app: FastifyInstance;
let academyId: number;
let month: string;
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

function bookingPayload(overrides: Record<string, unknown> = {}) {
  return {
    academy_id: academyId,
    month,
    student_name: 'Synthetic Concurrency Student',
    phone: '+60120000111',
    email: 'concurrency@example.test',
    license_type: 'PDL',
    transmission: 'AUTO',
    ...overrides,
  };
}

beforeAll(async () => {
  mkdirSync('.tmp', { recursive: true });
  temporaryDirectory = mkdtempSync(path.join(process.cwd(), '.tmp', 'booking-test-'));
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

  const [{ db, sql }, { buildApp }] = await Promise.all([
    import('../src/db/index.js'),
    import('../src/app.js'),
  ]);
  connection = sql;
  database = db;
  await migrate(database, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  app = await buildApp({ loggerStream: logStream });

  month = getRollingMonths()[0];
  const [academy] = await database.insert(academies).values({
    name: 'Synthetic Concurrency Academy',
    city: 'Test City',
    state: 'Test State',
    description: 'Synthetic academy used only by the booking integration tests.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-1.svg',
    badgeTag: null,
    isVerified: false,
    priceMinSen: 100000,
    priceMaxSen: 120000,
    ratingAvg: '4.5',
    ratingCount: 10,
    passRatePct: 85,
    yearsOperating: 5,
    studentsTrained: 100,
    daysToFirstLesson: 7,
  }).returning({ id: academies.id });
  if (!academy) throw new Error('Test academy insert failed');
  academyId = academy.id;
}, 30_000);

beforeEach(async () => {
  await database.delete(bookings).where(eq(bookings.academyId, academyId));
  await database.delete(monthlySlots).where(eq(monthlySlots.academyId, academyId));
  await database.insert(monthlySlots).values({
    academyId,
    month: monthToDateString(month),
    capacity: 1,
  });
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

describe('booking capacity and privacy', () => {
  it('allows exactly one of two simultaneous bookings for a one-seat month', async () => {
    const [first, second] = await Promise.all([
      app.inject({ method: 'POST', url: '/api/bookings', payload: bookingPayload() }),
      app.inject({
        method: 'POST',
        url: '/api/bookings',
        payload: bookingPayload({
          student_name: 'Synthetic Second Student',
          phone: '+60120000112',
          email: 'second@example.test',
        }),
      }),
    ]);

    expect([first.statusCode, second.statusCode].sort()).toEqual([201, 409]);
    const rows = await database.select({
      id: bookings.id,
      status: bookings.status,
    }).from(bookings).where(eq(bookings.academyId, academyId));
    const reserved = rows.filter((row) => ['pending', 'confirmed'].includes(row.status)).length;
    expect(reserved).toBe(1);
    expect(reserved).toBeLessThanOrEqual(1);
  });

  it('does not count rejected or cancelled bookings toward reserved seats', async () => {
    await database.insert(bookings).values([
      {
        academyId,
        month: monthToDateString(month),
        studentName: 'Synthetic Rejected Student',
        phone: '+60120000201',
        email: 'rejected@example.test',
        licenseType: 'PDL',
        transmission: 'AUTO',
        status: 'rejected',
      },
      {
        academyId,
        month: monthToDateString(month),
        studentName: 'Synthetic Cancelled Student',
        phone: '+60120000202',
        email: 'cancelled@example.test',
        licenseType: 'PDL',
        transmission: 'AUTO',
        status: 'cancelled',
      },
    ]);

    const created = await app.inject({ method: 'POST', url: '/api/bookings', payload: bookingPayload() });
    expect(created.statusCode).toBe(201);

    const availability = await app.inject({ method: 'GET', url: `/api/academies/${academyId}/availability` });
    const current = availability.json()[0];
    expect(current.reserved).toBe(1);
    expect(current.status).toBe('full');

    const bookingId = created.json().data.id;
    await database.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, bookingId));
    const released = await app.inject({ method: 'GET', url: `/api/academies/${academyId}/availability` });
    expect(released.json()[0].reserved).toBe(0);
    expect(released.json()[0].status).toBe('available');
  });

  it('rejects full, zero-capacity, unallocated, and incompatible bookings on the server', async () => {
    await database.insert(bookings).values({
      academyId,
      month: monthToDateString(month),
      studentName: 'Synthetic Full Student',
      phone: '+60120000301',
      email: 'full@example.test',
      licenseType: 'PDL',
      transmission: 'AUTO',
      status: 'confirmed',
    });
    const full = await app.inject({ method: 'POST', url: '/api/bookings', payload: bookingPayload() });
    expect(full.statusCode).toBe(409);
    expect(full.json().error.code).toBe('MONTH_FULL');

    await database.delete(bookings).where(eq(bookings.academyId, academyId));
    await database.update(monthlySlots).set({ capacity: 0 }).where(eq(monthlySlots.academyId, academyId));
    const closed = await app.inject({ method: 'POST', url: '/api/bookings', payload: bookingPayload() });
    expect(closed.statusCode).toBe(409);
    expect(closed.json().error.code).toBe('MONTH_NOT_OPEN');

    await database.delete(monthlySlots).where(eq(monthlySlots.academyId, academyId));
    const unallocated = await app.inject({ method: 'POST', url: '/api/bookings', payload: bookingPayload() });
    expect(unallocated.statusCode).toBe(409);
    expect(unallocated.json().error.code).toBe('MONTH_UNALLOCATED');

    const incompatible = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: bookingPayload({ license_type: 'Moto' }),
    });
    expect(incompatible.statusCode).toBe(409);
    expect(incompatible.json().error.code).toBe('LICENSE_NOT_OFFERED');
  });

  it('looks up exact phone and email matches without PII in URLs, responses, or logs', async () => {
    const phone = '+60129876543';
    const email = 'lookup.synthetic@example.test';
    const name = 'Synthetic Lookup Person';
    await database.insert(bookings).values({
      academyId,
      month: monthToDateString(month),
      studentName: name,
      phone,
      email,
      licenseType: 'PDL',
      transmission: 'MANUAL',
      status: 'pending',
    });

    logs = '';
    const byPhone = await app.inject({
      method: 'POST',
      url: '/api/bookings/lookup',
      payload: { phone: '012 987 6543' },
    });
    const byEmail = await app.inject({
      method: 'POST',
      url: '/api/bookings/lookup',
      payload: { email },
    });
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(byPhone.statusCode).toBe(200);
    expect(byEmail.statusCode).toBe(200);
    expect(byPhone.json().data).toHaveLength(1);
    expect(byEmail.json().data).toHaveLength(1);
    expect(byPhone.raw.req.url).toBe('/api/bookings/lookup');
    expect(byEmail.raw.req.url).toBe('/api/bookings/lookup');

    for (const value of [name, phone, email]) {
      expect(byPhone.body).not.toContain(value);
      expect(byEmail.body).not.toContain(value);
      expect(logs).not.toContain(value);
      expect(logs).not.toContain(encodeURIComponent(value));
    }
  });
});
