# AttendAI — API Documentation

> **Version:** v1 (planned)  
> **Base URL:** `https://api.attendai.com/api/v1`  
> **Local:** `http://localhost:8000/api/v1`  
> **Format:** JSON  
> **Auth:** Bearer JWT (`Authorization: Bearer <access_token>`)

---

## Conventions

### Response envelope

All responses follow a consistent structure:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 150
  }
}
```

### Error response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": [{ "field": "email", "message": "Invalid email format" }]
  }
}
```

### HTTP status codes

| Code  | Meaning                                 |
| ----- | --------------------------------------- |
| `200` | Success                                 |
| `201` | Created                                 |
| `204` | No content (delete)                     |
| `400` | Bad request / validation error          |
| `401` | Unauthorized (missing or invalid token) |
| `403` | Forbidden (insufficient role)           |
| `404` | Resource not found                      |
| `409` | Conflict (duplicate record)             |
| `422` | Unprocessable entity                    |
| `429` | Rate limit exceeded                     |
| `500` | Internal server error                   |

### Pagination

List endpoints accept:

```
?page=1&page_size=20&sort=-created_at&filter[status]=active
```

---

## Authentication

### Register

```http
POST /auth/register
Content-Type: application/json
```

**Request:**

```json
{
  "email": "prof.smith@university.edu",
  "password": "SecurePass123!",
  "first_name": "Jane",
  "last_name": "Smith",
  "role": "teacher",
  "institution_slug": "state-university"
}
```

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "email": "prof.smith@university.edu",
      "role": "teacher",
      "institution_id": "inst-uuid-here"
    },
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
    "expires_in": 900
  }
}
```

---

### Login

```http
POST /auth/login
Content-Type: application/json
```

**Request:**

```json
{
  "email": "prof.smith@university.edu",
  "password": "SecurePass123!"
}
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "email": "prof.smith@university.edu",
      "role": "teacher",
      "first_name": "Jane",
      "last_name": "Smith"
    },
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
    "expires_in": 900
  }
}
```

---

### Refresh Token

```http
POST /auth/refresh
Content-Type: application/json
```

**Request:**

```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "expires_in": 900
  }
}
```

---

### Logout

```http
POST /auth/logout
Authorization: Bearer <access_token>
```

**Response `204`:** No content.

---

### Get Current User

```http
GET /auth/me
Authorization: Bearer <access_token>
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "prof.smith@university.edu",
    "role": "teacher",
    "first_name": "Jane",
    "last_name": "Smith",
    "institution": {
      "id": "inst-uuid",
      "name": "State University",
      "slug": "state-university"
    }
  }
}
```

---

## Students

### List Students

```http
GET /students?page=1&page_size=20&filter[department]=Computer Science
Authorization: Bearer <access_token>
```

**Roles:** `teacher`, `admin`

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": "student-uuid",
      "student_id": "STU-2024-001",
      "first_name": "Alex",
      "last_name": "Chen",
      "department": "Computer Science",
      "year": 2,
      "face_enrolled": true,
      "is_active": true
    }
  ],
  "meta": { "page": 1, "page_size": 20, "total": 142 }
}
```

---

### Create Student

```http
POST /students
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `admin`

**Request:**

```json
{
  "email": "alex.chen@student.university.edu",
  "first_name": "Alex",
  "last_name": "Chen",
  "student_id": "STU-2024-001",
  "department": "Computer Science",
  "year": 2
}
```

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "id": "student-uuid",
    "student_id": "STU-2024-001",
    "first_name": "Alex",
    "last_name": "Chen",
    "face_enrolled": false
  }
}
```

---

### Get Student

```http
GET /students/{student_id}
Authorization: Bearer <access_token>
```

---

### Update Student

```http
PUT /students/{student_id}
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**

```json
{
  "department": "Data Science",
  "year": 3
}
```

---

### Delete Student

```http
DELETE /students/{student_id}
Authorization: Bearer <access_token>
```

**Roles:** `admin`  
**Response `204`:** Soft delete.

---

## Teachers

### List Teachers

```http
GET /teachers?page=1&page_size=20
Authorization: Bearer <access_token>
```

**Roles:** `admin`

---

### Create Teacher

```http
POST /teachers
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**

