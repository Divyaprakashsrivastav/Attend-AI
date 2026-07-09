# AttendAI — Technology Stack

> **Version:** 0.1.0  
> **Last Updated:** July 2026

---

## Stack Overview

```
┌─────────────────────────────────────────────────────────┐
│  FRONTEND          Next.js 15 · React 19 · TypeScript   │
├─────────────────────────────────────────────────────────┤
│  BACKEND           FastAPI · Python 3.12 · Pydantic v2  │
├─────────────────────────────────────────────────────────┤
│  DATABASE          Supabase (PostgreSQL 15)             │
├─────────────────────────────────────────────────────────┤
│  DEVICE LAYER      Web Bluetooth API · BLE 4.0+         │
├─────────────────────────────────────────────────────────┤
│  AI / ML           MediaPipe · OpenCV · TensorFlow      │
├─────────────────────────────────────────────────────────┤
│  INFRASTRUCTURE    Vercel · Docker · Railway/Fly.io     │
└─────────────────────────────────────────────────────────┘
```

---

## Frontend

### Next.js 15

**Role:** Full-stack React framework (App Router, SSR, API routes)

**Why we chose it:**

- **App Router** enables Server Components by default — smaller client bundles, faster initial load for dashboard pages with heavy data
- **Built-in optimizations** — image optimization, font loading, code splitting, and static generation without configuration
- **Vercel deployment** — zero-config production deployment with edge network, preview deployments per PR
- **React 19 support** — concurrent features, improved Suspense, and server actions for future form mutations
- **TypeScript-first** — excellent type inference for routes, metadata, and API handlers
- **Industry standard** — largest ecosystem for React SaaS; easy to hire for

**What we use:**

| Feature           | Usage                                         |
| ----------------- | --------------------------------------------- |
| App Router        | All routes (`/`, `/dashboard/*`, `/login`)    |
| Server Components | Layout, metadata, static pages                |
| Client Components | Animations, BLE, forms, interactive dashboard |
| `next/font`       | Geist Sans + Geist Mono                       |
| `next/image`      | Optimized images (future)                     |
| Middleware        | Auth route protection (planned)               |
| Turbopack         | Development bundler (`--turbopack`)           |

---

### React 19

**Role:** UI library

**Why:** Latest stable release with improved concurrent rendering, better Suspense boundaries, and `use` hook for async data. Pairs natively with Next.js 15.

---

### TypeScript 5

**Role:** Static type system

**Why:** Catches errors at compile time; enables IDE autocomplete across the full stack. Configured with `strict: true` and `noUncheckedIndexedAccess: true` for maximum safety.

---

### Tailwind CSS v4

**Role:** Utility-first CSS framework

**Why we chose it:**

- **CSS-first configuration** — design tokens defined in `globals.css` via `@theme inline`, no separate config file
- **OKLCH color space** — perceptually uniform colors; better dark mode palette
- **Zero runtime** — all styles resolved at build time; no CSS-in-JS performance penalty
- **shadcn/ui compatibility** — component library built on Tailwind utilities
- **Rapid iteration** — utility classes keep styles co-located with components

---

### shadcn/ui

**Role:** Accessible component primitives (not a dependency — copied into codebase)

**Why:** Full ownership of component code; no version lock-in. Built on Radix UI primitives for accessibility. New York style variant matches our minimal aesthetic.

**Components in use:** `Button`, `Badge`, `Accordion`, `Skeleton`

---

### Framer Motion

**Role:** Animation library

**Why we chose it:**

- **Declarative API** — `initial`, `animate`, `whileInView`, `whileHover` map directly to design intent
- **Layout animations** — smooth transitions when dashboard data changes
- **Gesture support** — future mobile swipe interactions
- **Performance** — GPU-accelerated transforms; respects `prefers-reduced-motion`
- **Industry standard** — used by Linear, Vercel, and most premium SaaS products

