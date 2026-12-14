import { and, asc, count, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { db } from '../db/index.js';
import { academies, academyUsers, bookings, monthlySlots } from '../db/schema.js';
import { getCurrentMonth, getRollingMonths, monthToDateString } from '../lib/months.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';

const dummyPasswordHash = await hashPassword('synthetic-unknown-academy-password');

type AdminBookingRow = {
  id: string;
  month: string;
  studentName: string;
  phone: string;
  email: string;
  licenseType: string;
  transmission: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

const adminBookingSelection = {
  id: bookings.id,
  month: bookings.month,
  studentName: bookings.studentName,
  phone: bookings.phone,
  email: bookings.email,
  licenseType: bookings.licenseType,
  transmission: bookings.transmission,
  status: bookings.status,
  createdAt: bookings.createdAt,
  updatedAt: bookings.updatedAt,
};

export class AcademyServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AcademyServiceError';
  }
}

function serializeAdminBooking(booking: AdminBookingRow) {
  return {
    id: booking.id,
    month: booking.month.slice(0, 7),
    student_name: booking.studentName,
    phone: booking.phone,
    email: booking.email,
    license_type: booking.licenseType,
    transmission: booking.transmission,
    status: booking.status,
    created_at: booking.createdAt.toISOString(),
    updated_at: booking.updatedAt.toISOString(),
  };
}

export async function verifyAcademyLogin(email: string, password: string) {
  const [user] = await db.select({
    id: academyUsers.id,
    academyId: academyUsers.academyId,
    academyName: academies.name,
    email: academyUsers.email,
    passwordHash: academyUsers.passwordHash,
  })
    .from(academyUsers)
    .innerJoin(academies, eq(academyUsers.academyId, academies.id))
    .where(eq(academyUsers.email, email))
    .limit(1);

  const valid = await verifyPassword(user?.passwordHash ?? dummyPasswordHash, password);
  if (!user || !valid) return undefined;

  return {
    academyUserId: user.id,
    academyId: user.academyId,
    academyName: user.academyName,
    email: user.email,
  };
}

async function reservedCount(academyId: number, month: string): Promise<number> {
  const [row] = await db.select({ reserved: count() })
    .from(bookings)
    .where(and(
      eq(bookings.academyId, academyId),
      eq(bookings.month, month),
      inArray(bookings.status, ['pending', 'confirmed']),
    ));
  return Number(row?.reserved ?? 0);
}

async function getSlot(academyId: number, month: string) {
  const date = monthToDateString(month);
  const [slot] = await db.select({ capacity: monthlySlots.capacity })
    .from(monthlySlots)
    .where(and(eq(monthlySlots.academyId, academyId), eq(monthlySlots.month, date)))
    .limit(1);
  const reserved = await reservedCount(academyId, date);
  const allocated = slot !== undefined;
  const capacity = slot?.capacity ?? 0;

  return {
    month,
    allocated,
    capacity,
    reserved,
    remaining: allocated ? Math.max(capacity - reserved, 0) : 0,
    status: !allocated ? 'unallocated' as const : reserved >= capacity ? 'full' as const : 'available' as const,
  };
}

export async function getAcademyOverview(academyId: number, requestedMonth?: string) {
  const month = requestedMonth ?? getCurrentMonth();
  const date = monthToDateString(month);
  const [metrics] = await db.select({
    total: count(),
    confirmed: sql<number>`count(*) FILTER (WHERE status = 'confirmed')::int`,
    pending: sql<number>`count(*) FILTER (WHERE status = 'pending')::int`,
    cancelled: sql<number>`count(*) FILTER (WHERE status = 'cancelled')::int`,
  })
    .from(bookings)
    .where(and(eq(bookings.academyId, academyId), eq(bookings.month, date)));
  const slot = await getSlot(academyId, month);

  return {
    month,
    total: Number(metrics?.total ?? 0),
    confirmed: Number(metrics?.confirmed ?? 0),
    pending: Number(metrics?.pending ?? 0),
    cancelled: Number(metrics?.cancelled ?? 0),
    capacity: slot.capacity,
    reserved: slot.reserved,
    remaining: slot.remaining,
    allocated: slot.allocated,
  };
}

