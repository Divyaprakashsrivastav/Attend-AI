export type AssignmentStatus = "DRAFT" | "PUBLISHED" | "CLOSED";

export type AssignmentSubmissionStatus =
  "NOT_SUBMITTED" | "PROCESSING" | "ANALYZED" | "FLAGGED" | "FAILED";

export interface AssignmentAnalysis {
  ocr_text: string;
  ocr_confidence: number;
  similarity_score: number;
  duplicate_content: boolean;
  blank_page_count: number;
  missing_page_count: number;
  confidence: number;
  similarity_matches: Array<{
    submission_id: string;
    student_name: string;
    roll_number: string;
    score: number;
    exact_match: boolean;
  }>;
  blank_pages: number[];
  missing_pages: number[];
  extracted_page_numbers: number[];
  ai_report: string;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name: string;
  roll_number: string;
  status: AssignmentSubmissionStatus;
  attempt_count: number;
  original_filenames: string[];
  submitted_at: string;
  page_count: number;
  content_hash: string;
  submission_notes: string | null;
  analysis: AssignmentAnalysis | null;
}

export interface TeacherAssignment {
  id: string;
  course_id: string;
  class_name: string;
  class_code: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_at: string | null;
  status: AssignmentStatus;
  similarity_threshold: number;
  max_points: number | null;
  total_submissions: number;
  analyzed_submissions: number;
  flagged_submissions: number;
  created_at: string;
}

export interface StudentAssignment {
  id: string;
  course_id: string;
  class_name: string;
  class_code: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_at: string | null;
  status: AssignmentStatus;
  similarity_threshold: number;
  max_points: number | null;
  teacher_name: string;
  submission: AssignmentSubmission | null;
  can_resubmit: boolean;
  is_overdue: boolean;
}

export interface TeacherAssignmentListResponse {
  items: TeacherAssignment[];
}

export interface AssignmentSubmissionListResponse {
  assignment: TeacherAssignment;
  submissions: AssignmentSubmission[];
}

export interface StudentAssignmentListResponse {
  items: StudentAssignment[];
}

export interface AssignmentSubmitResponse {
  submission: AssignmentSubmission;
}

export interface AssignmentFormValues {
  course_id: string;
  title: string;
  description: string;
  instructions: string;
  due_at: string;
  status: AssignmentStatus;
  similarity_threshold: number;
  max_points: string;
}

export const DEFAULT_ASSIGNMENT_FORM: AssignmentFormValues = {
  course_id: "",
  title: "",
  description: "",
  instructions: "",
  due_at: "",
  status: "PUBLISHED",
  similarity_threshold: 0.9,
  max_points: "",
};