**What we animate:** Hero entrances, floating cards, feature hover lifts, statistics counters, FAQ accordion, navbar mobile menu

---

### TanStack Query v5

**Role:** Server state management

**Why:** Automatic caching, background refetching, optimistic updates, and pagination for all API data. Eliminates boilerplate `useEffect` + `fetch` patterns. DevTools for debugging.

**Configuration:** `staleTime: 60s`, `gcTime: 300s`, `refetchOnWindowFocus: false`

---

### Zustand

**Role:** Client UI state

**Why:** Minimal API (no providers, no boilerplate) for ephemeral UI state — sidebar open/closed, modal visibility, session wizard step. Lighter than Redux for our scale.

---

### React Hook Form + Zod

**Role:** Form handling and validation

**Why:** React Hook Form minimizes re-renders on large forms (student import, session config). Zod provides runtime validation that mirrors TypeScript types — single source of truth for form schemas and API payloads.

---

### Lucide React

**Role:** Icon library

**Why:** Tree-shakeable, consistent 24px grid, MIT licensed. No brand icons (handled via custom SVG component).

---

## Backend

### FastAPI

**Role:** REST API server

**Why we chose it over Express, NestJS, or Django:

- **Performance** — among the fastest Python frameworks (Starlette + uvicorn); async-native
- **Automatic OpenAPI docs** — `/docs` generates interactive Swagger UI from type hints
- **Pydantic v2 integration** — request/response validation with Python type hints; errors are structured JSON
- **AI ecosystem** — Python is the native language for MediaPipe, OpenCV, TensorFlow; no cross-language overhead for AI endpoints
- **Dependency injection** — clean separation of auth, DB sessions, and services via `Depends()`
- **Async support** — `async def` endpoints for non-blocking database and external API calls

**Planned structure:**

```
backend/
├── app/
│   ├── main.py
│   ├── routers/       # HTTP layer
│   ├── services/      # Business logic
│   ├── models/        # SQLAlchemy ORM
│   └── schemas/       # Pydantic DTOs
```

---

## Database

### Supabase

**Role:** Managed PostgreSQL + Auth + Realtime + Storage

**Why we chose it over raw PostgreSQL or Firebase:

- **PostgreSQL 15** — full SQL, ACID compliance, complex queries for analytics
- **Row-Level Security** — multi-tenant data isolation at the database level
- **Built-in Auth** — JWT-based auth with OAuth providers; reduces custom auth code
- **Realtime subscriptions** — live attendance session updates without WebSocket infrastructure
- **Storage** — report file hosting with signed URLs
- **Developer experience** — dashboard, SQL editor, migration tools, local CLI
- **Cost** — generous free tier for development; predictable pricing at scale

---

### PostgreSQL 15

**Role:** Primary data store

**Why:** Relational integrity for attendance records (students ↔ sessions ↔ records). JSONB for flexible institution settings. Full-text search for student lookup. Proven at institutional scale.

**Key features we use:**

- UUID primary keys (`gen_random_uuid()`)
- `TIMESTAMPTZ` for all timestamps (timezone-aware)
- JSONB for `settings`, `metadata`, `schedule`
- Partial indexes for active sessions
- RLS policies for multi-tenancy

---

## Device Layer

### Bluetooth Low Energy (BLE)

**Role:** Proximity-based presence verification

**Why BLE over GPS, NFC, or QR:

- **Indoor accuracy** — RSSI measurements work reliably inside classrooms (GPS does not)
- **Passive verification** — students don't need to scan anything; device detects broadcast automatically
- **Spoof resistance** — HMAC-signed payloads with single-use nonces prevent remote replay
- **Universal hardware** — every smartphone since 2012 has BLE; no special hardware required
- **Low power** — BLE broadcasting consumes minimal battery for 15-minute sessions

**Implementation:**

| Platform         | API                                               |
| ---------------- | ------------------------------------------------- |
| Web (teacher)    | Web Bluetooth API (Chrome, Edge)                  |
| Mobile (student) | Native BLE via React Native / Capacitor (Phase 3) |

