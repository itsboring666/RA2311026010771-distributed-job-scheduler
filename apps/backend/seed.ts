import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial data...');
  
  // Get first organization and project
  const org = await prisma.organization.findFirst();
  if (!org) {
    console.log('No organization found. Please register first.');
    return;
  }
  
  const projects = await prisma.project.findMany();
  if (projects.length === 0) {
    console.log('No projects found.');
    return;
  }
  
  for (const project of projects) {
    console.log(`Seeding data for project: ${project.id}`);
    
    // Check if queues already exist
    const existingQueues = await prisma.projectQueue.count({ where: { projectId: project.id }});
    if (existingQueues > 0) {
      console.log(`Project ${project.id} already has queues, skipping...`);
      continue;
    }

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
  
  // Create Workers
  const worker1 = await prisma.workerNode.create({
    data: {
      queueId: queue1.id,
      status: 'ACTIVE',
      hostname: 'worker-node-1',
      pid: 1042,
      concurrency: 5
    }
  });

  const worker2 = await prisma.workerNode.create({
    data: {
      queueId: queue2.id,
      status: 'ACTIVE',
      hostname: 'worker-node-2',
      pid: 1089,
      concurrency: 2
    }
  });

  // Create Jobs for Queue 1
  for (let i = 0; i < 5; i++) {
    const job = await prisma.job.create({
      data: {
        queueId: queue1.id,
        type: 'sendWelcomeEmail',
        data: { userId: i + 100 },
        status: i === 0 ? 'FAILED' : i < 3 ? 'COMPLETED' : 'PENDING',
        priority: 10
      }
    });

    const execution = await prisma.jobExecution.create({
      data: {
        jobId: job.id,
        workerId: worker1.id,
        status: job.status
      }
    });

    if (i === 0) {
      await prisma.deadLetterJob.create({
        data: {
          jobId: job.id,
          reason: 'Connection timeout to SMTP server',
          payload: { userId: i + 100 },
          failedAt: new Date()
        }
      });
      await prisma.jobLog.create({
        data: {
          jobExecutionId: execution.id,
          level: 'error',
          message: 'Connection timeout to SMTP server'
        }
      });
    } else if (i < 3) {
      await prisma.jobLog.create({
        data: {
          jobExecutionId: execution.id,
          level: 'info',
          message: 'Successfully sent email to user'
        }
      });
    }
  }

  // Create Jobs for Queue 2
  for (let i = 0; i < 3; i++) {
    const job = await prisma.job.create({
      data: {
        queueId: queue2.id,
        type: 'generateInvoicePdf',
        data: { invoiceId: i + 5000 },
        status: 'COMPLETED',
        priority: 5
      }
    });

    const execution = await prisma.jobExecution.create({
      data: {
        jobId: job.id,
        workerId: worker2.id,
        status: job.status
      }
    });
    
    await prisma.jobLog.create({
      data: {
        jobExecutionId: execution.id,
        level: 'info',
        message: `Generated PDF for invoice ${i + 5000} successfully.`
      }
    });
  }

  }

  console.log('Seeding completed successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
