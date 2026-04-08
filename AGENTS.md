# SmartSense Agent Guide

This repository is a full-stack school project called `SmartSense`.
It demonstrates an IoT monitoring platform for buildings and warehouses using:

- NestJS for the backend
- Next.js App Router for the frontend
- Apache Cassandra for the target data model
- Docker Compose for local orchestration
- `shadcn/ui` for the dashboard shell and UI primitives

This file is meant to let another agent recreate, extend, or repair the current setup without guessing.

## Current Stack

- Backend runtime: Node `24`
- Frontend runtime: Node `24`
- Cassandra image: `cassandra:5.0`
- Frontend framework: Next.js `16`
- Backend framework: NestJS `11`

When working in `frontend/`, also follow [frontend/AGENTS.md](/Users/michael/dev/delta-cassandra-project/frontend/AGENTS.md).

## Current Project State

The project is partially implemented and intentionally demo-friendly.

What is already in place:

- a SmartSense dashboard and sensor detail UI
- a NestJS API that exposes the assignment endpoints
- seeded in-memory demo data in the backend
- a Cassandra schema in `init/schema.cql`
- automatic Cassandra schema initialization in Docker Compose
- separate `dev` and `prod` Compose profiles
- `shadcn/ui` initialized in the frontend
- the `sidebar-07` shadcn block adapted into the dashboard shell

Important caveat:

- the backend does **not** currently persist to Cassandra
- the backend currently serves seeded demo data from memory
- the Cassandra schema and Docker initialization are present, but the Nest service has not yet been wired to `cassandra-driver`

If another agent continues this project, do not assume Cassandra persistence already exists just because schema/init files exist.

## Repo Layout

- `backend/` contains the NestJS API
- `backend/src/main.ts` sets the global `/api` prefix and validation pipe
- `backend/src/smartsense/` contains the SmartSense controller, service, DTOs, types, and demo seed data
- `frontend/app/` contains App Router pages
- `frontend/app/dashboard/page.tsx` is the main dashboard route
- `frontend/app/sensors/[sensorId]/page.tsx` is the sensor detail route
- `frontend/components/` contains the shadcn-based dashboard shell and SmartSense UI
- `frontend/lib/smartsense-api.ts` contains frontend API fetching helpers
- `init/schema.cql` contains the Cassandra keyspace, tables, and seed metadata
- `docker-compose.yml` defines the local multi-service setup with `dev` and `prod` profiles

## Product Goal

SmartSense is meant to support:

- high-frequency sensor ingestion
- time-series history
- TTL-backed retention
- threshold-based alerts
- anomaly summaries
- room/building analytics
- a dashboard for operators

Supported sensor types:

- temperature
- humidity
- pressure
- co2
- motion

## Assignment Requirements

Required queries:

- `Q1`: get all measurements for sensor `X` for the last `N` hours
- `Q2`: get average values of all sensors in room `Y` for a specific day
- `Q3`: get the latest value of each sensor in building `Z`
- `Q4`: find all threshold breaches for sensor `X` in a time range
- `Q5`: list all registered sensors and their metadata
- `Q6`: get alert history for a specific building for the last week

Required Cassandra concepts:

- bucket pattern
- TTL
- `CLUSTERING ORDER BY`
- denormalization
- batch statements
- consistency levels: `QUORUM` for alerts and `ONE` for measurements

## Cassandra Data Model

The current schema is defined in [init/schema.cql](/Users/michael/dev/delta-cassandra-project/init/schema.cql).

Tables already modeled:

- `buildings`
- `rooms_by_building`
- `sensors_by_location`
- `measurements_by_sensor`
- `daily_aggregates_by_room`
- `current_sensor_state`
- `alerts_by_sensor`
- `alerts_by_building`
- `sensor_thresholds_by_sensor`

Key modeling decisions:

- `measurements_by_sensor` uses a day-style bucket and descending `recorded_at`
- telemetry TTL target is `30 days`
- alert TTL target is `90 days`
- `alerts_by_building` exists as an extra denormalized read model for `Q6`
- schema initialization also inserts a small amount of metadata seed data

If you wire the backend to Cassandra, preserve the schema/query intent rather than reshaping it into relational patterns.

## Backend Contract

The backend is expected to serve these routes under `/api`:

- `GET /api`
- `GET /api/dashboard`
- `GET /api/sensors`
- `GET /api/buildings/:id/sensors`
- `POST /api/sensors`
- `POST /api/measurements`
- `POST /api/measurements/batch`
- `GET /api/sensors/:id/measurements?from=&to=&limit=`
- `GET /api/sensors/:id/current`
- `GET /api/rooms/:id/daily?date=&type=`
- `GET /api/sensors/:id/alerts?from=&to=`
- `GET /api/buildings/:id/alerts?days=7`
- `GET /api/analytics/heatmap?building=&day=&type=`
- `GET /api/analytics/anomalies?building=&hours=24`

Current implementation notes:

- the route handlers live in [backend/src/smartsense/smartsense.controller.ts](/Users/michael/dev/delta-cassandra-project/backend/src/smartsense/smartsense.controller.ts)
- the current business logic lives in [backend/src/smartsense/smartsense.service.ts](/Users/michael/dev/delta-cassandra-project/backend/src/smartsense/smartsense.service.ts)
- DTO validation is enabled globally
- demo measurements, alerts, buildings, rooms, and sensors are seeded from [backend/src/smartsense/smartsense.demo-data.ts](/Users/michael/dev/delta-cassandra-project/backend/src/smartsense/smartsense.demo-data.ts)

