# AttendAI — Product Roadmap

> **Version:** 0.1.0  
> **Last Updated:** July 2026  
> **Planning Horizon:** 12 months

---

## Overview

This roadmap defines the phased delivery plan for AttendAI from foundation to production release. Each phase has clear deliverables, exit criteria, and dependencies. Checkboxes track completion status against the current codebase.

**Legend:** ✅ Complete · 🔄 In Progress · ⬜ Not Started

---

## Phase 1 — Foundation & Frontend

**Goal:** Establish project architecture, design system, marketing presence, and core authenticated UI shell.

**Timeline:** Weeks 1–6  
**Exit criteria:** Landing page live, design system documented, auth flow functional, dashboard shell navigable.

### Project Setup

- [x] Initialize Next.js 15 (App Router) with TypeScript
- [x] Configure Tailwind CSS v4 + shadcn/ui
- [x] Set up ESLint, Prettier, path aliases (`@/*`)
- [x] Create folder structure (`components`, `hooks`, `lib`, `providers`, `stores`, `types`, `constants`, `config`)
- [x] Configure dark-first theme with CSS variables
- [x] Set up Geist fonts, metadata, SEO (`robots.ts`, `sitemap.ts`)
- [x] Configure TanStack Query, Zustand, React Hook Form, Zod
- [x] Initialize Git repository
- [x] Create project documentation (`docs/`)

### Landing Page

- [x] Floating transparent navbar with scroll blur
- [x] Hero section with gradient headline and glass dashboard mockup
- [x] Feature grid (6 premium cards)
- [x] How It Works timeline
- [x] Live dashboard preview (HTML/CSS)
- [x] Statistics section with animated counters
- [x] Testimonials (glass cards)
- [x] Pricing (Starter / Professional / Enterprise)
- [x] FAQ accordion
- [x] Footer with social links
- [x] Framer Motion animations (fade, slide, scale, floating, mouse glow)
- [x] Full responsive layout (mobile → desktop)

### Design System

- [x] Color tokens (zinc dark-first palette)
- [x] Typography scale (Geist Sans + Geist Mono)
- [x] Reusable primitives: `GlassCard`, `GradientText`, `FadeIn`, `SectionHeader`
- [x] UI components: `Button`, `Badge`, `Accordion`, `Skeleton`
- [x] Document UI guidelines (`docs/UI_GUIDELINES.md`)
- [ ] Storybook or component playground
- [ ] Light theme polish and theme toggle in app shell

### Authentication

- [ ] Choose auth provider (Supabase Auth recommended)
- [ ] Login page (`/login`)
- [ ] Registration flow (`/register`) with institution onboarding
- [ ] Role-based access: `student`, `teacher`, `admin`
- [ ] Protected route middleware (`middleware.ts`)
- [ ] Session persistence and refresh token handling
- [ ] Password reset and email verification flows
- [ ] OAuth providers (Google, Microsoft for institutional SSO)

### Dashboard

- [ ] App shell layout (sidebar + top bar)
- [ ] Dashboard overview page with stat cards
- [ ] Student management table (CRUD UI)
- [ ] Class / session management UI
- [ ] Attendance history view
- [ ] Settings page (profile, institution, notifications)
- [ ] Empty states, loading skeletons, error boundaries per route
- [ ] Mobile-responsive sidebar (collapsible drawer)

---

## Phase 2 — Backend & Data Layer

**Goal:** Stand up the API server, database schema, and authentication backend.

**Timeline:** Weeks 7–12  
**Exit criteria:** All core entities persist to PostgreSQL; REST APIs documented and tested; auth tokens validated on every request.

**Depends on:** Phase 1 auth UI shell

### Backend

- [ ] Initialize FastAPI project (`/backend` or separate repo)
- [ ] Project structure: `routers`, `services`, `models`, `schemas`, `core`
- [ ] Environment configuration with Pydantic Settings
- [ ] CORS, rate limiting, request validation middleware
- [ ] Structured logging (JSON) and error handling
- [ ] OpenAPI auto-documentation at `/docs`
- [ ] Docker Compose for local development
- [ ] CI pipeline (lint, type check, test)

