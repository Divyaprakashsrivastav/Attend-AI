# AttendAI — Database Design

> **Version:** 0.1.0  
> **Last Updated:** July 2026  
> **Database:** PostgreSQL 15 (Supabase)  
> **Multi-tenancy:** Institution-scoped with Row-Level Security

---

## Overview

The AttendAI schema is designed around **institutions** as the top-level tenant. All entities are scoped to an institution. Attendance is recorded through **sessions** that link teachers, classes, students, and verification methods into an immutable audit trail.

---

## Entity Relationship Diagram

```
institutions
    │
    ├──► users (auth identity)
    │       ├──► students
    │       └──► teachers
    │
    ├──► classes
    │       ├──► class_enrollments ◄── students
    │       └──► attendance_sessions
    │               ├──► attendance_records ◄── students
    │               ├──► bluetooth_sessions
    │               └──► proxy_alerts
    │
    ├──► devices
    ├──► face_embeddings ◄── students
    ├──► assignments
    │       └──► assignment_submissions ◄── students
    └──► reports
```

---

## Core Tables

### `institutions`

Top-level tenant. Every other table references this.

| Column       | Type           | Constraints                     | Description                          |
| ------------ | -------------- | ------------------------------- | ------------------------------------ |
| `id`         | `UUID`         | PK, default `gen_random_uuid()` | Institution identifier               |
| `name`       | `VARCHAR(255)` | NOT NULL                        | Display name                         |
| `slug`       | `VARCHAR(100)` | UNIQUE, NOT NULL                | URL-safe identifier                  |
| `type`       | `ENUM`         | NOT NULL                        | `school`, `college`, `university`    |
| `timezone`   | `VARCHAR(50)`  | NOT NULL, default `UTC`         | Institution timezone                 |
| `settings`   | `JSONB`        | default `{}`                    | BLE threshold, session timeout, etc. |
| `created_at` | `TIMESTAMPTZ`  | NOT NULL, default `now()`       |                                      |
| `updated_at` | `TIMESTAMPTZ`  | NOT NULL, default `now()`       |                                      |
| `deleted_at` | `TIMESTAMPTZ`  | NULL                            | Soft delete                          |

---

### `users`

Authentication identity. Links to Supabase Auth `auth.users`.

| Column           | Type           | Constraints                 | Description                   |
| ---------------- | -------------- | --------------------------- | ----------------------------- |
| `id`             | `UUID`         | PK                          | Matches `auth.users.id`       |
| `institution_id` | `UUID`         | FK → institutions, NOT NULL | Tenant scope                  |
| `email`          | `VARCHAR(255)` | UNIQUE, NOT NULL            | Login email                   |
| `role`           | `ENUM`         | NOT NULL                    | `student`, `teacher`, `admin` |
| `first_name`     | `VARCHAR(100)` | NOT NULL                    |                               |
| `last_name`      | `VARCHAR(100)` | NOT NULL                    |                               |
| `avatar_url`     | `TEXT`         | NULL                        | Profile image URL             |
| `is_active`      | `BOOLEAN`      | default `true`              | Account status                |
| `last_login_at`  | `TIMESTAMPTZ`  | NULL                        |                               |
| `created_at`     | `TIMESTAMPTZ`  | NOT NULL                    |                               |
| `updated_at`     | `TIMESTAMPTZ`  | NOT NULL                    |                               |

**Indexes:** `(institution_id)`, `(email)`, `(role, institution_id)`

---

### `students`

Extended profile for users with `role = student`.

| Column            | Type           | Constraints                     | Description                                   |
| ----------------- | -------------- | ------------------------------- | --------------------------------------------- |
| `id`              | `UUID`         | PK, default `gen_random_uuid()` |                                               |
| `user_id`         | `UUID`         | FK → users, UNIQUE, NOT NULL    | Auth link                                     |
| `institution_id`  | `UUID`         | FK → institutions, NOT NULL     | Tenant scope                                  |
| `student_id`      | `VARCHAR(50)`  | NOT NULL                        | Institution-assigned ID (e.g. `STU-2024-001`) |
| `department`      | `VARCHAR(100)` | NULL                            | Major / department                            |
| `year`            | `SMALLINT`     | NULL                            | Academic year (1–4)                           |
| `enrollment_date` | `DATE`         | NULL                            |                                               |
| `face_enrolled`   | `BOOLEAN`      | default `false`                 | Has registered face embedding                 |
| `metadata`        | `JSONB`        | default `{}`                    | Custom fields per institution                 |
| `created_at`      | `TIMESTAMPTZ`  | NOT NULL                        |                                               |
| `updated_at`      | `TIMESTAMPTZ`  | NOT NULL                        |                                               |

