import { queueManager } from '../queue/queue-manager';
import prismaMock from '../__mocks__/prisma';

jest.mock('bullmq', () => {
  return {
    Queue: jest.fn().mockImplementation(() => ({
      close: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      getJobCounts: jest.fn().mockResolvedValue({
        waiting: 0, active: 1, completed: 5, failed: 0, delayed: 0, paused: 0
      })
    })),
    Worker: jest.fn().mockImplementation((name, processor, options) => {
      return {
        close: jest.fn(),
        on: jest.fn(),
      }
    })
  }
});


describe('Queue Manager', () => {
  it('should create a new queue and worker instance', async () => {
    const queue = await queueManager.setupQueue('q123', 'Test Queue', 5);
    expect(queue).toBeDefined();
    
    const stats = await queueManager.getQueueStats('q123');
    expect(stats?.active).toBe(1);
    expect(stats?.completed).toBe(5);
  });

  it('should remove an existing queue', async () => {
    await queueManager.setupQueue('q456', 'Queue To Remove', 2);
    expect(queueManager.getQueue('q456')).toBeDefined();

    await queueManager.removeQueue('q456');
    expect(queueManager.getQueue('q456')).toBeUndefined();
  });
});
