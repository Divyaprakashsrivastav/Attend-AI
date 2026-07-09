# AttendAI Next Features

Last updated: 2026-07-04

These are the next feature areas only after stabilization work is complete.

## Priority 1

- Finish session/auth hardening and then expand realtime infrastructure into a shared event bus.
- Complete student settings with real privacy, notification, and account controls.
- Consolidate class management so classroom, enrollment, and subject assignment all use live data-backed flows only.

## Priority 2

- Add a real department/classroom domain to the live SQLAlchemy backend if those entities remain product requirements.
- Replace process-local websocket fanout with a scalable shared pub/sub layer for multi-instance deployment.
- Add server-generated exports and background jobs for heavier reporting or analysis tasks.

## Priority 3

- Remove or archive the unused Prisma layer once the target schema owner is formally chosen.
- Add end-to-end tests for auth, attendance start/join/end, notifications, enrollment, and assignments.
- Add accessibility review passes for dashboards, forms, drawers, and data tables.

## Feature gate

No new product feature should start until:

1. `npm run build` passes
2. `npm run lint` is within agreed standards
3. critical auth/session issues are resolved
4. the schema ownership decision is documented
