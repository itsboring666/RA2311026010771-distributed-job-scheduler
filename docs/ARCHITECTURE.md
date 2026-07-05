# System Architecture

This document describes the high-level architecture of the Job Scheduler Platform.

## High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Frontend ["React SPA (Vite, Shadcn)"]
        UI[User Interface]
        SP[SocketProvider]
        RESTClient[REST Client]
    end

    subgraph Backend ["Node.js Server (Express)"]
        API[Express REST API]
        WSS[Socket.io Server]
        QM[Queue Manager]
    end

    subgraph Data Layer ["Storage & Messaging"]
        DB[(PostgreSQL)]
        Redis[(Redis)]
    end

    subgraph Workers ["BullMQ Workers"]
        W1[Worker 1]
        W2[Worker 2]
    end

    %% Frontend to Backend
    UI -->|HTTP Requests| API
    SP <-->|WebSockets| WSS

    %% Backend to Data Layer
    API -->|Prisma Client| DB
    QM -->|Queue Config/Events| Redis
    WSS -.->|Broadcasts| UI

    %% Workers & Data
    QM --> W1
    QM --> W2
    W1 <-->|Process Jobs| Redis
    W2 <-->|Process Jobs| Redis
    W1 -->|Logs / Status Updates| DB
    W2 -->|Logs / Status Updates| DB
    
    %% Event loop
    W1 -.->|Emits hooks| QM
    W2 -.->|Emits hooks| QM
    QM -.->|Emits events| WSS
```

## Component Breakdown

### 1. Frontend (React SPA)
The frontend is a single-page application built with Vite and React 19.
- **Routing**: `react-router-dom` handles client-side routing.
- **UI Components**: Shadcn UI forms the backbone of the visual components, styled via TailwindCSS.
- **Real-Time State**: A custom `SocketProvider` context maintains an open WebSocket connection to the backend, catching events to instantly mutate local state without re-fetching from REST APIs.

### 2. Backend (Node.js & Express)
The backend serves dual purposes: providing REST endpoints for CRUD operations and managing the WebSockets/Queue lifecycle.
- **Express API**: Handles routing, schema validation, and interactions with Postgres via Prisma.
- **Queue Manager**: A singleton service responsible for dynamically creating, pausing, and destroying BullMQ instances. It holds the active `Worker` objects and listens to their local hooks (e.g., `.on('completed')`).
- **Socket.io**: Bound to the same HTTP server as Express. It receives trigger instructions from the Queue Manager to broadcast events to connected dashboards.

### 3. Data Layer
- **PostgreSQL**: The source of truth for Organizations, Projects, Queues, Jobs, and Job Executions. Used for querying historical data and dashboard analytics.
- **Redis**: Acts as the high-speed messaging broker and state-store for BullMQ. Jobs reside here while pending or active.

### 4. Background Workers
Currently, the workers run within the same Node.js process (instantiated by `QueueManager`). As the system scales, these workers can easily be extracted into standalone microservices that connect to the same Redis instance, processing jobs independently of the API server.
