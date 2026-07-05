# Technical Tradeoffs

During the development of this platform, several architectural and technical tradeoffs were made. This document outlines those decisions and the rationale behind them.

## 1. Monolithic Backend vs Microservices
**Decision**: The Express API, BullMQ Queue Manager, and WebSocket Server are all housed in a single Node.js process (`apps/backend`).
- **Pros**: Drastically reduces deployment complexity, eliminates network latency between the API and the worker manager, and simplifies the local developer experience.
- **Cons**: Compute-intensive jobs processed by the workers will block the Node.js event loop, potentially degrading the REST API's response times and causing dropped WebSocket connections.
- **Future Path**: As scale dictates, the BullMQ `Worker` instantiations should be separated into an independent Docker container, isolated from the Express server. They will communicate through Redis.

## 2. BullMQ vs RabbitMQ/Kafka
**Decision**: BullMQ (running on Redis) was chosen for job scheduling.
- **Pros**: Native TypeScript support, incredibly simple integration within Node.js, built-in support for delayed/cron jobs, and requires only a Redis instance which is lightweight compared to Kafka.
- **Cons**: Not designed for massive throughput event-streaming (like Kafka). Redis is fundamentally in-memory, so if the instance crashes without persistent snapshots, queued jobs could be lost.

## 3. Database Sync vs Pure Redis State
**Decision**: We write job states (`PENDING`, `ACTIVE`, `COMPLETED`, `FAILED`) to PostgreSQL via Prisma upon BullMQ hook triggers, rather than querying Redis for the dashboard.
- **Pros**: Allows for complex relational queries (e.g., "Show me all failed jobs for Project X over the last 30 days"). Redis only retains a small window of transient job data.
- **Cons**: Adds latency to the job execution cycle. The worker has to await a Postgres `UPDATE` and `INSERT` before finishing. Under heavy load, Postgres connections could become a bottleneck.

## 4. WebSockets vs SSE (Server-Sent Events) vs Polling
**Decision**: Socket.io was selected for real-time dashboard updates.
- **Pros**: True bidirectional communication, excellent browser support, built-in reconnect logic, and very low latency.
- **Cons**: Harder to scale horizontally compared to HTTP polling. If deploying multiple backend Node instances, a Redis Adapter must be configured for Socket.io to share state across instances.

## 5. React SPA vs Next.js SSR
**Decision**: A standard Vite + React SPA was chosen over a framework like Next.js.
- **Pros**: A dashboard is highly interactive and usually sits behind a login wall, making SEO entirely irrelevant. An SPA simplifies hosting to just static files without needing a Node server for SSR.
- **Cons**: Initial payload size can be slightly larger, resulting in a slightly slower Time to Interactive (TTI) on first load.
