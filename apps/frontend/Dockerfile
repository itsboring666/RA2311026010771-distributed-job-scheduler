FROM node:20-alpine AS builder

WORKDIR /app

# Copy root configurations
COPY package*.json ./
COPY turbo.json ./

# Copy packages and frontend app
COPY packages/shared-types ./packages/shared-types
COPY apps/frontend ./apps/frontend

# Install dependencies
RUN npm install

# Build frontend
RUN npm run build --filter=@job-scheduler/frontend

# Production stage using Nginx
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html

# Expose port 80
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