---

## AI / Machine Learning

### MediaPipe

**Role:** Face detection and landmark extraction

**Why:**

- **On-device inference** — no cloud round-trip; privacy-compliant by default
- **Cross-platform** — runs on web (WASM), iOS, Android
- **Speed** — sub-100ms face detection on mid-range devices
- **Google-maintained** — production-grade, actively updated
- **Free** — no API costs per verification

**Usage:** Face bounding box detection → landmark extraction → embedding input

---

### OpenCV

**Role:** Image preprocessing pipeline

**Why:**

- Industry standard for computer vision preprocessing
- Lighting normalization, noise reduction, frame resizing before AI inference
- Python-native (integrates directly with FastAPI AI service)
- Handles edge cases: poor lighting, partial occlusion, multiple faces in frame

**Usage:** Frame capture → resize to 224×224 → histogram equalization → denoise → pass to MediaPipe

---

### TensorFlow

**Role:** Liveness detection and face embedding models

**Why:**

- **Custom model deployment** — train and deploy institution-specific liveness models
- **TFLite** — on-device inference on student phones without server round-trip
- **Model versioning** — track `model_version` in `face_embeddings` table
- **Ecosystem** — largest ML framework; extensive documentation and community

**Models planned:**

| Model                   | Purpose                                | Size         |
| ----------------------- | -------------------------------------- | ------------ |
| Liveness CNN            | Anti-spoofing (photo/screen detection) | ~5MB TFLite  |
| FaceNet-style embedding | 128-d facial identity vector           | ~10MB TFLite |
| Sentence-BERT           | Assignment similarity embeddings       | Server-side  |

---

## Infrastructure

### Docker

**Role:** Containerization for backend and AI services

**Why:**

- Reproducible environments across development, staging, and production
- AI dependencies (OpenCV, TensorFlow) are complex to install — Docker images pin exact versions
- `docker-compose.yml` for local full-stack development (FastAPI + PostgreSQL)
- CI/CD builds and tests in identical containers

**Planned images:**

```dockerfile
# backend/Dockerfile
FROM python:3.12-slim
# OpenCV system dependencies
# FastAPI + uvicorn
EXPOSE 8000
```

---

### Vercel (Frontend)

**Role:** Next.js hosting and edge network

**Why:** Native Next.js support, automatic preview deployments, edge functions, Web Analytics, zero-config SSL.

---

### Railway / Fly.io (Backend)

**Role:** FastAPI container hosting

**Why:** Simple Docker deployment, auto-scaling, environment variable management. Railway preferred for MVP; Fly.io for multi-region if needed.

---

## Development Tools

| Tool              | Purpose                    |
| ----------------- | -------------------------- |
| ESLint 9          | Linting (flat config)      |
| Prettier 3        | Code formatting            |
| TypeScript strict | Type checking              |
| Turbopack         | Dev bundler (fast HMR)     |
| Git               | Version control            |
| pytest            | Backend testing (planned)  |
| Playwright        | E2E testing (planned)      |
| Sentry            | Error monitoring (planned) |

---

## What We Explicitly Did Not Choose (and Why)

| Technology  | Reason for exclusion                                                   |
| ----------- | ---------------------------------------------------------------------- |
| Firebase    | NoSQL doesn't fit relational attendance data; vendor lock-in           |
| MongoDB     | Attendance records need ACID transactions and JOINs                    |
| Redux       | Overkill for UI state; Zustand is simpler                              |
| CSS Modules | Tailwind is faster for rapid UI iteration                              |
| Prisma      | Supabase client + SQL migrations are sufficient; avoid ORM abstraction |
| GraphQL     | REST is simpler for our API consumers; OpenAPI docs are auto-generated |
| Electron    | Web + mobile covers our device targets                                 |

---

_Stack decisions are revisited at each phase gate. Changes require an ADR in `docs/adr/`._
