# AttendAI — System Architecture

> **Version:** 0.1.0  
> **Last Updated:** July 2026  
> **Architecture Style:** Modular Monolith (initial) → Service-Oriented (scale)

---

## Overview

AttendAI follows a **layered, multi-tier architecture** with clear separation between presentation, application logic, data persistence, device communication, and AI inference. The system is designed for multi-tenant institutional deployments with privacy-first biometric handling.

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│                                                                     │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────────────┐  │
│   │  Web App     │   │  Mobile App  │   │  Teacher BLE Device  │  │
│   │  (Next.js)   │   │  (Future)    │   │  (Browser / Native)  │  │
│   └──────┬───────┘   └──────┬───────┘   └──────────┬───────────┘  │
└──────────┼──────────────────┼─────────────────────┼───────────┘
           │                  │                     │
           │         HTTPS / WSS (TLS 1.3)         │
           ▼                  ▼                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js 15)                          │
│                                                                     │
│   App Router · React 19 · TanStack Query · Zustand · shadcn/ui     │
│   Landing · Auth Pages · Dashboard · Session UI · Analytics Views   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               │  REST API  /api/v1/*
                               │  WebSocket / Realtime subscriptions
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKEND (FastAPI)                              │
│                                                                     │
│   ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│   │ Auth       │  │ Attendance │  │ Bluetooth  │  │ Analytics  │  │
│   │ Service    │  │ Service    │  │ Service    │  │ Service    │  │
│   └────────────┘  └────────────┘  └────────────┘  └────────────┘  │
│   ┌────────────┐  ┌────────────┐  ┌────────────┐                   │
│   │ Students   │  │ AI / Proxy │  │ Reports    │                   │
│   │ Service    │  │ Service    │  │ Service    │                   │
│   └────────────┘  └────────────┘  └────────────┘                   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               │  SQL · Supabase Client
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      DATABASE (PostgreSQL via Supabase)             │
│                                                                     │
│   institutions · users · students · teachers · classes              │
│   attendance_sessions · attendance_records · devices                │
│   face_embeddings · assignments · proxy_alerts · reports            │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
           ┌───────────────────┼───────────────────┐
           ▼                   ▼                   ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│ BLUETOOTH LAYER  │ │    AI LAYER      │ │  REPORTS LAYER   │
│                  │ │                  │ │                  │
│ BLE Broadcast    │ │ MediaPipe        │ │ PDF / CSV Export │
│ BLE Scan         │ │ OpenCV           │ │ Compliance Logs  │
│ RSSI Validation  │ │ TensorFlow       │ │ Audit Trails     │
│ Session Nonces   │ │ Liveness Models  │ │ Scheduled Jobs   │
└──────────────────┘ └──────────────────┘ └──────────────────┘
```

---

## Layer Descriptions

### 1. Frontend Layer

**Technology:** Next.js 15, React 19, TypeScript, Tailwind CSS v4

The frontend is a server-rendered React application using the App Router. It serves three distinct surfaces:

| Surface        | Route prefix          | Purpose                                |
| -------------- | --------------------- | -------------------------------------- |
| Marketing      | `/`                   | Landing page, pricing, public content  |
| Authentication | `/login`, `/register` | User onboarding and session management |
| Application    | `/dashboard/*`        | Protected institutional workspace      |

**Key design decisions:**

- **Server Components by default** — reduce client bundle; fetch data on server where possible
- **Client Components only when needed** — animations, BLE APIs, face capture, form interactivity
- **TanStack Query** — server state caching, optimistic updates, background refetch
- **Zustand** — lightweight UI state (sidebar, modals, session wizard steps)
- **Middleware** — JWT validation and role-based route protection

```
src/
├── app/                  # Routes (App Router)
├── components/
│   ├── ui/               # shadcn primitives
│   ├── landing/          # Marketing sections
│   ├── dashboard/        # App shell components
│   └── common/           # Shared layout primitives
├── hooks/                # Custom React hooks
├── lib/                  # Utilities, API client, metadata
├── providers/            # Context providers (Query, Theme)
├── stores/               # Zustand stores
├── types/                # Shared TypeScript types
└── constants/            # App and landing constants
```

---

### 2. Backend Layer

**Technology:** FastAPI, Python 3.12+, Pydantic v2, SQLAlchemy / asyncpg

The API server is the single entry point for all business logic. It enforces authentication, validates input, orchestrates services, and returns standardized JSON responses.

```
backend/
├── app/
│   ├── main.py              # FastAPI app factory
│   ├── core/
│   │   ├── config.py        # Settings (env vars)
│   │   ├── security.py      # JWT, password hashing
│   │   └── dependencies.py  # DI: get_db, get_current_user
│   ├── routers/
│   │   ├── auth.py
│   │   ├── students.py
│   │   ├── teachers.py
│   │   ├── attendance.py
│   │   ├── bluetooth.py
│   │   ├── analytics.py
│   │   └── assignments.py
│   ├── services/            # Business logic (no HTTP concerns)
│   ├── models/              # SQLAlchemy ORM models
│   └── schemas/             # Pydantic request/response schemas
├── alembic/                 # Database migrations
└── tests/
```

**Request lifecycle:**

```
HTTP Request
    → Middleware (CORS, rate limit, logging)
    → Router (path matching)
    → Dependency (auth, DB session)
    → Service (business logic)
    → Database (persistence)
    → Response schema (serialization)
    → JSON Response
```

---

### 3. Database Layer

**Technology:** PostgreSQL 15 via Supabase

PostgreSQL is the system of record. Supabase provides managed hosting, Row-Level Security, Realtime subscriptions, and Auth (optional).

**Multi-tenancy model:** Every table includes `institution_id`. RLS policies ensure users can only access data belonging to their institution.

**Realtime:** Attendance session updates (live attendee list) use Supabase Realtime channels scoped to `session:{id}`.

See `DATABASE_DESIGN.md` for full schema.

---

### 4. Bluetooth Layer

**Technology:** Web Bluetooth API (web), native BLE (mobile future)

The Bluetooth layer operates at the **device edge** — it does not pass through the backend until verification is complete.

```
Teacher Device                    Student Device
     │                                  │
     │  BLE Advertisement               │
     │  { session_id, nonce,            │
     │    expiry, HMAC }                │
     ├─────────────────────────────────►│
     │                                  │  Scan + validate signature
     │                                  │  Measure RSSI
     │                                  │
     │                                  │  POST /bluetooth/check-in
     │                                  ├──────────────────► Backend
     │                                  │                  Validate nonce
     │                                  │                  Check RSSI threshold
     │                                  │                  Create attendance record
```

**Security properties:**

- Session payloads are HMAC-signed with institution secret
- Nonces are single-use and expire with the session
- RSSI threshold is configurable per classroom (typical: −70 dBm)

---

### 5. AI Layer

**Technology:** MediaPipe, OpenCV, TensorFlow / sentence-transformers

AI processing runs in a dedicated service to isolate GPU/CPU-intensive workloads.

```
Student Camera Feed
        │
        ▼
┌───────────────────┐
│  OpenCV           │  Frame preprocessing
│  Preprocessing    │  (resize, normalize, denoise)
└────────┬──────────┘
         ▼
┌───────────────────┐
│  MediaPipe        │  Face detection + landmarks
│  Face Detection   │
└────────┬──────────┘
         ▼
┌───────────────────┐
│  Liveness Model   │  Anti-spoof check
│  (TensorFlow)     │  → FAIL: proxy alert
└────────┬──────────┘
         ▼
┌───────────────────┐
│  Face Embedding  │  128-d vector extraction
│  Matcher          │  Compare to enrolled embedding
└────────┬──────────┘
         ▼
   Attendance Record
   { confidence: 0.97, method: "face+liveness" }
```

**Privacy principle:** Raw images are processed in memory and discarded. Only encrypted embeddings are persisted.

---

### 6. Reports Layer

**Technology:** Backend report service + PDF generation (WeasyPrint / ReportLab)

```
Analytics Service
        │
        ├──► Attendance Summary Report (PDF / CSV)
        ├──► Proxy Alert Audit Log (PDF)
        ├──► Student Attendance Transcript (PDF)
        └──► Institutional Compliance Export (CSV)
```

Reports are generated asynchronously for large datasets. Users receive a download link via email or dashboard notification.

---

## Data Flow — Complete Attendance Session

```mermaid
sequenceDiagram
    participant T as Teacher (Web)
    participant API as FastAPI Backend
    participant DB as PostgreSQL
    participant BLE as BLE Layer
    participant S as Student (Mobile)
    participant AI as AI Service

    T->>API: POST /sessions/start { class_id }
    API->>DB: Create attendance_session (status: active)
    API-->>T: { session_id, ble_payload, expires_at }

    T->>BLE: Start BLE broadcast (signed payload)

    S->>BLE: Scan for session advertisement
    BLE-->>S: { session_id, nonce, rssi }

    S->>AI: Capture face frame
    AI-->>S: { liveness: pass, match: 0.96 }

    S->>API: POST /bluetooth/check-in { session_id, nonce, rssi, face_confidence }
    API->>DB: Validate nonce (single use)
    API->>DB: Create attendance_record
    API-->>S: { status: verified }

    API->>DB: Supabase Realtime publish
    DB-->>T: Live attendee list update
```

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────┐
│                    PRODUCTION                       │
│                                                     │
│  ┌─────────────┐         ┌─────────────────────┐  │
│  │   Vercel    │         │   Railway / Fly.io  │  │
│  │  Next.js    │────────►│   FastAPI + AI      │  │
│  │  Frontend   │  REST   │   (Docker)          │  │
│  └─────────────┘         └──────────┬──────────┘  │
│                                     │              │
│                          ┌──────────▼──────────┐  │
│                          │   Supabase          │  │
│                          │   PostgreSQL + Auth │  │
│                          │   + Realtime        │  │
│                          └─────────────────────┘  │
│                                                     │
│  ┌─────────────┐         ┌─────────────────────┐  │
│  │   Sentry    │         │   Vercel Analytics  │  │
│  │   Errors    │         │   Web Vitals        │  │
│  └─────────────┘         └─────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Security Architecture

| Layer          | Control                                                             |
| -------------- | ------------------------------------------------------------------- |
| Transport      | TLS 1.3 everywhere; HSTS enabled                                    |
| Authentication | JWT (15min access, 7d refresh); bcrypt password hashing             |
| Authorization  | RBAC: student, teacher, admin; institution-scoped RLS               |
| Biometrics     | Embeddings encrypted at rest (AES-256); no raw images stored        |
| BLE            | HMAC-SHA256 signed payloads; nonce anti-replay                      |
| API            | Rate limiting (100 req/min per user); input validation via Pydantic |
| Audit          | All attendance mutations logged with actor, timestamp, IP           |

---

## Scalability Considerations

| Concern        | Initial approach                  | Scale path                                    |
| -------------- | --------------------------------- | --------------------------------------------- |
| API throughput | Single FastAPI instance           | Horizontal scaling behind load balancer       |
| Database       | Supabase Pro (connection pooling) | Read replicas for analytics queries           |
| AI inference   | On-device (student phone)         | Dedicated GPU workers for batch processing    |
| Realtime       | Supabase Realtime                 | Redis Pub/Sub if session count exceeds limits |
| File storage   | Supabase Storage                  | S3 for report archives                        |

---

_Architecture decisions are documented as ADRs in `docs/adr/` as they are made._