### Database

- [ ] Provision Supabase project (PostgreSQL 15+)
- [ ] Implement schema from `docs/DATABASE_DESIGN.md`
- [ ] Row-Level Security (RLS) policies per institution
- [ ] Database migrations with Alembic or Supabase migrations
- [ ] Seed data script for development
- [ ] Indexes for attendance queries (by `session_id`, `student_id`, `date`)
- [ ] Soft deletes and audit columns (`created_at`, `updated_at`, `deleted_at`)

### Authentication

- [ ] JWT access + refresh token strategy
- [ ] Supabase Auth integration (or custom bcrypt + JWT)
- [ ] Role claims embedded in JWT (`student`, `teacher`, `admin`)
- [ ] Institution-scoped multi-tenancy (`institution_id` on all tables)
- [ ] API key generation for LMS integrations
- [ ] Token revocation on logout / password change

### REST APIs

- [ ] `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh`
- [ ] `GET/POST/PUT/DELETE /students`
- [ ] `GET/POST/PUT/DELETE /teachers`
- [ ] `GET/POST /classes`, `GET/POST /sessions`
- [ ] `GET /attendance` (filtered by session, student, date range)
- [ ] `GET /analytics/overview`, `GET /analytics/trends`
- [ ] Standardized response envelope and error codes
- [ ] Pagination, filtering, sorting on all list endpoints
- [ ] API versioning (`/api/v1/`)

---

## Phase 3 — Bluetooth Attendance

**Goal:** Implement proximity-based attendance verification via BLE.

**Timeline:** Weeks 13–18  
**Exit criteria:** Teacher can start a BLE session; student devices scan and register presence; attendance record created with proximity proof.

**Depends on:** Phase 2 sessions API

### BLE Broadcasting

- [ ] Teacher device broadcasts BLE advertisement with signed session payload
- [ ] Session payload: `session_id`, `institution_id`, `nonce`, `expiry`, `HMAC`
- [ ] Configurable broadcast interval and TX power
- [ ] Web Bluetooth API integration (Chrome/Edge) for web dashboard
- [ ] Native BLE fallback for mobile apps (React Native / Capacitor)
- [ ] Broadcast status indicator in teacher UI

### BLE Scanning

- [ ] Student app scans for active session advertisements
- [ ] Validate HMAC signature and expiry before proceeding
- [ ] RSSI threshold configuration per classroom (proximity radius)
- [ ] Anti-replay: nonce tracked server-side, single use
- [ ] Scan result sent to API: `{ session_id, device_id, rssi, timestamp }`

### Attendance Session

- [ ] `POST /sessions/start` — teacher initiates session for a class
- [ ] `POST /sessions/end` — teacher closes session; no more check-ins accepted
- [ ] Session states: `pending` → `active` → `closed` → `archived`
- [ ] Real-time session status via WebSocket or Supabase Realtime
- [ ] Session timeout auto-close (configurable, default 15 minutes)
- [ ] Concurrent session prevention per class

### Verification

- [ ] Server validates: device registered, student enrolled in class, RSSI above threshold
- [ ] Attendance record created with `verification_method: "bluetooth"`
- [ ] Duplicate check-in prevention per session
- [ ] Proxy flag if same device checks in for multiple students
- [ ] Teacher dashboard: live attendee list updating in real time

---

## Phase 4 — AI & Intelligence

**Goal:** Layer facial recognition, liveness detection, assignment similarity, and analytics on top of the attendance core.

**Timeline:** Weeks 19–28  
**Exit criteria:** Face verification completes in < 2s on mid-range devices; liveness blocks photo spoofing; analytics dashboard shows real institutional data.

**Depends on:** Phase 3 attendance records

### Face Recognition

- [ ] MediaPipe Face Detection for face bounding box
- [ ] Face embedding extraction (128-d or 512-d vector)
- [ ] Encrypted embedding storage in `face_embeddings` table
- [ ] On-device matching: compare live capture to enrolled embedding
- [ ] Match threshold configuration (default cosine similarity ≥ 0.85)
- [ ] Enrollment flow: student registers face during onboarding
- [ ] Re-enrollment trigger on match failure (max 3 attempts)

