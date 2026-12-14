import { z } from 'zod';
import { isValidMonth } from './months.js';

export const emptyInputSchema = z.object({}).strict();

export const monthSchema = z.string().refine(isValidMonth, {
  message: 'Month must use a valid YYYY-MM value',
});

export const academyIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
}).strict();

export const bookingIdParamSchema = z.object({
  id: z.string().uuid(),
}).strict();

export const phoneSchema = z.string()
  .trim()
  .transform((value) => {
    const compact = value.replace(/[\s()-]/g, '');
    if (compact.startsWith('00')) return `+${compact.slice(2)}`;
    if (compact.startsWith('0')) return `+60${compact.slice(1)}`;
    return compact;
  })
  .pipe(z.string().regex(/^\+601[0-9]{8,9}$/, 'Enter a valid Malaysian mobile number'));

export const emailSchema = z.string()
  .trim()
  .toLowerCase()
  .pipe(z.string().email().max(320));

export const licenseTypeSchema = z.enum(['PDL', 'CDL', 'Moto']);

export const listAcademiesQuerySchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  license_type: licenseTypeSchema.optional(),
  sort: z.enum(['rating', 'newest']).default('rating'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
}).strict();

export const transmissionSchema = z.enum(['AUTO', 'MANUAL']);

export const createBookingBodySchema = z.object({
  academy_id: z.number().int().positive(),
  month: monthSchema,
  student_name: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  email: emailSchema,
  license_type: licenseTypeSchema,
  transmission: transmissionSchema,
}).strict();

export const lookupBookingBodySchema = z.object({
  phone: phoneSchema.optional(),
  email: emailSchema.optional(),
}).strict().refine(
  (value) => Number(value.phone !== undefined) + Number(value.email !== undefined) === 1,
  { message: 'Provide exactly one of phone or email' },
);

export const bookingStatusSchema = z.enum(['pending', 'confirmed', 'rejected', 'cancelled']);

export const academyLoginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
}).strict();

export const academyOverviewQuerySchema = z.object({
  month: monthSchema.optional(),
}).strict();

export const academyBookingsQuerySchema = z.object({
  month: monthSchema.optional(),
  status: bookingStatusSchema.optional(),
  search: z.string().trim().min(1).max(64).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(10),
}).strict();

export const academyBookingActionSchema = z.object({
  action: z.enum(['confirm', 'reject', 'cancel']),
}).strict();

export const academyMonthParamSchema = z.object({
  month: monthSchema,
}).strict();

export const academyCapacityBodySchema = z.object({
  capacity: z.number().int().min(0).max(10_000),
}).strict();
