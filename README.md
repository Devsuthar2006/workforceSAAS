# FurnitureOS

Multi-tenant SaaS for furniture and interior contractors.

## Repository Structure

```text
.
├── backend/       # Java 21 + Spring Boot (Web, JDBC, Flyway, Actuator, PostgreSQL)
├── web/           # React + TypeScript + Vite frontend
├── compose.yaml   # PostgreSQL 16 service with named volume & health check
├── .env.example   # Example local environment variables
├── .gitignore
└── README.md
```

## Prerequisites

- **Java 21** (Maven Wrapper `backend/mvnw` is included)
- **Node.js 20+** and **npm**
- **Docker** with Docker Compose (`docker compose`)

## Environment Setup

Copy `.env.example` to `.env` before starting the stack:

```bash
cp .env.example .env
```

### How Compose and the Backend Share Database Settings

- `compose.yaml` automatically reads `.env` to configure the `postgres` container (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_PORT`, bound to `127.0.0.1`).
- `backend/src/main/resources/application.yaml` constructs the JDBC URL and credentials from those exact same `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` environment variables (with optional `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` overrides).
- Loading `.env` in your shell before running Spring Boot ensures the backend connects with the exact database settings used by Docker Compose.

## Local Development

### 1. Start PostgreSQL

```bash
docker compose up -d
```

Confirm the container is healthy:

```bash
docker compose ps
```

### 2. Run the Backend (Spring Boot)

In a terminal at the repository root:

```bash
set -a && source .env && set +a
cd backend && ./mvnw spring-boot:run
```

- Backend URL: `http://localhost:8080`
- Flyway migration directory: `backend/src/main/resources/db/migration` (business schema migrations will be added in future milestones)

### 3. Run the Frontend (React + Vite)

In a separate terminal:

```bash
cd web
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Vite proxies `/actuator/health` and `/api` requests to `http://localhost:8080` (configurable via `VITE_BACKEND_URL`).

## Check Health

Verify the backend health directly and through the Vite dev proxy:

```bash
curl -s http://localhost:8080/actuator/health
curl -s http://localhost:5173/actuator/health
```

Both commands should return JSON with `"status":"UP"` and `"db":{"status":"UP",...,"database":"PostgreSQL"}`. You can also open `http://localhost:5173` in a browser to see the **FurnitureOS** development status page.

## Tests and Production Build

Run backend tests (requires PostgreSQL to be running and `.env` loaded):

```bash
set -a && source .env && set +a
cd backend && ./mvnw test
```

Run frontend linting and production build:

```bash
cd web
npm run lint
npm run build
```

## Stop Services (Preserving Database Data)

1. Stop the Vite dev server and Spring Boot process with `Ctrl+C` in their terminals.
2. Stop the PostgreSQL container while keeping the `furnitureos_postgres_data` named volume intact:

```bash
docker compose stop
```

(`docker compose down` also preserves named volumes; avoid `docker compose down -v`, which deletes volumes and database data.)