**Unique constraint:** `(institution_id, student_id)`  
**Indexes:** `(institution_id)`, `(user_id)`

---

### `teachers`

Extended profile for users with `role = teacher`.

| Column           | Type           | Constraints                  | Description                  |
| ---------------- | -------------- | ---------------------------- | ---------------------------- |
| `id`             | `UUID`         | PK                           |                              |
| `user_id`        | `UUID`         | FK → users, UNIQUE, NOT NULL | Auth link                    |
| `institution_id` | `UUID`         | FK → institutions, NOT NULL  |                              |
| `employee_id`    | `VARCHAR(50)`  | NOT NULL                     | Institution-assigned ID      |
| `department`     | `VARCHAR(100)` | NULL                         |                              |
| `title`          | `VARCHAR(100)` | NULL                         | e.g. `Professor`, `Lecturer` |
| `created_at`     | `TIMESTAMPTZ`  | NOT NULL                     |                              |
| `updated_at`     | `TIMESTAMPTZ`  | NOT NULL                     |                              |

**Unique constraint:** `(institution_id, employee_id)`

---

### `classes`

A course or subject taught by a teacher.

| Column               | Type           | Constraints                 | Description                                |
| -------------------- | -------------- | --------------------------- | ------------------------------------------ |
| `id`                 | `UUID`         | PK                          |                                            |
| `institution_id`     | `UUID`         | FK → institutions, NOT NULL |                                            |
| `teacher_id`         | `UUID`         | FK → teachers, NOT NULL     | Primary instructor                         |
| `name`               | `VARCHAR(255)` | NOT NULL                    | e.g. `CS 101 — Intro to Programming`       |
| `code`               | `VARCHAR(50)`  | NOT NULL                    | e.g. `CS101`                               |
| `schedule`           | `JSONB`        | NULL                        | `{ days: [], start_time, end_time, room }` |
| `room`               | `VARCHAR(100)` | NULL                        | Physical classroom                         |
| `ble_rssi_threshold` | `SMALLINT`     | default `-70`               | Proximity threshold in dBm                 |
| `is_active`          | `BOOLEAN`      | default `true`              |                                            |
| `created_at`         | `TIMESTAMPTZ`  | NOT NULL                    |                                            |
| `updated_at`         | `TIMESTAMPTZ`  | NOT NULL                    |                                            |

**Unique constraint:** `(institution_id, code)`  
**Indexes:** `(teacher_id)`, `(institution_id)`

---

### `class_enrollments`

Many-to-many: students enrolled in classes.

| Column        | Type          | Constraints               | Description                      |
| ------------- | ------------- | ------------------------- | -------------------------------- |
| `id`          | `UUID`        | PK                        |                                  |
| `class_id`    | `UUID`        | FK → classes, NOT NULL    |                                  |
| `student_id`  | `UUID`        | FK → students, NOT NULL   |                                  |
| `enrolled_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` |                                  |
| `status`      | `ENUM`        | default `active`          | `active`, `dropped`, `completed` |

**Unique constraint:** `(class_id, student_id)`

---

## Attendance Tables

### `attendance_sessions`

A single attendance-taking event initiated by a teacher.

| Column            | Type           | Constraints                 | Description                               |
| ----------------- | -------------- | --------------------------- | ----------------------------------------- |
| `id`              | `UUID`         | PK                          |                                           |
| `institution_id`  | `UUID`         | FK → institutions, NOT NULL |                                           |
| `class_id`        | `UUID`         | FK → classes, NOT NULL      |                                           |
| `teacher_id`      | `UUID`         | FK → teachers, NOT NULL     | Session initiator                         |
| `status`          | `ENUM`         | NOT NULL, default `pending` | `pending`, `active`, `closed`, `archived` |
| `started_at`      | `TIMESTAMPTZ`  | NULL                        | When teacher started                      |
| `ended_at`        | `TIMESTAMPTZ`  | NULL                        | When session closed                       |
| `expires_at`      | `TIMESTAMPTZ`  | NULL                        | Auto-close deadline                       |
| `ble_nonce`       | `VARCHAR(64)`  | NULL                        | Current BLE session nonce                 |
| `ble_secret_hash` | `VARCHAR(128)` | NULL                        | HMAC key reference                        |
| `expected_count`  | `INTEGER`      | NULL                        | Enrolled student count                    |
| `present_count`   | `INTEGER`      | default `0`                 | Verified attendees                        |
| `metadata`        | `JSONB`        | default `{}`                |                                           |
| `created_at`      | `TIMESTAMPTZ`  | NOT NULL                    |                                           |

