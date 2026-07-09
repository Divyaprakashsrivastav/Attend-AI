import type { AuthUser, UserRole } from "@/types/auth";

export function getUserInitials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || "?";
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Admin";
    case "teacher":
      return "Teacher";
    case "student":
      return "Student";
    default:
      return role;
  }
}

export interface UserProfileView {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  institutionName: string;
  primaryRole: UserRole;
  roleLabel: string;
  avatarUrl: string | null;
  rollNumber: string | null;
  employeeId: string | null;
  semester: number | null;
  section: string | null;
  title: string | null;
  department: string | null;
  status: string;
  onboardingCompleted: boolean;
  profileCompleted: boolean;
  faceRegistered: boolean;
  deviceRegistered: boolean;
  batch: string | null;
  phone: string | null;
}

export function toUserProfileView(user: AuthUser): UserProfileView {
  return {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    fullName: user.full_name,
    initials: getUserInitials(user.first_name, user.last_name),
    institutionName: user.institution_name,
    primaryRole: user.primary_role,
    roleLabel: formatRoleLabel(user.primary_role),
    avatarUrl: user.avatar_url ?? null,
    rollNumber: user.roll_number ?? null,
    employeeId: user.employee_id ?? null,
    semester: user.semester ?? null,
    section: user.section ?? null,
    title: user.title ?? null,
    department: user.department ?? null,
    status: user.status,
    onboardingCompleted: user.onboarding_completed ?? false,
    profileCompleted: user.profile_completed ?? false,
    faceRegistered: user.face_registered ?? false,
    deviceRegistered: user.device_registered ?? false,
    batch: user.batch ?? null,
    phone: user.phone ?? null,
  };
}

export function getStudentIdentifier(profile: UserProfileView): string | null {
  return profile.rollNumber;
}

export function getTeacherIdentifier(profile: UserProfileView): string | null {
  return profile.employeeId;
}