export async function listAcademyBookings(
  academyId: number,
  filters: { month?: string; status?: string; search?: string; page: number; limit: number },
) {
  const conditions: SQL[] = [eq(bookings.academyId, academyId)];
  if (filters.month) conditions.push(eq(bookings.month, monthToDateString(filters.month)));
  if (filters.status) conditions.push(eq(bookings.status, filters.status));
  if (filters.search) {
    const search = filters.search.toLowerCase();
    conditions.push(sql`strpos(lower(cast(${bookings.id} as text)), ${search}) > 0`);
  }

  const [rows, totals] = await Promise.all([
    db.select(adminBookingSelection)
      .from(bookings)
      .where(and(...conditions))
      .orderBy(desc(bookings.createdAt), desc(bookings.id))
      .limit(filters.limit)
      .offset((filters.page - 1) * filters.limit),
    db.select({ total: count() }).from(bookings).where(and(...conditions)),
  ]);

  return {
    data: rows.map(serializeAdminBooking),
    total: Number(totals[0]?.total ?? 0),
    page: filters.page,
    limit: filters.limit,
  };
}

export async function getAcademyBooking(academyId: number, bookingId: string) {
  const [booking] = await db.select(adminBookingSelection)
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.academyId, academyId)))
    .limit(1);
  return booking ? serializeAdminBooking(booking) : undefined;
}

export async function transitionAcademyBooking(
  academyId: number,
  bookingId: string,
  action: 'confirm' | 'reject' | 'cancel',
) {
  const booking = await db.transaction(async (tx) => {
    const rows = await tx.execute(sql`
      SELECT status
      FROM bookings
      WHERE id = ${bookingId}
        AND academy_id = ${academyId}
      FOR UPDATE
    `);
    const currentStatus = rows[0]?.status;
    if (currentStatus === undefined || currentStatus === null) {
      throw new AcademyServiceError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    }

    const nextStatus = action === 'confirm'
      ? currentStatus === 'pending' ? 'confirmed' : undefined
      : action === 'reject'
        ? currentStatus === 'pending' ? 'rejected' : undefined
        : ['pending', 'confirmed'].includes(String(currentStatus)) ? 'cancelled' : undefined;

    if (!nextStatus) {
      throw new AcademyServiceError(409, 'INVALID_STATUS_TRANSITION', 'This booking status cannot be changed that way');
    }

    const [updated] = await tx.update(bookings)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(and(eq(bookings.id, bookingId), eq(bookings.academyId, academyId)))
      .returning(adminBookingSelection);

    return updated ? serializeAdminBooking(updated) : undefined;
  });

  if (!booking) throw new AcademyServiceError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  const [overview, slot] = await Promise.all([
    getAcademyOverview(academyId, booking.month),
    getSlot(academyId, booking.month),
  ]);

  return { booking, overview, slot };
}

export async function getAcademySlots(academyId: number) {
  return Promise.all(getRollingMonths().map((month) => getSlot(academyId, month)));
}

export async function updateAcademySlot(academyId: number, month: string, capacity: number) {
  if (!getRollingMonths().includes(month)) {
    throw new AcademyServiceError(409, 'MONTH_OUTSIDE_WINDOW', 'Choose a month in the current six-month window');
  }
  const date = monthToDateString(month);

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT capacity
      FROM monthly_slots
      WHERE academy_id = ${academyId}
        AND month = ${date}
      FOR UPDATE
    `);

    const reservedRows = await tx.execute(sql`
      SELECT count(*)::int AS reserved
      FROM bookings
      WHERE academy_id = ${academyId}
        AND month = ${date}
        AND status IN ('pending', 'confirmed')
    `);
    const reserved = Number(reservedRows[0]?.reserved ?? 0);
    if (capacity < reserved) {
      throw new AcademyServiceError(409, 'CAPACITY_BELOW_RESERVED', 'Capacity cannot be lower than reserved seats');
    }

    await tx.insert(monthlySlots).values({
      academyId,
      month: date,
      capacity,
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: [monthlySlots.academyId, monthlySlots.month],
      set: { capacity, updatedAt: new Date() },
    });
  });

  return getSlot(academyId, month);
}
