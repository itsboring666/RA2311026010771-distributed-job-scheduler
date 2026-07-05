# API Documentation

The RESTful API is built with Express.js and features auto-generated Swagger documentation using `swagger-jsdoc` and `swagger-ui-express`.

## Swagger UI

When running the backend server locally, you can view the fully interactive Swagger UI by visiting:
**http://localhost:4000/api-docs**

The Swagger UI allows you to test endpoints directly from the browser, authenticating via JWT Bearer tokens, and exploring the request/response schemas.

## RESTful Resource Hierarchy

The API follows a strict RESTful hierarchy mirroring the multi-tenant architecture:

### Organizations
- `POST /api/organizations` - Create a new organization
- `GET /api/organizations` - List all organizations

### Projects
- `POST /api/organizations/:orgId/projects` - Create a project within an org
- `GET /api/organizations/:orgId/projects` - List projects for an org

### Queues
- `POST /api/organizations/:orgId/projects/:projectId/queues` - Create a new BullMQ queue
- `GET /api/organizations/:orgId/projects/:projectId/queues` - List active queues

### Jobs
- `POST /api/projects/:projectId/queues/:queueId/jobs` - Enqueue a new job to a queue
- `GET /api/projects/:projectId/queues/:queueId/jobs` - List jobs and their history

---

## WebSocket Events

The platform implements Socket.io for real-time bidirectional updates. The frontend listens to the following events broadcasted from the server to keep the dashboard UI in sync:

### `job:active`
- **Trigger**: Emitted when a worker picks up a job from Redis and begins execution.
- **Payload**: `{ jobId: string, queueId: string }`

### `job:completed`
- **Trigger**: Emitted when a job finishes successfully.
- **Payload**: `{ jobId: string, queueId: string }`

### `job:failed`
- **Trigger**: Emitted when a job throws an error during execution or exceeds max retries.
- **Payload**: `{ jobId: string, queueId: string, error: string }`
