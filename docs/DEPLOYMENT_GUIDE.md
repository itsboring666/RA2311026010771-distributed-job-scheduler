# Deployment Guide

This guide outlines how to deploy the monorepo into a production environment.

## Prerequisites

To run this platform in production, you will need the following infrastructure:
1. **Node.js Hosting** (e.g., AWS ECS, Render, Heroku) for the Backend.
2. **Static Web Hosting** (e.g., Vercel, Netlify, AWS S3+CloudFront) for the Frontend.
3. **Managed PostgreSQL** (e.g., AWS RDS, Supabase, Neon).
4. **Managed Redis** (e.g., AWS ElastiCache, Upstash).

---

## 1. Environment Variables

Before deploying, ensure the following environment variables are securely set.

**Backend (`apps/backend/.env`)**
```env
PORT=4000
DATABASE_URL="postgresql://user:password@host:port/db?schema=public"
REDIS_URL="redis://username:password@host:port"
JWT_SECRET="your-super-secret-production-key"
```

**Frontend (`apps/frontend/.env`)**
```env
VITE_BACKEND_URL="https://api.yourdomain.com"
```

---

## 2. Deploying the Database

1. Provision your Postgres instance.
2. Run Prisma migrations against your production DB from your CI/CD pipeline or a secure jump host:
   ```bash
   cd apps/backend
   npx prisma migrate deploy
   ```

---

## 3. Deploying the Backend

The backend can be containerized using Docker.

**Sample Dockerfile:**
```dockerfile
FROM node:18-alpine
WORKDIR /app

# Copy root package details
COPY package*.json ./
COPY apps/backend/package*.json ./apps/backend/

# Install dependencies
RUN npm ci --workspace=apps/backend

# Copy source code
COPY apps/backend ./apps/backend

# Generate Prisma Client
RUN cd apps/backend && npx prisma generate

# Build TypeScript
RUN cd apps/backend && npm run build

EXPOSE 4000
CMD ["npm", "start", "--workspace=apps/backend"]
```
*Note: Make sure your container platform opens the port specified and supports WebSocket upgrades (HTTP/1.1 101 Switching Protocols).*

---

## 4. Deploying the Frontend

Vite projects output highly optimized static files.

1. Build the production bundle:
   ```bash
   cd apps/frontend
   npm run build
   ```
2. The `dist/` folder will be generated.
3. Upload the contents of `dist/` to Vercel, Netlify, or an S3 bucket.
4. **Important**: Configure your static host to rewrite all 404 requests to `/index.html` to support React Router's client-side routing.
