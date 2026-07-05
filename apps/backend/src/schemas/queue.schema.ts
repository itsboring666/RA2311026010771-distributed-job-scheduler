import { z } from 'zod';

export const createQueueSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Queue name is required').regex(/^[a-zA-Z0-9-_]+$/, 'Invalid queue name format'),
    priority: z.number().int().min(0).optional(),
    concurrency: z.number().int().min(1).max(100).optional(),
    retryPolicy: z.enum(['fixed', 'exponential']).optional(),
    maxAttempts: z.number().int().min(1).max(20).optional(),
  }),
});

export const updateQueueSchema = z.object({
  body: z.object({
    priority: z.number().int().min(0).optional(),
    concurrency: z.number().int().min(1).max(100).optional(),
    retryPolicy: z.enum(['fixed', 'exponential']).optional(),
    maxAttempts: z.number().int().min(1).max(20).optional(),
  }),
});

export const getQueuesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    search: z.string().optional(),
  }),
});
