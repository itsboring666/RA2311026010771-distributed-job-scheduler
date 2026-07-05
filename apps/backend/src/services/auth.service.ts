import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

export class AuthService {
  async register(email: string, password: string, role?: 'ADMIN' | 'MEMBER') {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new Error('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: role || 'MEMBER',
      },
    });

    const { accessToken, refreshToken } = generateTokens(user.id, user.role);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return {
      user: { id: user.id, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    };
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    const { accessToken, refreshToken } = generateTokens(user.id, user.role);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return {
      user: { id: user.id, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(token: string) {
    try {
      const payload = verifyRefreshToken(token);

      const savedToken = await prisma.refreshToken.findUnique({
        where: { token },
      });

      if (!savedToken || savedToken.expiresAt < new Date()) {
        throw new Error('Invalid or expired refresh token');
      }

      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (!user) {
        throw new Error('User not found');
      }

      // Invalidate old refresh token (optional, for token rotation)
      await prisma.refreshToken.delete({ where: { id: savedToken.id } });

      const { accessToken, refreshToken } = generateTokens(user.id, user.role);

      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      return { accessToken, refreshToken };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  async logout(token: string) {
    try {
      await prisma.refreshToken.delete({
        where: { token },
      });
      return true;
    } catch (error) {
      // If token doesn't exist, we don't care during logout
      return true;
    }
  }
}
