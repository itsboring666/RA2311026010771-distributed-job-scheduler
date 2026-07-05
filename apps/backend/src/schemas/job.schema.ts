import { z } from 'zod';

const baseJobPayload = z.object({
  type: z.string().min(1, 'Job type is required'),
  data: z.record(z.string(), z.any()).default({}),
  priority: z.number().int().min(1).optional(),
  delay: z.number().int().min(0).optional(),
  cron: z.string().optional(),
  timezone: z.string().optional(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const createJobSchema = z.object({
  body: baseJobPayload,
});

export const createBatchJobsSchema = z.object({
  body: z.object({
    jobs: z.array(baseJobPayload).min(1, 'At least one job is required'),
  }),
});

export const getJobsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    status: z.enum(['PENDING', 'ACTIVE', 'COMPLETED', 'FAILED', 'DELAYED', 'CANCELLED']).optional(),
    type: z.string().optional(),
    tags: z.string().optional(), // Comma-separated list of tags
  }),
});

export const searchJobsSchema = z.object({
  query: z.object({
    q: z.string().min(1, 'Search query required'),
    page: z.string().regex(/^\\d+$/).optional(),
    limit: z.string().regex(/^\\d+$/).optional(),
  }),
});
