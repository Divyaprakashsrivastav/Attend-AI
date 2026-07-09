# AttendAI Risk Engine v1

`ProxyRiskEngine` scores every attendance submission on a `0-100` scale and classifies it as `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.

## What it uses

The engine evaluates a live submission using:

- Device fingerprint
- Browser
- Operating system
- IP address
- GPS coordinates when the browser provides them
- Join-time offset from session start
- Previous attendance count
- Recent attendance frequency
- Average historical join time
- Multiple registered devices

## Current flow

1. A student joins an active attendance session.
2. The frontend sends device/browser/OS signals and optional GPS coordinates.
3. The backend combines those signals with request metadata (`User-Agent`, IP) and historical attendance behaviour.
4. `ProxyRiskEngine` generates:
   - `risk_score`
   - `confidence`
   - `status`
   - `reason`
   - top examples/signals
5. The result is stored in `attendance_verifications`.
6. The teacher live dashboard receives the score with the attendance record and updates without a page refresh.

## Persistence

New table: `attendance_verifications`

- `id`
- `attendance_id`
- `risk_score`
- `confidence`
- `reason`
- `status`
- `created_at`

Structured signal details and factor explanations are also stored inside `attendance_records.verification_payload` so future modules can extend the same verification envelope.

## APIs

### `POST /api/v1/attendance/join`

Now accepts optional risk inputs:

- `device_fingerprint`
- `browser`
- `operating_system`
- `gps_latitude`
- `gps_longitude`

This endpoint automatically creates or updates the AI risk verification.

### `POST /api/v1/attendance/verify`

Re-runs verification for an existing attendance record.

### `GET /api/v1/attendance/risk`

Supports:

- `session_id=<uuid>` for teacher risk analytics
- `attendance_id=<uuid>` for a single submission context

## Teacher dashboard

The live session page now shows:

- Average AI proxy risk gauge
- Flagged submission counts
- Highest-signal summary
- Per-student risk cards with score, confidence, status, reason, and examples

## Extension points

Bluetooth, face recognition, and liveness can plug in by appending additional signals/factors before persistence. The current design keeps:

- a dedicated `ProxyRiskEngine`
- a separate verification table
- structured risk payloads on attendance records

That lets future modules enrich the same verification result instead of replacing it.
