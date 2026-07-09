# Bluetooth Attendance Engine v1

Version 1 adds Bluetooth-based eligibility for active attendance sessions.

## What it does

- Teacher starts an attendance session.
- Teacher enables Bluetooth eligibility for that live session.
- Student browsers scan for BLE advertisements using Web Bluetooth where supported.
- Every matching scan is stored as a `bluetooth_detections` event.
- If the teacher beacon is detected and the RSSI is above the configured threshold, the student becomes `ELIGIBLE`.
- Attendance is **not** marked automatically in this version.

## Data model

New tables:

- `bluetooth_sessions`
- `bluetooth_detections`

## APIs

- `GET /api/v1/attendance/bluetooth/teacher`
- `POST /api/v1/attendance/bluetooth/start`
- `POST /api/v1/attendance/bluetooth/stop`
- `GET /api/v1/attendance/bluetooth/student`
- `POST /api/v1/attendance/bluetooth/detect`

## Browser constraint

Web browsers can scan BLE advertisements, but they cannot act as a true BLE advertiser/broadcaster themselves. Because of that, Version 1 is designed around:

- a backend-managed Bluetooth eligibility session
- a beacon identity that student clients look for
- supported external BLE hardware or a future companion/native app for actual advertising

This keeps the web flow real and production-safe without inventing browser capabilities that do not exist.

## Verification

The repository includes `backend/scripts/test_bluetooth_flow.py` to exercise:

1. teacher attendance start
2. Bluetooth eligibility start
3. student detection report
4. real-time eligibility transition
5. teacher dashboard aggregation
