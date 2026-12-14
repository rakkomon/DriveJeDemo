import type { FastifyInstance, FastifyReply } from 'fastify';
import {
  bookingIdParamSchema,
  createBookingBodySchema,
  emptyInputSchema,
  lookupBookingBodySchema,
} from '../lib/validation.js';
import {
  BookingServiceError,
  createBooking,
  findPublicBookings,
  getPublicBooking,
} from '../services/booking-service.js';

const mutationRateLimit = {
  max: 10,
  timeWindow: '1 minute',
};

function validationError(reply: FastifyReply) {
  return reply.code(400).send({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid booking details',
    },
  });
}

export async function bookingRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/bookings', {
    config: { rateLimit: mutationRateLimit },
  }, async (request, reply) => {
    const body = createBookingBodySchema.safeParse(request.body);
    const query = emptyInputSchema.safeParse(request.query);
    if (!body.success || !query.success) return validationError(reply);

    try {
      const booking = await createBooking(body.data);
      return reply.code(201).send({ data: booking });
    } catch (error) {
      if (error instanceof BookingServiceError) {
        return reply.code(error.statusCode).send({
          error: {
            code: error.code,
            message: error.message,
          },
        });
      }
      throw error;
    }
  });

  app.get('/api/bookings/:id', async (request, reply) => {
    const params = bookingIdParamSchema.safeParse(request.params);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !query.success) return validationError(reply);

    const booking = await getPublicBooking(params.data.id);
    if (!booking) {
      return reply.code(404).send({
        error: {
          code: 'BOOKING_NOT_FOUND',
          message: 'Booking not found',
        },
      });
    }

    return { data: booking };
  });

  app.post('/api/bookings/lookup', {
    config: { rateLimit: mutationRateLimit },
  }, async (request, reply) => {
    const body = lookupBookingBodySchema.safeParse(request.body);
    const query = emptyInputSchema.safeParse(request.query);
    if (!body.success || !query.success) return validationError(reply);

    const rows = await findPublicBookings(body.data);
    return { data: rows };
  });
}