**Indexes:** `(class_id, status)`, `(institution_id, started_at DESC)`

---

### `attendance_records`

Individual student attendance entry. Immutable after creation.

| Column                | Type           | Constraints                        | Description                                       |
| --------------------- | -------------- | ---------------------------------- | ------------------------------------------------- |
| `id`                  | `UUID`         | PK                                 |                                                   |
| `session_id`          | `UUID`         | FK → attendance_sessions, NOT NULL |                                                   |
| `student_id`          | `UUID`         | FK → students, NOT NULL            |                                                   |
| `institution_id`      | `UUID`         | FK → institutions, NOT NULL        |                                                   |
| `status`              | `ENUM`         | NOT NULL                           | `present`, `absent`, `late`, `excused`, `flagged` |
| `verification_method` | `ENUM`         | NULL                               | `bluetooth`, `face`, `bluetooth+face`, `manual`   |
| `verified_at`         | `TIMESTAMPTZ`  | NULL                               | Timestamp of verification                         |
| `face_confidence`     | `DECIMAL(5,4)` | NULL                               | 0.0000–1.0000                                     |
| `liveness_passed`     | `BOOLEAN`      | NULL                               |                                                   |
| `ble_rssi`            | `SMALLINT`     | NULL                               | Signal strength at check-in                       |
| `device_id`           | `UUID`         | FK → devices, NULL                 | Device used                                       |
| `ip_address`          | `INET`         | NULL                               | Client IP for audit                               |
| `notes`               | `TEXT`         | NULL                               | Teacher override reason                           |
| `created_at`          | `TIMESTAMPTZ`  | NOT NULL                           | Immutable                                         |

**Unique constraint:** `(session_id, student_id)` — one record per student per session  
**Indexes:** `(student_id, created_at DESC)`, `(session_id)`, `(institution_id, status)`

---

## Bluetooth Tables

### `bluetooth_sessions`

BLE-specific metadata for an attendance session.

| Column                 | Type           | Constraints                                | Description                  |
| ---------------------- | -------------- | ------------------------------------------ | ---------------------------- |
| `id`                   | `UUID`         | PK                                         |                              |
| `session_id`           | `UUID`         | FK → attendance_sessions, UNIQUE, NOT NULL |                              |
| `institution_id`       | `UUID`         | FK → institutions, NOT NULL                |                              |
| `broadcast_started_at` | `TIMESTAMPTZ`  | NULL                                       |                              |
| `broadcast_ended_at`   | `TIMESTAMPTZ`  | NULL                                       |                              |
| `nonce`                | `VARCHAR(64)`  | NOT NULL                                   | Single-use anti-replay token |
| `nonce_used`           | `BOOLEAN`      | default `false`                            |                              |
| `nonce_expires_at`     | `TIMESTAMPTZ`  | NOT NULL                                   |                              |
| `rssi_threshold`       | `SMALLINT`     | NOT NULL                                   | Minimum signal strength      |
| `payload_signature`    | `VARCHAR(128)` | NOT NULL                                   | HMAC-SHA256 hex              |
| `created_at`           | `TIMESTAMPTZ`  | NOT NULL                                   |                              |

---

### `devices`

Registered student devices for BLE check-in.

