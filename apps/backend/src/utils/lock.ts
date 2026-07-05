import Client from 'ioredis';
import Redlock from 'redlock';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = new Client(redisUrl, { maxRetriesPerRequest: null });

// Initialize Redlock with a single Redis instance (or multiple for real distributed lock)
export const redlock = new Redlock(
  [redisClient],
  {
    driftFactor: 0.01,
    retryCount:  10,
    retryDelay:  200,
    retryJitter:  200,
    automaticExtensionThreshold: 500,
  }
);