```json
{
  "email": "jane.smith@university.edu",
  "first_name": "Jane",
  "last_name": "Smith",
  "employee_id": "EMP-0042",
  "department": "Computer Science",
  "title": "Associate Professor"
}
```

---

### Get Teacher

```http
GET /teachers/{teacher_id}
Authorization: Bearer <access_token>
```

---

## Attendance

### Start Session

```http
POST /attendance/sessions
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `teacher`

**Request:**

```json
{
  "class_id": "class-uuid",
  "duration_minutes": 15
}
```

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "id": "session-uuid",
    "class_id": "class-uuid",
    "status": "active",
    "started_at": "2026-07-02T09:00:00Z",
    "expires_at": "2026-07-02T09:15:00Z",
    "expected_count": 52,
    "present_count": 0,
    "ble_payload": {
      "session_id": "session-uuid",
      "nonce": "a3f8c2d1e9b7...",
      "expires_at": 1720008900,
      "signature": "hmac-sha256-hex..."
    }
  }
}
```

---

### End Session

```http
POST /attendance/sessions/{session_id}/end
Authorization: Bearer <access_token>
```

**Roles:** `teacher`

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "id": "session-uuid",
    "status": "closed",
    "ended_at": "2026-07-02T09:12:00Z",
    "present_count": 47,
    "absent_count": 5
  }
}
```

---

### Get Session

```http
GET /attendance/sessions/{session_id}
Authorization: Bearer <access_token>
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "id": "session-uuid",
    "status": "active",
    "class": { "id": "class-uuid", "name": "CS 101", "code": "CS101" },
    "present_count": 47,
    "expected_count": 52,
    "records": [
      {
        "student_id": "student-uuid",
        "name": "Alex Chen",
        "status": "present",
        "verified_at": "2026-07-02T09:02:00Z",
        "verification_method": "bluetooth+face",
        "face_confidence": 0.9782
      }
    ]
  }
}
```

---

### List Attendance Records

```http
GET /attendance/records?filter[student_id]=uuid&filter[date_from]=2026-07-01&filter[date_to]=2026-07-31
Authorization: Bearer <access_token>
```

---

### Manual Override

```http
POST /attendance/sessions/{session_id}/override
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `teacher`

**Request:**

```json
{
  "student_id": "student-uuid",
  "status": "excused",
  "notes": "Medical leave — documentation on file"
}
```

---

## Bluetooth

### Register Device

```http
POST /bluetooth/devices
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `student`

**Request:**

```json
{
  "device_name": "iPhone 15 Pro",
  "platform": "ios",
  "device_fingerprint": "sha256-hashed-device-id"
}
```

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "id": "device-uuid",
    "device_name": "iPhone 15 Pro",
    "platform": "ios",
    "is_trusted": false,
    "registered_at": "2026-07-02T08:00:00Z"
  }
}
```

---

### Check In (BLE + Face)

```http
POST /bluetooth/check-in
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `student`

**Request:**

```json
{
  "session_id": "session-uuid",
  "nonce": "a3f8c2d1e9b7...",
  "rssi": -62,
  "device_id": "device-uuid",
  "face_verification": {
    "confidence": 0.9782,
    "liveness_passed": true
  }
}
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "attendance_record_id": "record-uuid",
    "status": "present",
    "verification_method": "bluetooth+face",
    "verified_at": "2026-07-02T09:02:14Z"
  }
}
```

**Response `403` (proxy detected):**

```json
{
  "success": false,
  "error": {
    "code": "PROXY_DETECTED",
    "message": "Liveness check failed. Attendance not recorded.",
    "details": [{ "field": "liveness_passed", "message": "Must be true" }]
  }
}
```

---

### List Devices

```http
GET /bluetooth/devices
Authorization: Bearer <access_token>
```

**Roles:** `student` (own devices), `admin` (all institution devices)

---

## Analytics

### Overview

```http
GET /analytics/overview?filter[date_from]=2026-07-01&filter[date_to]=2026-07-31
Authorization: Bearer <access_token>
```

**Roles:** `teacher`, `admin`

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "total_sessions": 48,
    "average_attendance_rate": 0.904,
    "total_students": 142,
    "proxy_alerts_open": 3,
    "at_risk_students": 7,
    "trend": {
      "labels": ["Mon", "Tue", "Wed", "Thu", "Fri"],
      "attendance_rates": [0.92, 0.88, 0.91, 0.85, 0.94]
    }
  }
}
```

