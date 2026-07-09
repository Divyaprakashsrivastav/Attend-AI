# AttendAI Technical Debt

Last updated: 2026-07-04

## Architecture debt

- Dual schema ownership:
  SQLAlchemy/Alembic is the live backend source of truth, while `prisma/schema.prisma` still models a broader parallel system.

- Duplicate route constant sources:
  Paths are defined in both `src/constants/routes.ts` and feature-specific route constants like `src/constants/dashboard.ts`.

- Parallel feature implementations:
  Attendance and enrollment each have both newer live implementations and older legacy/mock-style helpers still present in the repo.

## Frontend debt

- Placeholder pages remain on mounted routes, especially student settings.
- `npm run lint` fails across many files, mostly formatting drift plus a smaller number of hook/performance warnings.
- Some feature hooks derive arrays inline and trigger `react-hooks/exhaustive-deps` warnings.
- There is still direct `<img>` usage in assignment upload previews instead of optimized image handling.

## Backend debt

- SQLite startup mutates schema with manual column backfills in `backend/app/infrastructure/database/session.py`.
- Production migration ownership is unclear between Alembic and Prisma tooling.
- Authorization rules are not fully centralized; enrollment access rules differ between discovery and join/view checks.
- In-memory websocket hubs are process-local and will not scale horizontally without shared pub/sub.

## Auth/session debt

- Frontend route protection depends on a client-managed access-token cookie.
- Access token expiry and cookie lifetime are not aligned.
- Session persistence uses both cookie state and localStorage state, increasing edge cases during restore/expiry.

## UI/UX debt

- Teacher and student shells are strong, but some pages inside them are still lower-fidelity than the surrounding design system.
- Duplicate page patterns exist for similar workflows instead of converging on shared reusable sections.

## Cleanup priorities

1. Eliminate build-breaking and session-breaking issues first.
2. Unify live architecture ownership around one schema stack.
3. Remove or isolate legacy/mock flows from active product paths.
4. Converge duplicate APIs/hooks/constants into single feature entry points.
5. Clear lint/type debt and re-enable a trustworthy green CI baseline.
