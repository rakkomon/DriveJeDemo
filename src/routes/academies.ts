import { and, asc, count, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { db } from '../db/index.js';
import { academies, bookings, instructors, monthlySlots } from '../db/schema.js';
import { getRollingMonths, monthToDateString } from '../lib/months.js';
import {
  academyIdParamSchema,
  emptyInputSchema,
  listAcademiesQuerySchema,
} from '../lib/validation.js';

type AcademyRow = typeof academies.$inferSelect;
type InstructorRow = typeof instructors.$inferSelect;

function validationError(reply: FastifyReply) {
  return reply.code(400).send({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid query or path parameters',
    },
  });
}

function notFound(reply: FastifyReply) {
  return reply.code(404).send({
    error: {
      code: 'ACADEMY_NOT_FOUND',
      message: 'Academy not found',
    },
  });
}

function serializeAcademy(academy: AcademyRow) {
  return {
    id: academy.id,
    name: academy.name,
    city: academy.city,
    state: academy.state,
    description: academy.description,
    license_types: academy.licenseTypes,
    hero_image: academy.heroImage,
    badge_tag: academy.badgeTag,
    is_verified: academy.isVerified,
    created_at: academy.createdAt.toISOString(),
    price_min_sen: academy.priceMinSen,
    price_max_sen: academy.priceMaxSen,
    rating_avg: Number(academy.ratingAvg),
    rating_count: academy.ratingCount,
    pass_rate_pct: academy.passRatePct,
    years_operating: academy.yearsOperating,
    students_trained: academy.studentsTrained,
    days_to_first_lesson: academy.daysToFirstLesson,
  };
}

function serializeInstructor(instructor: InstructorRow) {
  return {
    id: instructor.id,
    name: instructor.name,
    initials: instructor.initials,
    rating_avg: Number(instructor.ratingAvg),
    rating_count: instructor.ratingCount,
    years: instructor.years,
    languages: instructor.languages,
  };
}

export async function academyRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/academies', async (request, reply) => {
    const parsed = listAcademiesQuerySchema.safeParse(request.query);
    if (!parsed.success) return validationError(reply);

    const query = parsed.data;
    const conditions: SQL[] = [];

    if (query.q) {
      const search = query.q.toLowerCase();
      conditions.push(sql`(
        strpos(lower(${academies.name}), ${search}) > 0
        OR strpos(lower(${academies.city}), ${search}) > 0
      )`);
    }

    if (query.city) {
      conditions.push(eq(academies.city, query.city));
    }

    if (query.license_type) {
      conditions.push(sql`${academies.licenseTypes} @> ARRAY[${query.license_type}]::text[]`);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const orderBy = query.sort === 'newest'
      ? [desc(academies.createdAt), asc(academies.id)]
      : [desc(academies.ratingAvg), asc(academies.id)];

    const [rows, totals] = await Promise.all([
      db.select()
        .from(academies)
        .where(where)
        .orderBy(...orderBy)
        .limit(query.limit)
        .offset(query.offset),
      db.select({ total: count() })
        .from(academies)
        .where(where),
    ]);

    return {
      data: rows.map(serializeAcademy),
      total: Number(totals[0]?.total ?? 0),
      limit: query.limit,
      offset: query.offset,
    };
  });

  app.get('/api/academies/:id', async (request, reply) => {
    const params = academyIdParamSchema.safeParse(request.params);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !query.success) return validationError(reply);

    const [academy] = await db.select()
      .from(academies)
      .where(eq(academies.id, params.data.id))
      .limit(1);

    if (!academy) return notFound(reply);

    const instructorRows = await db.select()
      .from(instructors)
      .where(eq(instructors.academyId, academy.id))
      .orderBy(asc(instructors.sortOrder), asc(instructors.id));

    return {
      data: {
        ...serializeAcademy(academy),
        instructors: instructorRows.map(serializeInstructor),
      },
    };
  });

  app.get('/api/academies/:id/availability', async (request, reply) => {
    const params = academyIdParamSchema.safeParse(request.params);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !query.success) return validationError(reply);

    const [academy] = await db.select({ id: academies.id })
      .from(academies)
      .where(eq(academies.id, params.data.id))
      .limit(1);

    if (!academy) return notFound(reply);

    const months = getRollingMonths();
    const firstMonth = monthToDateString(months[0]);
    const lastMonth = monthToDateString(months[months.length - 1]);

    const [slotRows, reservedRows] = await Promise.all([
      db.select({
        month: monthlySlots.month,
        capacity: monthlySlots.capacity,
      })
        .from(monthlySlots)
        .where(and(
          eq(monthlySlots.academyId, academy.id),
          gte(monthlySlots.month, firstMonth),
          lte(monthlySlots.month, lastMonth),
        )),
      db.select({
        month: bookings.month,
        reserved: count(),
      })
        .from(bookings)
        .where(and(
          eq(bookings.academyId, academy.id),
          gte(bookings.month, firstMonth),
          lte(bookings.month, lastMonth),
          inArray(bookings.status, ['pending', 'confirmed']),
        ))
        .groupBy(bookings.month),
    ]);

    const slots = new Map(slotRows.map((slot) => [slot.month, slot.capacity]));
    const reservedByMonth = new Map(reservedRows.map((row) => [row.month, Number(row.reserved)]));

    return months.map((month) => {
      const date = monthToDateString(month);
      const reserved = reservedByMonth.get(date) ?? 0;
      const capacity = slots.get(date);

      if (capacity === undefined) {
        return {
          month,
          capacity: 0,
          reserved,
          remaining: 0,
          status: 'unallocated' as const,
        };
      }

      return {
        month,
        capacity,
        reserved,
        remaining: Math.max(capacity - reserved, 0),
        status: reserved >= capacity ? 'full' as const : 'available' as const,
      };
    });
  });
}
