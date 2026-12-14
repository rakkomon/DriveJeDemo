import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../db/index.js';
import { academies, bookings } from '../db/schema.js';
import { getRollingMonths, monthToDateString } from '../lib/months.js';
import type { createBookingBodySchema } from '../lib/validation.js';

type CreateBookingInput = z.infer<typeof createBookingBodySchema>;

type PublicBookingRow = {
  id: string;
  month: string;
  licenseType: string;
  transmission: string;
  status: string;
  createdAt: Date;
  academyId: number;
  academyName: string;
  academyCity: string;
  academyState: string;
  academyHeroImage: string;
};

const bookingSelection = {
  id: bookings.id,
  month: bookings.month,
  licenseType: bookings.licenseType,
  transmission: bookings.transmission,
  status: bookings.status,
  createdAt: bookings.createdAt,
  academyId: academies.id,
  academyName: academies.name,
  academyCity: academies.city,
  academyState: academies.state,
  academyHeroImage: academies.heroImage,
};

export class BookingServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'BookingServiceError';
  }
}

function serializeBooking(booking: PublicBookingRow) {
  return {
    id: booking.id,
    month: booking.month.slice(0, 7),
    license_type: booking.licenseType,
    transmission: booking.transmission,
    status: booking.status,
    created_at: booking.createdAt.toISOString(),
    academy: {
      id: booking.academyId,
      name: booking.academyName,
      city: booking.academyCity,
      state: booking.academyState,
      hero_image: booking.academyHeroImage,
    },
  };
}

export async function getPublicBooking(id: string) {
  const [booking] = await db.select(bookingSelection)
    .from(bookings)
    .innerJoin(academies, eq(bookings.academyId, academies.id))
    .where(eq(bookings.id, id))
    .limit(1);

  return booking ? serializeBooking(booking) : undefined;
}

export async function findPublicBookings(match: { phone?: string; email?: string }) {
  const condition: SQL = match.phone
    ? eq(bookings.phone, match.phone)
    : eq(bookings.email, match.email ?? '');

  const rows = await db.select(bookingSelection)
    .from(bookings)
    .innerJoin(academies, eq(bookings.academyId, academies.id))
    .where(condition)
    .orderBy(desc(bookings.createdAt), desc(bookings.id));

  return rows.map(serializeBooking);
}

export async function createBooking(input: CreateBookingInput) {
  const date = monthToDateString(input.month);

  const bookingId = await db.transaction(async (tx) => {
    const [academy] = await tx.select({
      id: academies.id,
      licenseTypes: academies.licenseTypes,
    })
      .from(academies)
      .where(eq(academies.id, input.academy_id))
      .limit(1);

    if (!academy) {
      throw new BookingServiceError(404, 'ACADEMY_NOT_FOUND', 'Academy not found');
    }

    if (!academy.licenseTypes.includes(input.license_type)) {
      throw new BookingServiceError(409, 'LICENSE_NOT_OFFERED', 'This licence type is not offered by the academy');
    }

    if (!getRollingMonths().includes(input.month)) {
      throw new BookingServiceError(409, 'MONTH_OUTSIDE_WINDOW', 'Choose a month in the current six-month window');
    }

    const slotRows = await tx.execute(sql`
      SELECT capacity
      FROM monthly_slots
      WHERE academy_id = ${input.academy_id}
        AND month = ${date}
      FOR UPDATE
    `);

    const rawCapacity = slotRows[0]?.capacity;
    if (rawCapacity === undefined || rawCapacity === null) {
      throw new BookingServiceError(409, 'MONTH_UNALLOCATED', 'This month is not open for booking');
    }
    const capacity = Number(rawCapacity);
    if (capacity === 0) {
      throw new BookingServiceError(409, 'MONTH_NOT_OPEN', 'This month is not open for booking');
    }

    const reservedRows = await tx.execute(sql`
      SELECT count(*)::int AS reserved
      FROM bookings
      WHERE academy_id = ${input.academy_id}
        AND month = ${date}
        AND status IN ('pending', 'confirmed')
    `);
    const reserved = Number(reservedRows[0]?.reserved ?? 0);

    if (reserved >= capacity) {
      throw new BookingServiceError(409, 'MONTH_FULL', 'That month just filled up');
    }

    const [inserted] = await tx.insert(bookings).values({
      academyId: input.academy_id,
      month: date,
      studentName: input.student_name,
      phone: input.phone,
      email: input.email,
      licenseType: input.license_type,
      transmission: input.transmission,
      status: 'pending',
    }).returning({ id: bookings.id });

    if (!inserted) throw new Error('Booking insert returned no ID');
    return inserted.id;
  });

  const booking = await getPublicBooking(bookingId);
  if (!booking) throw new Error('Created booking could not be loaded');
  return booking;
}