| Column               | Type           | Constraints                 | Description              |
| -------------------- | -------------- | --------------------------- | ------------------------ |
| `id`                 | `UUID`         | PK                          |                          |
| `student_id`         | `UUID`         | FK → students, NOT NULL     | Device owner             |
| `institution_id`     | `UUID`         | FK → institutions, NOT NULL |                          |
| `device_name`        | `VARCHAR(100)` | NULL                        | e.g. `iPhone 15 Pro`     |
| `platform`           | `ENUM`         | NOT NULL                    | `ios`, `android`, `web`  |
| `device_fingerprint` | `VARCHAR(255)` | UNIQUE, NOT NULL            | Hashed device identifier |
| `is_trusted`         | `BOOLEAN`      | default `false`             | Admin-approved           |
| `last_seen_at`       | `TIMESTAMPTZ`  | NULL                        |                          |
| `registered_at`      | `TIMESTAMPTZ`  | NOT NULL, default `now()`   |                          |
| `revoked_at`         | `TIMESTAMPTZ`  | NULL                        |                          |

**Business rule:** One device cannot check in for multiple students in the same session (proxy detection).

---

## AI Tables

### `face_embeddings`

Encrypted facial biometric templates. **No raw images stored.**

| Column               | Type          | Constraints                     | Description                    |
| -------------------- | ------------- | ------------------------------- | ------------------------------ |
| `id`                 | `UUID`        | PK                              |                                |
| `student_id`         | `UUID`        | FK → students, UNIQUE, NOT NULL | One embedding per student      |
| `institution_id`     | `UUID`        | FK → institutions, NOT NULL     |                                |
| `embedding`          | `BYTEA`       | NOT NULL                        | AES-256 encrypted 128-d vector |
| `model_version`      | `VARCHAR(50)` | NOT NULL                        | e.g. `mediapipe-v1`            |
| `enrolled_at`        | `TIMESTAMPTZ` | NOT NULL, default `now()`       |                                |
| `last_verified_at`   | `TIMESTAMPTZ` | NULL                            |                                |
| `verification_count` | `INTEGER`     | default `0`                     |                                |
| `is_active`          | `BOOLEAN`     | default `true`                  |                                |

---

### `proxy_alerts`

Flagged suspicious attendance attempts.

| Column           | Type           | Constraints                        | Description                                                                     |
| ---------------- | -------------- | ---------------------------------- | ------------------------------------------------------------------------------- |
| `id`             | `UUID`         | PK                                 |                                                                                 |
| `institution_id` | `UUID`         | FK → institutions, NOT NULL        |                                                                                 |
| `session_id`     | `UUID`         | FK → attendance_sessions, NOT NULL |                                                                                 |
| `student_id`     | `UUID`         | FK → students, NULL                | Suspected student                                                               |
| `alert_type`     | `ENUM`         | NOT NULL                           | `liveness_fail`, `face_mismatch`, `device_reuse`, `rssi_anomaly`, `manual_flag` |
| `severity`       | `ENUM`         | default `medium`                   | `low`, `medium`, `high`, `critical`                                             |
| `confidence`     | `DECIMAL(5,4)` | NULL                               | AI confidence score                                                             |
| `details`        | `JSONB`        | default `{}`                       | Raw detection metadata                                                          |
| `status`         | `ENUM`         | default `open`                     | `open`, `reviewed`, `dismissed`, `confirmed`                                    |
| `reviewed_by`    | `UUID`         | FK → users, NULL                   | Admin who reviewed                                                              |
| `reviewed_at`    | `TIMESTAMPTZ`  | NULL                               |                                                                                 |
| `created_at`     | `TIMESTAMPTZ`  | NOT NULL                           |                                                                                 |

**Indexes:** `(institution_id, status)`, `(session_id)`

---

## Assignment Tables

### `assignments`

| Column                 | Type           | Constraints                 | Description    |
| ---------------------- | -------------- | --------------------------- | -------------- |
| `id`                   | `UUID`         | PK                          |                |
| `institution_id`       | `UUID`         | FK → institutions, NOT NULL |                |
| `class_id`             | `UUID`         | FK → classes, NOT NULL      |                |
| `teacher_id`           | `UUID`         | FK → teachers, NOT NULL     |                |
| `title`                | `VARCHAR(255)` | NOT NULL                    |                |
| `description`          | `TEXT`         | NULL                        |                |
| `due_at`               | `TIMESTAMPTZ`  | NULL                        |                |
| `similarity_threshold` | `DECIMAL(3,2)` | default `0.90`              | Flag threshold |
| `created_at`           | `TIMESTAMPTZ`  | NOT NULL                    |                |

---

### `assignment_submissions`

