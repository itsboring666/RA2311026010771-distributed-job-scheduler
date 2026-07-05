import { PrismaClient } from '@prisma/client'
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended'

const mockPrisma = mockDeep<PrismaClient>()

mockPrisma.$transaction.mockImplementation(async (callback: any) => {
  if (Array.isArray(callback)) {
    return Promise.all(callback);
  }
  return callback(mockPrisma);
});

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => mockPrisma),
}))

beforeEach(() => {
  mockReset(mockPrisma)
  mockPrisma.$transaction.mockImplementation(async (callback: any) => {
    if (Array.isArray(callback)) {
      return Promise.all(callback);
    }
    return callback(mockPrisma);
  });
})

export default mockPrisma
