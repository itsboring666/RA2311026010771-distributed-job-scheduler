# Database Design

The application utilizes **PostgreSQL** alongside the **Prisma ORM**. The data model is designed to support a multi-tenant hierarchy while efficiently tracking high-volume job execution logs.

## Entity Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o{ Organization : "owns"
    User {
        String id PK
        String email
        String passwordHash
        DateTime createdAt
        DateTime updatedAt
    }

    Organization ||--o{ Project : "contains"
    Organization {
        String id PK
        String name
        String ownerId FK
        DateTime createdAt
    }

    Project ||--o{ Queue : "has"
    Project {
        String id PK
        String name
        String orgId FK
        DateTime createdAt
    }

    Queue ||--o{ Job : "processes"
    Queue {
        String id PK
        String name
        Int concurrency
        String status
        String projectId FK
        DateTime createdAt
    }

    Job ||--o{ JobExecution : "generates"
    Job {
        String id PK
        String bullmqJobId "Unique mapping to Redis"
        String name
        Json payload
        String status
        String cron
        String timezone
        DateTime nextRunAt
        String queueId FK
    }

    JobExecution {
        String id PK
        String status
        Int retryCount
        Int duration "Milliseconds"
        String error
        Text stackTrace
        DateTime startTime
        DateTime endTime
        String jobId FK
    }
```

## Schema Highlights

### Multi-Tenancy
The database enforces tenant isolation through a strict hierarchy: `Organization -> Project -> Queue -> Job`. Querying for a job implies knowing its exact Queue and Project context, making it easy to implement Row-Level Security or tenant-specific partitioning in the future.

### The Job / JobExecution Split
- The `Job` table acts as the configuration and latest-state tracker. If a job is a recurring Cron job, this table holds the `cron` string and `nextRunAt` timestamps.
- The `JobExecution` table is an append-only log. Every time a Job runs (whether it succeeds, fails, or retries), a new row is inserted here. This guarantees a highly detailed historical trace and is the backbone of the "Executions Over Time" charts in the dashboard.

### BullMQ Synchronization
BullMQ stores its transient state in Redis. The Postgres schema maintains a link via the `bullmqJobId` column in the `Job` table. When BullMQ emits a local worker event, the backend uses this ID (or `_dbJobId` passed via the payload) to locate the exact row in Postgres and sync the status back.