| Column             | Type          | Constraints                | Description                  |
| ------------------ | ------------- | -------------------------- | ---------------------------- |
| `id`               | `UUID`        | PK                         |                              |
| `assignment_id`    | `UUID`        | FK → assignments, NOT NULL |                              |
| `student_id`       | `UUID`        | FK → students, NOT NULL    |                              |
| `content`          | `TEXT`        | NOT NULL                   | Submission body              |
| `content_hash`     | `VARCHAR(64)` | NOT NULL                   | SHA-256 for dedup            |
| `embedding`        | `BYTEA`       | NULL                       | Text embedding vector        |
| `similarity_flags` | `JSONB`       | default `[]`               | `[{ submission_id, score }]` |
| `submitted_at`     | `TIMESTAMPTZ` | NOT NULL, default `now()`  |                              |

**Unique constraint:** `(assignment_id, student_id)`

---

## Reports Tables

### `reports`

Generated export documents.

| Column            | Type          | Constraints                 | Description                                                             |
| ----------------- | ------------- | --------------------------- | ----------------------------------------------------------------------- |
| `id`              | `UUID`        | PK                          |                                                                         |
| `institution_id`  | `UUID`        | FK → institutions, NOT NULL |                                                                         |
| `requested_by`    | `UUID`        | FK → users, NOT NULL        |                                                                         |
| `type`            | `ENUM`        | NOT NULL                    | `attendance_summary`, `proxy_audit`, `student_transcript`, `compliance` |
| `status`          | `ENUM`        | default `pending`           | `pending`, `processing`, `ready`, `failed`                              |
| `parameters`      | `JSONB`       | NOT NULL                    | `{ class_id, date_from, date_to }`                                      |
| `file_url`        | `TEXT`        | NULL                        | Signed download URL                                                     |
| `file_size_bytes` | `INTEGER`     | NULL                        |                                                                         |
| `expires_at`      | `TIMESTAMPTZ` | NULL                        | Download link expiry                                                    |
| `created_at`      | `TIMESTAMPTZ` | NOT NULL                    |                                                                         |
| `completed_at`    | `TIMESTAMPTZ` | NULL                        |                                                                         |

---

## Relationships Summary

| Parent                | Child                    | Relationship | Cascade  |
| --------------------- | ------------------------ | ------------ | -------- |
| `institutions`        | `users`                  | One-to-many  | RESTRICT |
| `users`               | `students`               | One-to-one   | CASCADE  |
| `users`               | `teachers`               | One-to-one   | CASCADE  |
| `teachers`            | `classes`                | One-to-many  | RESTRICT |
| `classes`             | `class_enrollments`      | One-to-many  | CASCADE  |
| `students`            | `class_enrollments`      | One-to-many  | CASCADE  |
| `classes`             | `attendance_sessions`    | One-to-many  | RESTRICT |
| `attendance_sessions` | `attendance_records`     | One-to-many  | RESTRICT |
| `attendance_sessions` | `bluetooth_sessions`     | One-to-one   | CASCADE  |
| `students`            | `attendance_records`     | One-to-many  | RESTRICT |
| `students`            | `devices`                | One-to-many  | CASCADE  |
| `students`            | `face_embeddings`        | One-to-one   | CASCADE  |
| `attendance_sessions` | `proxy_alerts`           | One-to-many  | CASCADE  |
| `classes`             | `assignments`            | One-to-many  | CASCADE  |
| `assignments`         | `assignment_submissions` | One-to-many  | CASCADE  |

---

## Row-Level Security Policies

```sql
-- Example: students can only read their own attendance records
CREATE POLICY "students_read_own_attendance"
ON attendance_records FOR SELECT
USING (
  student_id IN (
    SELECT id FROM students WHERE user_id = auth.uid()
  )
);

-- Teachers can read attendance for their classes
CREATE POLICY "teachers_read_class_attendance"
ON attendance_records FOR SELECT
USING (
  session_id IN (
    SELECT s.id FROM attendance_sessions s
    JOIN classes c ON c.id = s.class_id
    JOIN teachers t ON t.id = c.teacher_id
    WHERE t.user_id = auth.uid()
  )
);
```

---

## Migration Strategy

1. All schema changes via numbered migration files (`001_initial.sql`, `002_add_proxy_alerts.sql`)
2. Never modify existing migrations — always add new ones
3. Seed script runs after migrations in development only
4. Production migrations require review + staging verification

---

_Schema version tracked in `schema_migrations` table. Current version: `001` (planned)._
