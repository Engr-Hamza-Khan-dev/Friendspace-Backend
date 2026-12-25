import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Webhook } from 'svix';
import env from './config/env.js';
import { connectDatabase, getDatabaseStatus } from './config/database.js';
import { requestLogger } from './middleware/request-logger.js';
import { generalLimiter } from './middleware/rate-limiter.js';
import { notFoundHandler } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import { sendError, sendSuccess } from './utils/api-response.js';
import { handleClerkWebhookEvent } from './services/user-sync.service.js';

import { createSchema, createYoga } from 'graphql-yoga';
import { typeDefs } from './graphql/schema.js';
import { resolvers } from './graphql/resolvers.js';
import { createGraphQLContext } from './graphql/context.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  })
);
app.use(requestLogger);

// Clerk webhook endpoint requires raw body for Svix signature verification
app.post(
  '/api/v1/webhooks/clerk',
  express.raw({ type: 'application/json', limit: '1mb' }),
  async (req, res, next) => {
    try {
      if (!env.CLERK_WEBHOOK_SECRET) {
        return sendError(res, 503, 'Clerk webhook secret is not configured.');
      }
      const svixId = req.headers['svix-id'];
      const svixTimestamp = req.headers['svix-timestamp'];
      const svixSignature = req.headers['svix-signature'];
      if (!svixId || !svixTimestamp || !svixSignature) {
        return sendError(res, 400, 'Missing Svix webhook headers.');
      }

      const wh = new Webhook(env.CLERK_WEBHOOK_SECRET);
      const evt = wh.verify(req.body, {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature,
      });

      await connectDatabase();
      await handleClerkWebhookEvent(evt.type, evt.data);
      return sendSuccess(res, 200, 'Webhook processed');
    } catch (error) {
      return next(error);
    }
  }
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/api', generalLimiter);

// Health check (does not expose secrets)
app.get('/api/v1/health', async (_req, res) => {
  let dbStatus = getDatabaseStatus();
  if (dbStatus !== 'connected' && env.MONGODB_URI && env.NODE_ENV !== 'test') {
    try {
      await connectDatabase();
      dbStatus = getDatabaseStatus();
    } catch {
      dbStatus = 'disconnected';
    }
  }

  return sendSuccess(res, 200, 'FriendSpace API is healthy', {
    status: 'ok',
    environment: env.NODE_ENV,
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB connection for all /api/v1 routes in serverless environments
app.use('/api/v1', async (_req, _res, next) => {
  try {
    if (env.NODE_ENV !== 'test') {
      await connectDatabase();
    }
    next();
  } catch (error) {
    next(error);
  }
});

const yoga = createYoga({
  schema: createSchema({ typeDefs, resolvers }),
  context: createGraphQLContext,
  graphqlEndpoint: '/graphql',
  cors: false,
  maskedErrors: false,
});

// Ensure MongoDB connection for /graphql in serverless environments
app.use('/graphql', async (req, res, next) => {
  try {
    if (env.NODE_ENV !== 'test') {
      await connectDatabase();
    }
    return yoga(req, res);
  } catch (error) {
    return next(error);
  }
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