### Liveness Detection

- [ ] Passive liveness: texture analysis, moiré pattern detection
- [ ] Active liveness: random head-turn or blink challenge
- [ ] OpenCV preprocessing pipeline (lighting normalization, denoise)
- [ ] Block attendance on liveness failure; log attempt as proxy alert
- [ ] Confidence score stored on attendance record
- [ ] Model evaluation dataset and accuracy benchmarking (target ≥ 99.5%)

### Assignment Similarity Detection

- [ ] Text embedding model (e.g., sentence-transformers) for submission comparison
- [ ] Pairwise similarity scoring across cohort submissions
- [ ] Configurable similarity threshold (default ≥ 0.90 flagged)
- [ ] Instructor review queue for flagged pairs
- [ ] `POST /assignments/submit`, `GET /assignments/{id}/similarity-report`

### Analytics

- [ ] Attendance rate trends (daily, weekly, monthly) per class and institution
- [ ] At-risk student detection (attendance below configurable threshold)
- [ ] Proxy alert aggregation and resolution workflow
- [ ] Export: CSV, PDF compliance reports
- [ ] Dashboard charts: area, bar, heatmap (by time slot)
- [ ] Cohort comparison and benchmarking across departments

---

## Phase 5 — Deployment & Production

**Goal:** Ship a secure, performant, monitored production system.

**Timeline:** Weeks 29–36  
**Exit criteria:** Production environment live; 99.9% uptime SLA; security audit passed; onboarding documentation complete.

**Depends on:** Phases 1–4

### Testing

- [ ] Unit tests: frontend (Vitest + Testing Library), backend (pytest)
- [ ] Integration tests: API endpoints with test database
- [ ] E2E tests: Playwright (login → start session → verify attendance)
- [ ] Load testing: 500 concurrent BLE check-ins per session
- [ ] AI model accuracy regression tests
- [ ] Accessibility audit (WCAG 2.1 AA)

### Optimization

- [ ] Lighthouse score ≥ 90 on landing page
- [ ] API response times < 200ms p95
- [ ] Image and font optimization (Next.js built-ins)
- [ ] Database query optimization and connection pooling
- [ ] CDN configuration for static assets (Vercel Edge)
- [ ] Bundle analysis and code splitting per route

### Production Release

- [ ] Frontend: Vercel production deployment with custom domain
- [ ] Backend: Docker containers on Railway / Fly.io / AWS ECS
- [ ] Database: Supabase production tier with automated backups
- [ ] Environment secrets management (Vercel Env, Doppler, or Vault)
- [ ] Monitoring: Sentry (errors), Vercel Analytics (web vitals)
- [ ] Uptime monitoring and PagerDuty alerting
- [ ] Production runbook and incident response playbook
- [ ] Customer onboarding guide and institution setup wizard
- [ ] Public launch 🚀

---

## Dependency Graph

```
Phase 1 (Frontend)
    ↓
Phase 2 (Backend + DB + Auth APIs)
    ↓
Phase 3 (Bluetooth Attendance)
    ↓
Phase 4 (AI + Analytics)
    ↓
Phase 5 (Deploy + Test + Launch)
```

---

## Risk Register

| Risk                                | Impact | Mitigation                                                 |
| ----------------------------------- | ------ | ---------------------------------------------------------- |
| Web Bluetooth API limited to Chrome | High   | Plan native mobile app early in Phase 3                    |
| Biometric privacy regulations       | High   | On-device processing; no raw image storage                 |
| BLE interference in large halls     | Medium | Configurable RSSI thresholds; manual override for teachers |
| Face recognition bias               | High   | Diverse training data; per-institution threshold tuning    |
| Scope creep in Phase 4              | Medium | Strict MVP per AI feature; ship iteratively                |

---

_Roadmap is reviewed bi-weekly. Update checkboxes as deliverables ship._
