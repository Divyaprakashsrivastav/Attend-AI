# AttendAI

AI-Powered Smart Attendance System using QR Code, Bluetooth Verification, and Face Recognition.

AttendAI helps institutions run trustworthy attendance sessions. Teachers start a live session, students scan a QR code on their phone, verify proximity via Bluetooth, and complete face verification before attendance is recorded in PostgreSQL.

## Features

- Teacher Authentication
- Student Authentication
- Class Management
- Attendance Session
- QR Attendance
- Bluetooth Verification
- Face Registration
- Face Verification
- Live Attendance Dashboard
- PostgreSQL
- Reports

## Technology Stack

| Layer       | Technologies                             |
| ----------- | ---------------------------------------- |
| Frontend    | Next.js, TypeScript, React, Tailwind CSS |
| Backend     | FastAPI (Python), SQLAlchemy             |
| Database    | PostgreSQL, Prisma (schema)              |
| Real-time   | WebSockets                               |
| Device APIs | Web Bluetooth API, MediaPipe             |

## Project Workflow

```
Teacher Login
      ↓
Create Class
      ↓
Start Attendance
      ↓
Generate QR
      ↓
Student Scan
      ↓
Bluetooth Verification
      ↓
Face Verification
      ↓
Attendance Marked
      ↓
Teacher Dashboard Updates
```

## Folder Structure

```
attendai/
├── backend/                 # FastAPI REST API and business logic
│   ├── app/
│   │   ├── api/             # HTTP route handlers
│   │   ├── application/     # Services (attendance, auth, face, bluetooth)
│   │   ├── core/            # Config, logging, security utilities
│   │   ├── infrastructure/  # Database models, repositories, realtime
│   │   └── schemas/         # Pydantic request/response models
│   ├── alembic/             # PostgreSQL migrations
│   └── scripts/             # Database seed and integration test scripts
├── prisma/                  # Prisma schema (PostgreSQL data model)
├── public/                  # Static assets served by Next.js
├── src/
│   ├── app/                 # Next.js App Router pages and layouts
│   ├── components/          # UI components (dashboard, auth, attendance)
│   ├── hooks/               # React hooks for API and device features
│   ├── lib/                 # API client, auth helpers, utilities
│   ├── providers/           # React context providers
│   ├── stores/              # Zustand client state
│   └── types/               # Shared TypeScript types
├── docs/                    # Architecture and module documentation
└── scripts/                 # Dev tooling (port cleanup, etc.)
```

## Installation

### Prerequisites

- Node.js 20+
- Python 3.11+
- PostgreSQL 14+

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd attendai
npm install
```

### 2. Configure environment

Copy the example file and fill in placeholders:

```bash
cp .env.example .env.local
cp backend/.env.example backend/.env
```

See [Environment Variables](#environment-variables) below.

### 3. Set up PostgreSQL

```bash
# Create database, run migrations, seed demo data
npm run db:setup
```

### 4. Start development servers

**Terminal 1 — Frontend (network-accessible for mobile QR testing):**

```bash
npm run dev
```

**Terminal 2 — Backend API:**

```bash
npm run dev:api
```

Open `http://localhost:3000` on your laptop. For phone testing, set `NEXT_PUBLIC_APP_URL` to your laptop's Wi‑Fi IP (see `.env.example`).

## Environment Variables

Create `.env.local` (frontend) and `backend/.env` (API). **Never commit real secrets.**

| Variable              | Description                                                       |
| --------------------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL` | Public app URL for QR codes (use LAN IP for mobile dev)           |
| `BACKEND_URL`         | FastAPI URL for Next.js proxy (default `http://127.0.0.1:8002`)   |
| `DATABASE_URL`        | PostgreSQL connection string (Prisma format)                      |
| `JWT_SECRET_KEY`      | Secret for signing access tokens (generate a strong random value) |
| `USE_SQLITE`          | Set `false` for PostgreSQL in production                          |

Full templates with placeholders only are in `.env.example` and `backend/.env.example`.

## Demo Accounts

After running `npm run db:setup`:

| Role    | Email                  | Password    |
| ------- | ---------------------- | ----------- |
| Teacher | `demo@attendai.com`    | `Demo1234!` |
| Student | `student@attendai.com` | `Demo1234!` |

## Scripts

| Command              | Description                         |
| -------------------- | ----------------------------------- |
| `npm run dev`        | Start Next.js on `0.0.0.0:3000`     |
| `npm run dev:api`    | Start FastAPI on `0.0.0.0:8002`     |
| `npm run build`      | Production build                    |
| `npm run lint`       | ESLint                              |
| `npm run typecheck`  | TypeScript check                    |
| `npm run db:migrate` | Run Prisma migrations               |
| `npm run db:setup`   | Initialize PostgreSQL and seed data |

## Documentation

Additional technical docs live in `docs/`:

- `docs/SYSTEM_ARCHITECTURE.md`
- `docs/API_DOCUMENTATION.md`
- `docs/DATABASE_DESIGN.md`
- `docs/BLUETOOTH_ATTENDANCE_ENGINE_V1.md`

## License

Private — all rights reserved unless otherwise specified by the repository owner.