If you replace the demo service with real Cassandra access:

- keep the existing route contract stable
- keep the frontend response shapes stable where possible
- move persistence logic behind query-oriented service/repository methods
- update schema, seed/init logic, and the service together

## Frontend Contract

The frontend currently provides:

- a dashboard view at `/dashboard`
- a sensor detail view at `/sensors/[sensorId]`
- KPI cards
- room heatmap cards
- anomaly summaries
- recent alerts
- sensor inventory
- sensor time-series charts

Frontend implementation notes:

- the root redirect is in [frontend/app/page.tsx](/Users/michael/dev/delta-cassandra-project/frontend/app/page.tsx)
- the dashboard page is in [frontend/app/dashboard/page.tsx](/Users/michael/dev/delta-cassandra-project/frontend/app/dashboard/page.tsx)
- the sensor detail page is in [frontend/app/sensors/[sensorId]/page.tsx](/Users/michael/dev/delta-cassandra-project/frontend/app/sensors/[sensorId]/page.tsx)
- the dashboard shell is in [frontend/components/dashboard-shell.tsx](/Users/michael/dev/delta-cassandra-project/frontend/components/dashboard-shell.tsx)
- the main dashboard UI is in [frontend/components/smartsense-dashboard.tsx](/Users/michael/dev/delta-cassandra-project/frontend/components/smartsense-dashboard.tsx)
- the sensor detail UI is in [frontend/components/sensor-detail-view.tsx](/Users/michael/dev/delta-cassandra-project/frontend/components/sensor-detail-view.tsx)

## shadcn Rules

The frontend has already been initialized with `shadcn`.

Current shadcn facts:

- `components.json` exists in `frontend/`
- `sidebar-07` was added and adapted
- additional shadcn components such as `card`, `badge`, `table`, `chart`, `tooltip`, and `sidebar` are already present

When adding or changing dashboard UI:

- stay inside the `shadcn/ui` visual language
- prefer using official shadcn components or blocks over custom primitives
- if a screen matches an official block, add it with the shadcn CLI instead of rebuilding it from scratch
- preserve the existing dashboard shell and sidebar patterns unless there is a strong reason to replace them

## Docker And Profiles

The project now has two Compose profiles in [docker-compose.yml](/Users/michael/dev/delta-cassandra-project/docker-compose.yml):

- `dev`
- `prod`

### Dev Profile

The `dev` profile is intended for live development with refresh/watch behavior.

Services:

- `cassandra`
- `cassandra-init`
- `backend-dev`
- `frontend-dev`

Behavior:

- backend source is bind-mounted into the container
- frontend source is bind-mounted into the container
- backend runs `npm run start:dev`
- frontend runs `npm run dev -- --hostname 0.0.0.0 --port 4000`
- polling env vars are enabled for Docker-friendly file watching
- app is exposed at `http://localhost:4000`

Use:

```bash
docker compose --profile dev up --build
```

### Prod Profile

The `prod` profile is intended for production-style image builds.

Services:

- `cassandra`
- `cassandra-init`
- `backend-prod`
- `frontend-prod`

Behavior:

- backend is built from the production Dockerfile flow
- frontend is built as a standalone Next app
- app is exposed at `http://localhost:4000`

Use:

```bash
docker compose --profile prod up --build
```

## Runtime Networking

Frontend routing is designed so the user only needs one public port.

Current behavior:

- the frontend is exposed on port `4000`
- requests to `/api` are rewritten by Next to the backend service
- the rewrite target is controlled by `BACKEND_INTERNAL_URL`
- the server-side fetch base URL is controlled by `SMARTSENSE_API_BASE_URL`

Do not hardcode service names in multiple places if you can avoid it. Keep Compose, Next rewrites, and server fetches aligned.

## Rebuild Checklist For Another Agent

If another agent needs to recreate the current setup from scratch, the safest order is:

1. Keep the Nest backend serving the same `/api` contract.
2. Keep the frontend routes `/dashboard` and `/sensors/[sensorId]`.
3. Preserve the current frontend fetch contract in `frontend/lib/smartsense-api.ts`.
4. Keep shadcn initialized and use the existing sidebar shell pattern.
5. Preserve the `dev` and `prod` Docker Compose profiles.
6. Keep Cassandra schema initialization in `init/schema.cql`.
7. If persistence is added, replace in-memory demo data behind the same API responses instead of rewriting the frontend first.

## Verification Expectations

When making meaningful changes, prefer verifying with:

- `npm run lint` in `backend/`
- `npm run build` in `backend/`
- `npm test -- --runInBand` in `backend/`
- `npm run lint` in `frontend/`
- `npm run build` in `frontend/`
- `docker compose --profile dev config`
- `docker compose --profile prod config`

If Docker daemon access is unavailable, at minimum validate the Compose config and report that container startup could not be run.

## Definition Of Done

For the current repository, a good “done” state means:

- dashboard and sensor detail UI still work
- assignment endpoints remain available under `/api`
- Compose `dev` and `prod` profiles remain valid
- Cassandra schema initialization still works
- a future agent can tell the difference between demo in-memory data and real Cassandra persistence
- the project remains reproducible without relying on unstated local knowledge
