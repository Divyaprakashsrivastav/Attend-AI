export type UserRole = "admin" | "teacher" | "student";

export interface AuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  institution_id: string;
  institution_name: string;
  roles: UserRole[];
  primary_role: UserRole;
  status: string;
  avatar_url?: string | null;
  roll_number?: string | null;
  employee_id?: string | null;
  semester?: number | null;
  section?: string | null;
  title?: string | null;
  department?: string | null;
  batch?: string | null;
  phone?: string | null;
  onboarding_completed?: boolean;
  profile_completed?: boolean;
  face_registered?: boolean;
  device_registered?: boolean;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
}

export interface AuthResponse extends AuthTokens {
  user: AuthUser;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
  detail?: string | { msg: string }[];
}
