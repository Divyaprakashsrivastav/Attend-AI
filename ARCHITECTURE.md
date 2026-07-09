# AttendAI Architecture

Last updated: 2026-07-04

## Audit scorecard

- Project Health Score: 54/100
- Architecture Score: 58/100
- Backend Score: 64/100
- Frontend Score: 52/100
- Database Score: 43/100
- Authentication Score: 40/100
- Performance Score: 57/100
- Security Score: 38/100
- Scalability Score: 55/100
- UI Consistency Score: 50/100

## Current live architecture

### Frontend

- Framework: Next.js 15 + React 19
- State/data: TanStack Query + Zustand
- Routing: App Router with separate teacher and student route groups
- UI: custom design system built on Radix primitives and Tailwind

### Backend

- Framework: FastAPI
- Data layer: SQLAlchemy ORM + Alembic migrations
- Auth: JWT access/refresh tokens with bcrypt password hashing
- Realtime: in-process websocket hubs for attendance and notifications

### Database ownership

The live backend is owned by:

- `backend/app/infrastructure/database/models/*`
- `backend/alembic/versions/*`

The repo also contains a parallel Prisma schema and scripts:

- `prisma/schema.prisma`
- Prisma scripts in `package.json`

That Prisma layer currently acts as an overlapping architecture rather than the live source of truth.

## What is working well

- The backend generally follows a service/repository structure.
- The dashboard shells and design system are reusable and visually coherent.
- React Query is used consistently across newer feature work.
- Realtime feature extensions follow a recognizable pattern once introduced.

## Primary architectural risks

### 1. Split source of truth

The largest structural issue is the coexistence of live SQLAlchemy models and a broader Prisma schema. This causes:

- model duplication
- migration ambiguity
- documentation drift
- feature planning confusion

### 2. Legacy and live flows coexist

Newer features such as live attendance, enrollment, and notifications are API-backed, but older mock-style hooks and constants still exist. This raises the cost of future changes and makes it harder to know which path is authoritative.

### 3. Auth/session boundary is fragile

The frontend uses a client-managed access-token cookie plus localStorage persistence. Middleware decodes the JWT payload without signature verification and uses cookie presence as a routing signal. This is workable for prototypes but weak for production-grade session handling.

### 4. Domain model is incomplete relative to product intent

The product docs and Prisma schema describe richer academic structure such as departments and classrooms, but the live SQLAlchemy model does not fully implement that same domain as first-class related entities.

## Active duplication examples

- Enrollment APIs:
  - legacy style: `PUT /classes/{classId}/students`
  - newer style: `POST /classes/{classId}/students` and `DELETE /classes/{classId}/students/{studentId}`

- Route constants:
  - `src/constants/routes.ts`
  - `src/constants/dashboard.ts`
  - `src/constants/student-dashboard.ts`
  - `src/constants/teacher-dashboard.ts`

- Attendance implementations:
  - live: `src/components/attendance-session-engine/*`, `src/hooks/use-live-attendance-session.ts`
  - legacy/mock: `src/components/attendance-session/*`, `src/hooks/use-attendance-session.ts`, `src/constants/attendance-session.ts`

## Recommended target architecture

### Backend

- Keep SQLAlchemy + Alembic as the single live schema owner unless there is a deliberate migration back to Prisma.
- Centralize authorization rules per domain so enrollment, session visibility, and joins share one policy.
- Move long-lived or cross-instance realtime delivery toward a shared broker/pub/sub layer.

### Frontend

- Keep the current shared shell and design-system direction.
- Standardize one API client/hook surface per feature.
- Remove placeholder routes from mounted user paths.
- Retire legacy mock hooks from the shipped product path.

### Auth

- Treat invalid or expired cookies as logged-out immediately.
- Align cookie lifetime with actual token expiry.
- Prefer server-trusted session state over client-decoded role checks wherever possible.

## Stability conclusion

AttendAI has a solid directional foundation, but it is not yet in a stable enough state to safely accelerate feature delivery. The fastest path to a healthier architecture is not adding new modules; it is reducing architectural overlap, eliminating session/build breakage, and converging each feature area onto one authoritative implementation.
