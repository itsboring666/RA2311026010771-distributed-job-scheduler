FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies needed for node-gyp and Prisma
RUN apk add --no-cache python3 make g++ openssl

# Copy root package.json and turbo.json
COPY package*.json ./
COPY turbo.json ./

# Copy packages and apps
COPY packages/shared-types ./packages/shared-types
COPY apps/backend ./apps/backend

# Install dependencies (workspaces)
RUN npm install

# Generate Prisma client and build
RUN cd apps/backend && npm run db:generate
RUN npm run build --filter=@job-scheduler/backend

FROM node:20-alpine AS runner

WORKDIR /app
RUN apk add --no-cache openssl

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types ./packages/shared-types

COPY --from=builder /app/apps/backend/package*.json ./apps/backend/
COPY --from=builder /app/apps/backend/node_modules ./apps/backend/node_modules
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist
COPY --from=builder /app/apps/backend/prisma ./apps/backend/prisma

WORKDIR /app/apps/backend

CMD ["npm", "start"]
