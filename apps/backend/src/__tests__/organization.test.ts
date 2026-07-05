import request from 'supertest';
import { app } from '../index';
import prismaMock from '../__mocks__/prisma';
import jwt from 'jsonwebtoken';

import { generateTokens } from '../utils/jwt';

describe('Organization API', () => {
  const { accessToken: token } = generateTokens('user123', 'MEMBER');

  it('should reject unauthenticated requests', async () => {
    const res = await request(app).get('/api/organizations');
    expect(res.status).toBe(401);
  });

  it('should list organizations for a user', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'user123', email: 'test@test.com' } as any);
    prismaMock.organization.findMany.mockResolvedValue([
      { id: 'org1', name: 'Test Org', members: [{ role: 'OWNER' }], createdAt: new Date(), updatedAt: new Date(), deletedAt: null } as any
    ]);
    prismaMock.organization.count.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/organizations')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('Test Org');
  });

  it('should create an organization', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'user123', email: 'test@test.com' } as any);
    prismaMock.organization.create.mockResolvedValue({
      id: 'org2', name: 'New Org', createdAt: new Date(), updatedAt: new Date(), deletedAt: null
    });
    prismaMock.organizationMember.create.mockResolvedValue({
      id: 'om2', organizationId: 'org2', userId: 'user123', role: 'OWNER', createdAt: new Date(), updatedAt: new Date()
    } as any);

    const res = await request(app)
      .post('/api/organizations')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Org' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('New Org');
  });
});
