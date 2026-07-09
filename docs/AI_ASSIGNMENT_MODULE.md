# AI Assignment Module

## Overview

The AI Assignment module lets teachers publish class assignments and lets enrolled students upload PDF/image submissions for offline OCR and academic-integrity analysis.

The backend stores:

- `Assignment`
- `AssignmentSubmission`
- `AssignmentAnalysis`

Uploaded files are stored on disk under `backend/data/assignment_uploads` by default and analyzed locally with:

- `PyMuPDF` for PDF page rendering
- `RapidOCR` + `ONNX Runtime` for OCR

## Analysis Pipeline

For each submission the backend:

1. Stores uploaded files to the assignment upload directory.
2. Renders PDF pages to images where needed.
3. Extracts text from each page using OCR.
4. Detects likely blank pages using image brightness / variance heuristics.
5. Detects likely missing pages using OCR page-number heuristics.
6. Recomputes similarity across all analyzed submissions for that assignment.
7. Flags submissions when duplicate content, blank pages, or missing pages are detected.
8. Generates a human-readable AI review report.

## Endpoints

### Teacher

#### `GET /api/v1/assignments`

Returns the teacher's assignment list with submission counters.

#### `POST /api/v1/assignments`

Creates an assignment.

Request body:

```json
{
  "course_id": "uuid",
  "title": "Handwritten Tree Notes",
  "description": "Upload your handwritten binary-tree notes.",
  "instructions": "Scan all pages clearly.",
  "due_at": "2026-07-20T17:00:00Z",
  "status": "PUBLISHED",
  "similarity_threshold": 0.75,
  "max_points": 100
}
```

#### `PUT /api/v1/assignments/{assignment_id}`

Updates assignment metadata. The class is intentionally fixed after creation.

#### `DELETE /api/v1/assignments/{assignment_id}`

Deletes the assignment and cascades submission/analysis data. Stored upload directories are also removed.

#### `GET /api/v1/assignments/{assignment_id}/submissions`

Returns the teacher review dashboard payload:

- assignment summary
- student submissions
- OCR text preview
- similarity matches
- blank page counts
- missing page counts
- AI report

### Student

#### `GET /api/v1/assignments/student`

Returns published/closed assignments for classes the student is enrolled in, along with the student's latest submission status.

#### `POST /api/v1/assignments/{assignment_id}/submit`

Multipart upload endpoint for PDF/image submissions.

Form fields:

- `files`: one or more PDF/image files
- `notes`: optional submission note

Response includes:

- submission status
- OCR text
- similarity score
- confidence
- AI report

## Status Values

### Assignment status

- `DRAFT`
- `PUBLISHED`
- `CLOSED`

### Submission status

- `PROCESSING`
- `ANALYZED`
- `FLAGGED`
- `FAILED`

## Environment Settings

Optional backend settings:

- `ASSIGNMENT_UPLOAD_DIR`
- `ASSIGNMENT_MAX_FILES`
- `ASSIGNMENT_MAX_FILE_MB`

## Verification Script

Use `backend/scripts/test_assignment_flow.py` to run a focused integration flow covering:

- teacher login
- class lookup/creation
- student registration + enrollment
- assignment creation
- student upload
- teacher submission review
