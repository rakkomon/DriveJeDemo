import path from 'node:path';
import Fastify, { type FastifyError } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { config } from './config.js';
import { academyIdParamSchema, bookingIdParamSchema, emptyInputSchema } from './lib/validation.js';
import { academyRoutes } from './routes/academies.js';
import { bookingRoutes } from './routes/bookings.js';
import { academyAdminRoutes } from './routes/academy-admin.js';
import type { DestinationStream } from 'pino';

export async function buildApp(options: { loggerStream?: DestinationStream } = {}) {
  const app = Fastify({
    logger: {
      level: config.logLevel,
      base: null,
      ...(options.loggerStream ? { stream: options.loggerStream } : {}),
      redact: {
        paths: [
          'req.headers',
          'req.body',
          'req.query',
          'req.params',
          'req.ip',
          'req.ips',
          'req.hostname',
          'res.headers',
          'request.headers',
          'request.body',
          'request.query',
          'request.ip',
          'headers',
          'body',
          'query',
          'ip',
          'ips',
          'remoteAddress',
          'remotePort',
          'student_name',
          'studentName',
          'phone',
          'email',
          'password',
          'passwordHash',
          'password_hash',
          'token',
          'tokenHash',
          'token_hash',
          '*.student_name',
          '*.studentName',
          '*.phone',
          '*.email',
          '*.password',
          '*.passwordHash',
          '*.password_hash',
          '*.token',
          '*.tokenHash',
          '*.token_hash',
          'err.message',
          'err.stack',
        ],
        remove: true,
      },
      serializers: {
        req(request) {
          return {
            id: request.id,
            method: request.method,
            route: request.routeOptions?.url ?? 'unmatched',
          };
        },
        res(reply) {
          return { statusCode: reply.statusCode };
        },
        err(error) {
          return {
            type: error.name,
            message: '',
            stack: '',
            code: 'code' in error ? String(error.code) : undefined,
          };
        },
      },
    },
  });

  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('X-Robots-Tag', 'noindex, nofollow');
    return payload;
  });

  await app.register(rateLimit, { global: false });
  await app.register(academyRoutes);
  await app.register(bookingRoutes);
  await app.register(academyAdminRoutes);
  await app.register(fastifyStatic, {
    root: path.resolve(process.cwd(), 'public'),
  });

  app.get('/academy-admin', async (_request, reply) => {
    return reply.sendFile('academy-admin.html');
  });

  app.get('/academy/:id', async (request, reply) => {
    const params = academyIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return reply.code(404).sendFile('academy.html');
    }
    return reply.sendFile('academy.html');
  });

  app.get('/bookings', async (_request, reply) => {
    return reply.sendFile('bookings.html');
  });

  app.get('/booking/:id', async (request, reply) => {
    const params = bookingIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return reply.code(404).sendFile('booking.html');
    }
    return reply.sendFile('booking.html');
  });

  app.get('/api/health', async (request, reply) => {
    const query = emptyInputSchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'The health endpoint does not accept query parameters',
        },
      });
    }

    return { status: 'ok' };
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ err: error, requestId: request.id }, 'request_failed');
    if (reply.sent) return;

    return reply.code(error.statusCode && error.statusCode < 500 ? error.statusCode : 500).send({
      error: {
        code: error.statusCode && error.statusCode < 500 ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
        message: error.statusCode && error.statusCode < 500 ? 'Invalid request' : 'Internal server error',
      },
    });
  });

  return app;
}
