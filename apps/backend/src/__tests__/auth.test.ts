import request from 'supertest';
import { app } from '../index';
import prismaMock from '../__mocks__/prisma';
import bcrypt from 'bcrypt';

describe('Auth API', () => {
  it('should register a new user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: '123',
      email: 'test@example.com',
      password: 'hashedpassword',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });
    
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('should login an existing user', async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: '123',
      email: 'test@example.com',
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123',
      } as any);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });
});
