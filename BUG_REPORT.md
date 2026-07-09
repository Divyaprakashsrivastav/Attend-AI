# AttendAI Bug Report

Last updated: 2026-07-04

## Critical

1. Production build is currently broken.
   - File: `src/app/(dashboard)/teacher/classes/[classId]/students/page.tsx`
   - Issue: The dynamic page still uses pre-Next-15 `params: { classId: string }` typing, but this repo now builds against a Next.js version that expects async `PageProps`.
   - Evidence: `npm run build` fails in `.next/types/.../page.ts`.
   - Impact: The app is not releasable in production.
   - Priority: P0

2. Auth middleware can trap users in redirect loops with stale access-token cookies.
   - Files: `src/middleware.ts`, `src/lib/auth/session.ts`, `backend/app/core/config.py`
   - Issue: The cookie is treated as authentication presence even when the JWT is expired. The middleware then redirects based on empty/derived roles instead of forcing logout. The cookie default lifetime is 24 hours while backend access tokens default to 30 minutes.
   - Impact: Expired sessions can break navigation and produce incorrect redirects.
   - Priority: P0

3. Client route protection trusts an unsigned, client-managed JWT payload.
   - Files: `src/middleware.ts`, `src/lib/auth/session.ts`
   - Issue: Role gating is derived by decoding the cookie payload without verifying the JWT signature, and the cookie itself is set from client JavaScript instead of a server `HttpOnly` cookie flow.
   - Impact: Client-side route checks are not a strong trust boundary.
   - Priority: P1

## High

4. Live database ownership is split across two architectures.
   - Files: `backend/app/infrastructure/database/models/*`, `backend/alembic/versions/*`, `prisma/schema.prisma`, `package.json`
   - Issue: The running backend uses SQLAlchemy + Alembic, while Prisma still defines a broader parallel production schema and exposed migration scripts.
   - Impact: Schema drift, duplicate model ownership, and onboarding confusion.
   - Priority: P1

5. Enrollment authorization is inconsistent with enrollment discovery.
   - File: `backend/app/infrastructure/repositories/attendance_repository.py`
   - Issue: `_student_eligible_for_course()` falls back to same-institution access when no `Enrollment` exists.
   - Impact: Students may join/view sessions outside explicit class enrollment rules.
   - Priority: P1

6. Class management still contains mounted placeholder logic.
   - File: `src/hooks/use-class-management.ts`
   - Issue: `classrooms` is hardcoded to `[]` and `getStudents()` returns `[]`, even though the surrounding UI exposes assignment and classroom management surfaces.
   - Impact: Parts of the class-management workflow are incomplete behind real UI.
   - Priority: P1

7. Frontend has duplicate enrollment API styles.
   - Files: `src/lib/api/classes.ts`, `src/lib/api/class-enrollment.ts`, `src/hooks/use-classes.ts`, `src/hooks/use-class-enrollment.ts`
   - Issue: One path uses legacy `PUT /classes/{id}/students`, another uses the newer `POST/DELETE /classes/{id}/students`.
   - Impact: Higher maintenance cost and increased risk of inconsistent behavior.
   - Priority: P1

## Medium

8. The repo still ships an older mock attendance session implementation.
   - Files: `src/hooks/use-attendance-session.ts`, `src/constants/attendance-session.ts`, `src/components/attendance-session/*`
   - Issue: A mock timer/check-in flow coexists with the newer API-backed attendance engine.
   - Impact: Duplicate mental models and regression risk.
   - Priority: P2

9. Mounted placeholder page remains in student settings.
   - File: `src/app/(student-dashboard)/student/dashboard/settings/page.tsx`
   - Issue: The page still renders `DashboardPlaceholder`.
   - Impact: Incomplete UX in a live route.
   - Priority: P2

10. Frontend lint is not clean.

- Scope: multiple files
- Issue: `npm run lint` currently fails with a large set of Prettier violations and some React/performance warnings.
- Impact: Reduced CI confidence and more noise during development.
- Priority: P2

11. Demo credentials are still embedded in the auth UI.

- Files: `src/constants/auth.ts`, `src/components/auth/login-form.tsx`
- Issue: Seed/demo credentials are surfaced directly in the product login flow.
- Impact: Security optics and environment-coupling concerns.
- Priority: P2

12. Unused Prisma runtime dependency remains installed.

- Files: `package.json`, `prisma.config.ts`
- Issue: Prisma is installed and scripted but not used by the live backend path.
- Impact: Dependency bloat and architecture ambiguity.
- Priority: P2
