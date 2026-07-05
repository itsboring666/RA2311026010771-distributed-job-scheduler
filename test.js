(async () => {
  const loginRes = await fetch('http://localhost:4000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@test.com', password: 'password123' })
  }).then(r => r.json());
  
  if (loginRes.status === 'error') {
     console.log('Login failed:', loginRes);
     return;
  }
  
  const token = loginRes.data.accessToken;
  const headers = { 'Authorization': `Bearer ${token}` };
  
  const orgsRes = await fetch('http://localhost:4000/api/organizations', { headers }).then(r => r.json());
  console.log('Orgs:', JSON.stringify(orgsRes, null, 2));
  const orgId = orgsRes.data[0].id;
  
  const projectsRes = await fetch(`http://localhost:4000/api/organizations/${orgId}/projects`, { headers }).then(r => r.json());
  console.log('Projects:', JSON.stringify(projectsRes, null, 2));
  const projectId = projectsRes.data[0].id;
  
  const queuesRes = await fetch(`http://localhost:4000/api/organizations/${orgId}/projects/${projectId}/queues`, { headers }).then(r => r.json());
  console.log('Queues:', JSON.stringify(queuesRes, null, 2));
  if (queuesRes.data && queuesRes.data.length > 0) {
    const queueId = queuesRes.data[0].id;
    const jobsRes = await fetch(`http://localhost:4000/api/projects/${projectId}/queues/${queueId}/jobs`, { headers }).then(r => r.json());
    console.log('Jobs:', JSON.stringify(jobsRes, null, 2));
  }
})();
