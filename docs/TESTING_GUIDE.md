# Testing Guide

This guide outlines the testing strategies to ensure the platform remains stable.

## Backend Testing

### 1. Unit Testing
We recommend using **Jest** for unit testing the backend logic.
- **Focus**: Test utility functions, validation schemas, and isolated services (e.g., ensuring `cron-parser` outputs the correct Next Run dates).
- **Mocking**: Mock Prisma and Redis to prevent unit tests from hitting real databases.

### 2. Integration Testing
Integration tests ensure that the API routes correctly interact with the database.
- **Tooling**: Use `Supertest` alongside Jest.
- **Environment**: Stand up a separate test database (e.g., `postgres-test`) and flush it before each test suite.
- **Focus**: Test CRUD operations on Organizations and Projects, and ensure foreign key constraints behave correctly.

## Frontend Testing

### 1. Component Testing
We recommend using **Vitest** + **React Testing Library**.
- **Focus**: Render complex Shadcn UI components in isolation (e.g., rendering the Dashboard AreaChart with mocked data to ensure it doesn't crash).
- **Hooks**: Test custom hooks, specifically the `useSocket` hook, by mocking the `socket.io-client`.

### 2. End-to-End (E2E) Testing
For testing complete user flows, **Playwright** or **Cypress** are highly recommended.
- **Focus**: Test the login flow, creating a new queue via the UI, and verifying that the dashboard updates dynamically.

## Manual QA Checklist

When introducing significant changes, run through this manual checklist:

1. **Authentication**: Can a new user register and log in?
2. **Hierarchy Creation**: Can a user create an Organization, followed by a Project, followed by a Queue?
3. **Job Lifecycle**: 
   - Enqueue a new Job.
   - Verify the database records the Job.
   - Wait for the BullMQ worker to pick it up.
   - Ensure a WebSocket event fires.
   - Watch the UI Dashboard flash a notification and update the graph.
4. **Resiliency**: Kill the backend server while the frontend is open. Ensure the frontend attempts to reconnect and does not crash. Restart the backend and verify the frontend reconnects automatically.
