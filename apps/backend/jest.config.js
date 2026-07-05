/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  clearMocks: true,
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/index.ts",
    "!src/config/swagger.ts"
  ],
  coverageDirectory: "coverage",
  setupFilesAfterEnv: ['<rootDir>/src/__mocks__/setup.ts'],
};
