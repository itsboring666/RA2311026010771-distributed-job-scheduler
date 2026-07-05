import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial data...');

  // Ensure ALL users are members of ALL projects (so any logged-in user can access)
  const allUsers = await prisma.user.findMany();
  const allProjects = await prisma.project.findMany();

  console.log(`Found ${allUsers.length} users and ${allProjects.length} projects`);

  for (const user of allUsers) {
    for (const project of allProjects) {
      await prisma.projectMember.upsert({
        where: { userId_projectId: { userId: user.id, projectId: project.id } },
        update: {},
        create: {
          userId: user.id,
          projectId: project.id,
          role: 'OWNER'
        }
      });
    }
  }
  console.log('All users are now members of all projects.');

  // Seed queues, workers, jobs for each project that doesn't have any yet
  for (const project of allProjects) {
    const existingQueues = await prisma.projectQueue.count({ where: { projectId: project.id } });
    if (existingQueues > 0) {
      console.log(`Project "${project.name}" (${project.id}) already has ${existingQueues} queues, skipping queue seed...`);
      continue;
    }

    console.log(`Seeding queues and jobs for project "${project.name}" (${project.id})...`);

    const queue1 = await prisma.projectQueue.create({
      data: {
        projectId: project.id,
        name: 'email-delivery',
        priority: 10,
        concurrency: 5,
        maxAttempts: 3
      }
    });

    const queue2 = await prisma.projectQueue.create({
      data: {
        projectId: project.id,
        name: 'invoice-processing',
        priority: 5,
        concurrency: 2,
        maxAttempts: 5
      }
    });

    // Workers (seeded for display; actual BullMQ workers are registered on server start)
    const worker1 = await prisma.workerNode.upsert({
      where: { queueId_pid: { queueId: queue1.id, pid: 9999 } },
      update: {},
      create: {
        queueId: queue1.id,
        hostname: 'seed-worker-node',
        pid: 9999,
        status: 'ACTIVE',
        concurrency: 5
      }
    });

    const worker2 = await prisma.workerNode.upsert({
      where: { queueId_pid: { queueId: queue2.id, pid: 9998 } },
      update: {},
      create: {
        queueId: queue2.id,
        hostname: 'seed-worker-node',
        pid: 9998,
        status: 'ACTIVE',
        concurrency: 2
      }
    });

    // Seed initial heartbeat data so Workers page shows CPU/Memory immediately
    await prisma.workerHeartbeat.createMany({
      data: [
        { workerId: worker1.id, cpuUsage: 42, memUsage: 280 },
        { workerId: worker1.id, cpuUsage: 38, memUsage: 275 },
        { workerId: worker2.id, cpuUsage: 15, memUsage: 180 },
        { workerId: worker2.id, cpuUsage: 20, memUsage: 185 }
      ]
    });

    // Jobs for Queue 1
    const jobStatuses = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'FAILED', 'PENDING'];
    const jobTypes = ['sendWelcomeEmail', 'sendPasswordReset', 'sendInvoiceEmail', 'sendNewsletterBatch', 'sendOnboardingEmail'];
    const jobErrors = [null, null, null, 'SMTP connection timeout: Host unreachable', null];

    for (let i = 0; i < 5; i++) {
      const job = await prisma.job.create({
        data: {
          queueId: queue1.id,
          type: jobTypes[i],
          data: { userId: i + 100, email: `user${i + 100}@example.com` },
          status: jobStatuses[i],
          priority: 10,
          error: jobErrors[i]
        }
      });

      const execution = await prisma.jobExecution.create({
        data: {
          jobId: job.id,
          workerId: worker1.id,
          status: job.status === 'PENDING' ? 'PENDING' : job.status === 'COMPLETED' ? 'COMPLETED' : 'FAILED',
          retryCount: job.status === 'FAILED' ? 2 : 0,
          startTime: new Date(Date.now() - (5 - i) * 60 * 1000),
          ...(job.status !== 'PENDING' && {
            endTime: new Date(Date.now() - (5 - i) * 60 * 1000 + 1200),
            duration: 1200
          }),
          ...(job.status === 'FAILED' && { error: jobErrors[i] })
        }
      });

      if (job.status === 'FAILED') {
        await prisma.deadLetterJob.upsert({
          where: { jobId: job.id },
          update: {},
          create: {
            jobId: job.id,
            reason: jobErrors[i] || 'Unknown error',
            payload: { userId: i + 100 }
          }
        });
        await prisma.jobLog.create({
          data: { jobExecutionId: execution.id, level: 'error', message: jobErrors[i] || 'Unknown error' }
        });
      } else if (job.status === 'COMPLETED') {
        await prisma.jobLog.create({
          data: { jobExecutionId: execution.id, level: 'info', message: `Job ${job.type} completed successfully for user ${i + 100}` }
        });
      }
    }

    // Jobs for Queue 2
    for (let i = 0; i < 3; i++) {
      const job = await prisma.job.create({
        data: {
          queueId: queue2.id,
          type: 'generateInvoicePdf',
          data: { invoiceId: i + 5000, amount: (i + 1) * 150 },
          status: 'COMPLETED',
          priority: 5
        }
      });

      const execution = await prisma.jobExecution.create({
        data: {
          jobId: job.id,
          workerId: worker2.id,
          status: 'COMPLETED',
          retryCount: 0,
          startTime: new Date(Date.now() - (3 - i) * 120 * 1000),
          endTime: new Date(Date.now() - (3 - i) * 120 * 1000 + 2400),
          duration: 2400
        }
      });

      await prisma.jobLog.create({
        data: { jobExecutionId: execution.id, level: 'info', message: `PDF generated for invoice #${i + 5000} ($${(i + 1) * 150})` }
      });
    }

    console.log(`  ✓ Seeded 2 queues, 2 workers, 8 jobs for project "${project.name}"`);
  }

  console.log('\n✅ Seeding completed successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
