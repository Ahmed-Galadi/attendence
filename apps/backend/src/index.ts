import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import { initSocket } from './socket';
import { config } from './config/env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { ensureBucket } from './lib/storage';

const httpServer = http.createServer(app);
initSocket(httpServer);

const start = async () => {
  try {
    await prisma.$connect();
    logger.info('Database connected');
    await ensureBucket();

    httpServer.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err });
    process.exit(1);
  }
};

let shuttingDown = false;
const shutdown = (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received - shutting down gracefully`);
  httpServer.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
