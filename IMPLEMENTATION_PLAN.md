# AttendAI Stabilization Implementation Plan

Last updated: 2026-07-04

## Phase 1: Release blockers

1. Fix production build failures.
2. Fix auth middleware handling for expired or malformed access-token cookies.
3. Align access-token cookie lifetime with backend token expiry.

Exit criteria:

- `npm run build` passes
- protected routes no longer loop on stale cookies

## Phase 2: Auth and security hardening

1. Reduce trust in client-decoded JWT payloads for route protection.
2. Review localStorage + cookie session duplication and simplify the restore flow.
3. Audit demo credentials and development-only affordances in auth screens.

Exit criteria:

- auth restore is predictable
- invalid cookies are cleared deterministically
- environment-specific demo behavior is isolated

## Phase 3: Architecture convergence

1. Choose the live schema owner:
   - SQLAlchemy/Alembic only, or
   - formal migration back to Prisma
2. Remove or clearly demote the non-authoritative schema layer.
3. Document the decision in `ARCHITECTURE.md`.

Exit criteria:

- one authoritative live schema stack
- no ambiguous migration commands for the real app

## Phase 4: Feature-path cleanup

1. Remove or quarantine legacy mock attendance code.
2. Converge enrollment hooks and API clients onto the newer roster endpoints.
3. Replace mounted placeholder pages with real implementations or remove them from active navigation.

Exit criteria:

- one active implementation per feature
- no mounted placeholder user pages

## Phase 5: Data-model completion

1. Decide whether departments and classrooms are real production entities in the live backend.
2. If yes, add missing SQLAlchemy models/relations and migrations.
3. Align UI and reporting code to those real relations.

Exit criteria:

- live backend matches the intended academic domain
- no schema drift between docs and runtime

## Phase 6: Quality baseline

1. Clear lint failures and hook warnings.
2. Add or restore focused integration coverage for:
   - auth
   - enrollment
   - attendance
   - notifications
   - assignments
3. Re-run typecheck, lint, and build in CI-ready order.

Exit criteria:

- `npm run typecheck` passes
- `npm run lint` passes or is explicitly narrowed with agreed rules
- `npm run build` passes

## Rule for future features

No net-new feature should begin until Phases 1 through 4 are complete.
