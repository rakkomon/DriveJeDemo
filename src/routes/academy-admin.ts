import type { FastifyInstance, FastifyReply } from 'fastify';
import {
  clearAcademySessionCookie,
  createAcademySession,
  destroyAcademySession,
  getAcademySessionToken,
  hasValidAcademyOrigin,
  resolveAcademySession,
  setAcademySessionCookie,
} from '../lib/auth.js';
import {
  academyBookingActionSchema,
  academyBookingsQuerySchema,
  academyCapacityBodySchema,
  academyLoginBodySchema,
  academyMonthParamSchema,
  academyOverviewQuerySchema,
  bookingIdParamSchema,
  emptyInputSchema,
} from '../lib/validation.js';
import {
  AcademyServiceError,
  getAcademyBooking,
  getAcademyOverview,
  getAcademySlots,
  listAcademyBookings,
  transitionAcademyBooking,
  updateAcademySlot,
  verifyAcademyLogin,
} from '../services/academy-service.js';

function unauthorized(reply: FastifyReply) {
  return reply.code(401).send({
    error: {
      code: 'AUTH_REQUIRED',
      message: 'A valid academy session is required',
    },
  });
}

function validationError(reply: FastifyReply) {
  return reply.code(400).send({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid academy request',
    },
  });
}

function serviceError(reply: FastifyReply, error: AcademyServiceError) {
  return reply.code(error.statusCode).send({
    error: {
      code: error.code,
      message: error.message,
    },
  });
}

export async function academyAdminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', async (request, reply) => {
    const stateChanging = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);
    if (stateChanging && !hasValidAcademyOrigin(request)) {
      return reply.code(403).send({
        error: {
          code: 'CSRF_REJECTED',
          message: 'Request origin is not allowed',
        },
      });
    }
  });

  app.post('/api/academy/login', {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const body = academyLoginBodySchema.safeParse(request.body);
    const query = emptyInputSchema.safeParse(request.query);
    if (!body.success || !query.success) return validationError(reply);

    const user = await verifyAcademyLogin(body.data.email, body.data.password);
    if (!user) {
      return reply.code(401).send({
        error: {
          code: 'INVALID_LOGIN',
          message: 'Email or password is incorrect',
        },
      });
    }

    const session = await createAcademySession(
      user.academyUserId,
      getAcademySessionToken(request),
    );
    setAcademySessionCookie(reply, session.token, session.expiresAt);

    return {
      data: {
        academy: { id: user.academyId, name: user.academyName },
        user: { email: user.email },
      },
    };
  });

  app.post('/api/academy/logout', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) {
      clearAcademySessionCookie(reply);
      return unauthorized(reply);
    }

    await destroyAcademySession(request);
    clearAcademySessionCookie(reply);
    return { data: { success: true } };
  });

  app.get('/api/academy/me', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    return {
      data: {
        academy: { id: session.academyId, name: session.academyName },
        user: { email: session.email },
        expires_at: session.expiresAt.toISOString(),
      },
    };
  });

  app.get('/api/academy/overview', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const query = academyOverviewQuerySchema.safeParse(request.query);
    if (!query.success) return validationError(reply);
    return { data: await getAcademyOverview(session.academyId, query.data.month) };
  });

  app.get('/api/academy/bookings', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const query = academyBookingsQuerySchema.safeParse(request.query);
    if (!query.success) return validationError(reply);
    return listAcademyBookings(session.academyId, query.data);
  });

  app.get('/api/academy/bookings/:id', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const params = bookingIdParamSchema.safeParse(request.params);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !query.success) return validationError(reply);

    const booking = await getAcademyBooking(session.academyId, params.data.id);
    if (!booking) {
      return reply.code(404).send({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' },
      });
    }
    return { data: booking };
  });

  app.patch('/api/academy/bookings/:id', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const params = bookingIdParamSchema.safeParse(request.params);
    const body = academyBookingActionSchema.safeParse(request.body);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !body.success || !query.success) return validationError(reply);

    try {
      const result = await transitionAcademyBooking(session.academyId, params.data.id, body.data.action);
      return { data: result.booking, overview: result.overview, slot: result.slot };
    } catch (error) {
      if (error instanceof AcademyServiceError) return serviceError(reply, error);
      throw error;
    }
  });

  app.get('/api/academy/slots', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const query = emptyInputSchema.safeParse(request.query);
    if (!query.success) return validationError(reply);
    return { data: await getAcademySlots(session.academyId) };
  });

  app.put('/api/academy/slots/:month', async (request, reply) => {
    const session = await resolveAcademySession(request);
    if (!session) return unauthorized(reply);
    const params = academyMonthParamSchema.safeParse(request.params);
    const body = academyCapacityBodySchema.safeParse(request.body);
    const query = emptyInputSchema.safeParse(request.query);
    if (!params.success || !body.success || !query.success) return validationError(reply);

    try {
      const slot = await updateAcademySlot(session.academyId, params.data.month, body.data.capacity);
      return { data: slot };
    } catch (error) {
      if (error instanceof AcademyServiceError) return serviceError(reply, error);
      throw error;
    }
  });
}
