import app from './app.js';
import env, { assertRequiredEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { logger } from './middleware/request-logger.js';

async function startServer() {
  try {
    assertRequiredEnv(['MONGODB_URI', 'CLERK_SECRET_KEY']);
    await connectDatabase();
    logger.info('Connected to MongoDB Atlas');

    app.listen(env.PORT, () => {
      logger.info(`FriendSpace backend running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    logger.error({ err: error.message }, 'Failed to start server');
    process.exit(1);
  }
}

startServer();
