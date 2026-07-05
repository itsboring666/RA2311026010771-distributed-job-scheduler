import request from 'supertest';
import { app } from '../index';
import prismaMock from '../__mocks__/prisma';
import jwt from 'jsonwebtoken';

import { generateTokens } from '../utils/jwt';

jest.mock('../queue/queue-manager', () => ({
  queueManager: {
    getQueue: jest.fn().mockReturnValue({
      add: jest.fn().mockResolvedValue({ id: 'bullmq-job-1' })
    })
  }
}));

describe('Job API & Scheduler', () => {
  const { accessToken: token } = generateTokens('user123', 'MEMBER');

  it('should enqueue a simple job', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'user123', email: 'test@test.com' } as any);
    prismaMock.projectMember.findUnique.mockResolvedValue({ role: 'ADMIN' } as any);
    prismaMock.projectQueue.findUnique.mockResolvedValue({
      id: 'q1', projectId: 'p1', name: 'Queue 1', concurrency: 1,
      status: 'Active', priority: 0, retryPolicy: 'fixed', maxAttempts: 3,
      isPaused: false, createdAt: new Date(), updatedAt: new Date()
    } as any);

    prismaMock.job.create.mockResolvedValue({
      id: 'job1',
      queueId: 'q1',
      bullmqJobId: 'bullmq-job-1',
      type: 'Test Job',
      data: {},
      status: 'PENDING',
      result: null,
      error: null,
      priority: null,
      metadata: null,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);
    prismaMock.job.update.mockResolvedValue({
      id: 'job1',
      queueId: 'q1',
      bullmqJobId: 'bullmq-job-1',
      type: 'Test Job',
      data: {},
      status: 'PENDING',
      result: null,
      error: null,
      priority: null,
      metadata: null,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);

    const res = await request(app)
      .post('/api/projects/p1/queues/q1/jobs')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'Test Job', data: {} });

    if (res.status === 500) console.log(res.body);

    expect(res.status).toBe(201);
    expect(res.body.data.type).toBe('Test Job');
  });

  it('should schedule a cron job', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'user123', email: 'test@test.com' } as any);
    prismaMock.projectMember.findUnique.mockResolvedValue({ role: 'ADMIN' } as any);
    prismaMock.projectQueue.findUnique.mockResolvedValue({
      id: 'q1', projectId: 'p1', name: 'Queue 1', concurrency: 1,
      status: 'Active', priority: 0, retryPolicy: 'fixed', maxAttempts: 3,
      isPaused: false, createdAt: new Date(), updatedAt: new Date()
    } as any);

    prismaMock.scheduledJob.create.mockResolvedValue({
      id: 'job2',
      queueId: 'q1',
      type: 'Cron Job',
      data: {},
      cron: '* * * * *',
      timezone: 'UTC',
      nextRunAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);


    const res = await request(app)
      .post('/api/projects/p1/queues/q1/jobs')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'Cron Job', data: {}, cron: '* * * * *', timezone: 'UTC' });

    if (res.status === 500) console.log(res.body);

    expect(res.status).toBe(201);
    expect(res.body.data.isActive).toBe(true);
    expect(res.body.data.cron).toBe('* * * * *');
  });
});