---

### Class Analytics

```http
GET /analytics/classes/{class_id}?filter[date_from]=2026-07-01
Authorization: Bearer <access_token>
```

---

### At-Risk Students

```http
GET /analytics/at-risk?threshold=0.75
Authorization: Bearer <access_token>
```

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "student_id": "student-uuid",
      "name": "James Wilson",
      "attendance_rate": 0.62,
      "sessions_attended": 8,
      "sessions_total": 13,
      "proxy_alerts": 2
    }
  ]
}
```

---

### Attendance Trends

```http
GET /analytics/trends?granularity=weekly&filter[class_id]=uuid
Authorization: Bearer <access_token>
```

---

## Assignments

### Create Assignment

```http
POST /assignments
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `teacher`

**Request:**

```json
{
  "class_id": "class-uuid",
  "title": "Week 3 — Data Structures Essay",
  "description": "Write a 500-word essay on binary trees.",
  "due_at": "2026-07-15T23:59:00Z",
  "similarity_threshold": 0.9
}
```

---

### Submit Assignment

```http
POST /assignments/{assignment_id}/submit
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `student`

**Request:**

```json
{
  "content": "Binary trees are hierarchical data structures..."
}
```

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "id": "submission-uuid",
    "submitted_at": "2026-07-14T18:30:00Z",
    "similarity_flags": []
  }
}
```

---

### Get Similarity Report

```http
GET /assignments/{assignment_id}/similarity-report
Authorization: Bearer <access_token>
```

**Roles:** `teacher`

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "assignment_id": "assignment-uuid",
    "flagged_pairs": [
      {
        "submission_a": { "student": "Alex Chen", "id": "sub-uuid-1" },
        "submission_b": { "student": "James Wilson", "id": "sub-uuid-2" },
        "similarity_score": 0.94,
        "status": "pending_review"
      }
    ]
  }
}
```

---

## Proxy Detection

### List Proxy Alerts

```http
GET /proxy-alerts?filter[status]=open&filter[session_id]=uuid
Authorization: Bearer <access_token>
```

**Roles:** `teacher`, `admin`

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": "alert-uuid",
      "session_id": "session-uuid",
      "student": { "id": "student-uuid", "name": "James Wilson" },
      "alert_type": "liveness_fail",
      "severity": "high",
      "confidence": 0.97,
      "status": "open",
      "created_at": "2026-07-02T09:05:00Z"
    }
  ]
}
```

---

### Review Proxy Alert

```http
POST /proxy-alerts/{alert_id}/review
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Roles:** `teacher`, `admin`

**Request:**

```json
{
  "status": "confirmed",
  "notes": "Student admitted to proxy attempt"
}
```

---

## Reports

### Generate Report

```http
POST /reports
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**

```json
{
  "type": "attendance_summary",
  "parameters": {
    "class_id": "class-uuid",
    "date_from": "2026-06-01",
    "date_to": "2026-07-01",
    "format": "pdf"
  }
}
```

**Response `202`:**

```json
{
  "success": true,
  "data": {
    "id": "report-uuid",
    "status": "processing",
    "estimated_ready_at": "2026-07-02T09:01:00Z"
  }
}
```

---

### Download Report

```http
GET /reports/{report_id}/download
Authorization: Bearer <access_token>
```

**Response `200`:** Binary file stream with `Content-Disposition: attachment`.

---

## Rate Limits

| Endpoint group    | Limit                 |
| ----------------- | --------------------- |
| Authentication    | 10 req/min per IP     |
| Check-in          | 5 req/min per student |
| General API       | 100 req/min per user  |
| Report generation | 5 req/hour per user   |

Rate limit headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1720008900
```

---

## Webhooks (Future)

```http
POST /webhooks
```

Events: `attendance.verified`, `proxy.detected`, `session.closed`, `report.ready`

---

_OpenAPI 3.1 spec auto-generated at `/docs` when FastAPI backend is running._
