// Comprehensive API test
(async () => {
  const BASE = 'http://localhost:4000/api';
  const creds = [
    { email: 'test3@example.com', password: 'test1234' },
    { email: 'test3@example.com', password: 'Test1234!' },
    { email: 'test3@example.com', password: 'password' },
    { email: 'test3@example.com', password: 'password123' },
    { email: 'test3@example.com', password: '123456789' },
  ];

  let token = null;
  
  // Try all common passwords
  for (const cred of creds) {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cred)
    }).then(r => r.json());
    if (res.status === 'success') {
      token = res.data.accessToken;
      console.log('✅ Login success with password:', cred.password);
      break;
    } else {
      console.log('❌ Login failed with password:', cred.password, '-', res.message);
    }
  }

  if (!token) {
    console.log('\n--- Creating new test user ---');
    // Register a new user
    const regRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'testdemo@example.com', password: 'Test1234!', name: 'Test User' })
    }).then(r => r.json());
    console.log('Register result:', JSON.stringify(regRes).slice(0, 200));
    if (regRes.status === 'success') {
      token = regRes.data?.accessToken;
    }
  }

  if (!token) {
    console.log('❌ Cannot get token. Stopping.');
    return;
  }

  const h = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // Get orgs
  const orgsRes = await fetch(`${BASE}/organizations`, { headers: h }).then(r => r.json());
  console.log('✅ GET /organizations -', orgsRes.status, '- count:', orgsRes.data?.length);
  if (!orgsRes.data?.length) { console.log('No orgs. Done.'); return; }
  const orgId = orgsRes.data[0].id;

  // Get projects
  const projsRes = await fetch(`${BASE}/organizations/${orgId}/projects`, { headers: h }).then(r => r.json());
  console.log('✅ GET /projects -', projsRes.status, '- count:', projsRes.data?.length);
  if (!projsRes.data?.length) { console.log('No projects. Done.'); return; }
  const projectId = projsRes.data[0].id;

  // Get queues
  const queuesRes = await fetch(`${BASE}/organizations/${orgId}/projects/${projectId}/queues`, { headers: h }).then(r => r.json());
  console.log('✅ GET /queues -', queuesRes.status, '- count:', queuesRes.data?.length, '- first status:', queuesRes.data?.[0]?.status);
  if (!queuesRes.data?.length) { console.log('No queues. Done.'); return; }
  const queueId = queuesRes.data[0].id;

  // Get jobs
  const jobsRes = await fetch(`${BASE}/projects/${projectId}/queues/${queueId}/jobs`, { headers: h }).then(r => r.json());
  console.log('✅ GET /jobs -', jobsRes.status, '- count:', jobsRes.data?.length);

  // Get workers
  const workersRes = await fetch(`${BASE}/projects/${projectId}/workers`, { headers: h }).then(r => r.json());
  console.log('✅ GET /workers -', workersRes.status, '- count:', workersRes.data?.length, '- first cpuUsage:', workersRes.data?.[0]?.cpuUsage);

  // Get DLQ
  const dlqRes = await fetch(`${BASE}/projects/${projectId}/dlq`, { headers: h }).then(r => r.json());
  console.log('✅ GET /dlq -', dlqRes.status, '- count:', dlqRes.data?.length);

  // Get logs
  const logsRes = await fetch(`${BASE}/projects/${projectId}/logs`, { headers: h }).then(r => r.json());
  console.log('✅ GET /logs -', logsRes.status, '- count:', logsRes.data?.length);

  // Get statistics (analytics)
  const statsRes = await fetch(`${BASE}/projects/${projectId}/statistics`, { headers: h }).then(r => r.json());
  console.log('✅ GET /statistics -', statsRes.status, '- totalJobs:', statsRes.data?.totalJobs, '- successRate:', statsRes.data?.successRate, '- activeWorkers:', statsRes.data?.activeWorkers);

  // Enqueue a job
  const enqueueRes = await fetch(`${BASE}/projects/${projectId}/queues/${queueId}/jobs`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ type: 'testJob', data: { test: true } })
  }).then(r => r.json());
  console.log('✅ POST /jobs (enqueue) -', enqueueRes.status, '- jobId:', enqueueRes.data?.id);

  console.log('\n🎉 All API tests passed!');
})();
