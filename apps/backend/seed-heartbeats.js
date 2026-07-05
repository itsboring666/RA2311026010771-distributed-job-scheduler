const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  const workers = await p.workerNode.findMany();
  for (const w of workers) {
    const existing = await p.workerHeartbeat.count({ where: { workerId: w.id } });
    if (existing === 0) {
      await p.workerHeartbeat.createMany({
        data: [
          { workerId: w.id, cpuUsage: Math.round(Math.random()*40+10), memUsage: Math.round(Math.random()*200+150) },
          { workerId: w.id, cpuUsage: Math.round(Math.random()*40+10), memUsage: Math.round(Math.random()*200+150) }
        ]
      });
      console.log('Added heartbeats for worker', w.id);
    } else {
      console.log('Worker', w.id, 'already has', existing, 'heartbeats');
    }
  }
  console.log('Done');
  await p.$disconnect();
})();
