# Job Scheduler Monorepo

## Author
**Name:** Kathir chelvan I
**Registration No:** RA2311026010771

## Overview
This project is a powerful, robust, and scalable job scheduling platform built with a modern stack. It allows users to define, schedule, monitor, and execute jobs across multiple queues within different projects and organizations. 

## Features
- **Monorepo Architecture:** Powered by Turborepo for lightning-fast builds and modular package management.
- **Frontend:** Built with React, Vite, TailwindCSS, and Shadcn UI to deliver a beautiful, modern user experience.
- **Backend:** Express.js API utilizing Prisma ORM.
- **Job Queueing:** Uses BullMQ and Redis for high-performance, reliable message queueing and scheduled jobs.
- **Database:** PostgreSQL for persistent data storage.
- **Dockerized:** `docker-compose` included for easy local development of Redis and Postgres.
- **Real-time Updates:** Integrated with Socket.io to stream job statuses live to the dashboard.
- **Authentication & Authorization:** Secure JWT-based authentication with role-based access control (RBAC).

## Getting Started

### Prerequisites
- Node.js (v18+)
- Docker Desktop (for Postgres and Redis)

### Installation
1. Install dependencies across all packages:
   ```bash
   npm install
   ```
2. Start the databases using Docker:
   ```bash
   docker-compose up -d
   ```
3. Generate the Prisma Client and push the schema:
   ```bash
   cd apps/backend
   npx prisma db push
   cd ../..
   ```
4. Start the development server (runs both frontend and backend):
   ```bash
   npm run dev
   ```

### Accessing the App
- **Frontend Dashboard:** http://localhost:5173
- **Backend API:** http://localhost:4000/api
- **Swagger Documentation:** http://localhost:4000/api-docs

## Scripts
- `npm run dev`: Starts the Turborepo development pipeline.
- `npm run build`: Builds the entire monorepo for production.
- `npm run lint`: Lints codebase.
- `npm run typecheck`: Validates TypeScript across all packages.
