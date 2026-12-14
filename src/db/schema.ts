import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  char,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const academies = pgTable(
  'academies',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    name: text('name').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    description: text('description').notNull(),
    licenseTypes: text('license_types').array().notNull(),
    heroImage: text('hero_image').notNull(),
    badgeTag: text('badge_tag'),
    isVerified: boolean('is_verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    priceMinSen: integer('price_min_sen').notNull(),
    priceMaxSen: integer('price_max_sen').notNull(),
    ratingAvg: numeric('rating_avg', { precision: 2, scale: 1 }).notNull(),
    ratingCount: integer('rating_count').notNull(),
    passRatePct: smallint('pass_rate_pct').notNull(),
    yearsOperating: smallint('years_operating').notNull(),
    studentsTrained: integer('students_trained').notNull(),
    daysToFirstLesson: smallint('days_to_first_lesson').notNull(),
  },
  (table) => [
    check('academies_name_length', sql`char_length(btrim(${table.name})) BETWEEN 1 AND 160`),
    check('academies_city_length', sql`char_length(btrim(${table.city})) BETWEEN 1 AND 100`),
    check('academies_state_length', sql`char_length(btrim(${table.state})) BETWEEN 1 AND 100`),
    check('academies_description_not_empty', sql`char_length(btrim(${table.description})) > 0`),
    check(
      'academies_license_types_valid',
      sql`cardinality(${table.licenseTypes}) > 0 AND ${table.licenseTypes} <@ ARRAY['PDL', 'CDL', 'Moto']::text[]`,
    ),
    check('academies_hero_image_local', sql`${table.heroImage} LIKE '/assets/%'`),
    check(
      'academies_badge_tag_valid',
      sql`${table.badgeTag} IS NULL OR ${table.badgeTag} IN ('popular', 'top_rated', 'best_price')`,
    ),
    check('academies_price_min_nonnegative', sql`${table.priceMinSen} >= 0`),
    check('academies_price_max_nonnegative', sql`${table.priceMaxSen} >= 0`),
    check('academies_price_range_valid', sql`${table.priceMinSen} <= ${table.priceMaxSen}`),
    check('academies_rating_avg_valid', sql`${table.ratingAvg} BETWEEN 0.0 AND 5.0`),
    check('academies_rating_count_nonnegative', sql`${table.ratingCount} >= 0`),
    check('academies_pass_rate_valid', sql`${table.passRatePct} BETWEEN 0 AND 100`),
    check('academies_years_operating_nonnegative', sql`${table.yearsOperating} >= 0`),
    check('academies_students_trained_nonnegative', sql`${table.studentsTrained} >= 0`),
    check('academies_days_to_first_lesson_nonnegative', sql`${table.daysToFirstLesson} >= 0`),
    index('academies_city_idx').on(table.city),
    index('academies_license_types_idx').using('gin', table.licenseTypes),
    index('academies_rating_idx').on(table.ratingAvg.desc(), table.id),
    index('academies_created_at_idx').on(table.createdAt.desc(), table.id),
  ],
);

export const instructors = pgTable(
  'instructors',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    academyId: bigint('academy_id', { mode: 'number' })
      .notNull()
      .references(() => academies.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    initials: text('initials').notNull(),
    ratingAvg: numeric('rating_avg', { precision: 2, scale: 1 }).notNull(),
    ratingCount: integer('rating_count').notNull(),
    years: smallint('years').notNull(),
    languages: text('languages').array().notNull(),
    sortOrder: smallint('sort_order').notNull().default(0),
  },
  (table) => [
    check('instructors_name_length', sql`char_length(btrim(${table.name})) BETWEEN 1 AND 120`),
    check('instructors_initials_length', sql`char_length(btrim(${table.initials})) BETWEEN 1 AND 4`),
    check('instructors_rating_avg_valid', sql`${table.ratingAvg} BETWEEN 0.0 AND 5.0`),
    check('instructors_rating_count_nonnegative', sql`${table.ratingCount} >= 0`),
    check('instructors_years_nonnegative', sql`${table.years} >= 0`),
    check('instructors_languages_not_empty', sql`cardinality(${table.languages}) > 0`),
    index('instructors_academy_order_idx').on(table.academyId, table.sortOrder, table.id),
  ],
);

export const monthlySlots = pgTable(
  'monthly_slots',
  {
    academyId: bigint('academy_id', { mode: 'number' })
      .notNull()
      .references(() => academies.id, { onDelete: 'cascade' }),
    month: date('month', { mode: 'string' }).notNull(),
    capacity: integer('capacity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.academyId, table.month], name: 'monthly_slots_pkey' }),
    check('monthly_slots_month_first_day', sql`${table.month} = date_trunc('month', ${table.month})::date`),
    check('monthly_slots_capacity_nonnegative', sql`${table.capacity} >= 0`),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    academyId: bigint('academy_id', { mode: 'number' })
      .notNull()
      .references(() => academies.id, { onDelete: 'restrict' }),
    month: date('month', { mode: 'string' }).notNull(),
    studentName: text('student_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email').notNull(),
    licenseType: text('license_type').notNull(),
    transmission: text('transmission').notNull(),
    status: text('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    check('bookings_month_first_day', sql`${table.month} = date_trunc('month', ${table.month})::date`),
    check('bookings_student_name_length', sql`char_length(btrim(${table.studentName})) BETWEEN 1 AND 120`),
    check('bookings_phone_normalized', sql`${table.phone} ~ '^\\+?[0-9]{8,15}$'`),
    check(
      'bookings_email_normalized',
      sql`char_length(${table.email}) <= 320 AND ${table.email} = lower(btrim(${table.email})) AND position('@' IN ${table.email}) > 1`,
    ),
    check('bookings_license_type_valid', sql`${table.licenseType} IN ('PDL', 'CDL', 'Moto')`),
    check('bookings_transmission_valid', sql`${table.transmission} IN ('AUTO', 'MANUAL')`),
    check(
      'bookings_status_valid',
      sql`${table.status} IN ('pending', 'confirmed', 'rejected', 'cancelled')`,
    ),
    index('bookings_academy_month_status_idx').on(table.academyId, table.month, table.status),
    index('bookings_academy_created_idx').on(table.academyId, table.createdAt.desc(), table.id),
    index('bookings_phone_idx').on(table.phone),
    index('bookings_email_idx').on(table.email),
  ],
);

export const academyUsers = pgTable(
  'academy_users',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    academyId: bigint('academy_id', { mode: 'number' })
      .notNull()
      .references(() => academies.id, { onDelete: 'restrict' }),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'academy_users_email_normalized',
      sql`char_length(${table.email}) <= 320 AND ${table.email} = lower(btrim(${table.email})) AND position('@' IN ${table.email}) > 1`,
    ),
    check('academy_users_password_argon2id', sql`${table.passwordHash} LIKE '$argon2id$%'`),
    uniqueIndex('academy_users_email_unique').on(table.email),
    index('academy_users_academy_idx').on(table.academyId),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: char('token_hash', { length: 64 }).primaryKey(),
    academyUserId: bigint('academy_user_id', { mode: 'number' })
      .notNull()
      .references(() => academyUsers.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    check('sessions_token_hash_hex', sql`${table.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check('sessions_expiry_after_creation', sql`${table.expiresAt} > ${table.createdAt}`),
    index('sessions_user_idx').on(table.academyUserId),
    index('sessions_expires_idx').on(table.expiresAt),
  ],
);
