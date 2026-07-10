import type { AuthUser, UserRole } from "@/types/auth";

export type { AuthUser, UserRole } from "@/types/auth";

export function getFullName(
  user: Pick<AuthUser, "first_name" | "last_name">,
): string {
  return `${user.first_name} ${user.last_name}`;
}

export function getPrimaryRole(roles: UserRole[]): UserRole {
  if (roles.includes("admin")) {
    return "admin";
  }
  if (roles.includes("teacher")) {
    return "teacher";
  }
  return "student";
}

export function userToResponse(user: AuthUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    full_name: user.full_name || getFullName(user),
    institution_id: user.institution_id,
    institution_name: user.institution_name,
    roles: [...user.roles],
    primary_role: user.primary_role || getPrimaryRole(user.roles),
    status: user.status,
    avatar_url: user.avatar_url ?? null,
    roll_number: user.roll_number ?? null,
    employee_id: user.employee_id ?? null,
    semester: user.semester ?? null,
    section: user.section ?? null,
    title: user.title ?? null,
    department: user.department ?? null,
    batch: user.batch ?? null,
    phone: user.phone ?? null,
    onboarding_completed: user.onboarding_completed ?? false,
    profile_completed: user.profile_completed ?? false,
    face_registered: user.face_registered ?? false,
    device_registered: user.device_registered ?? false,
  };
}

function isUserRole(slug: string): slug is UserRole {
  return slug === "admin" || slug === "teacher" || slug === "student";
}

export function parseUserRoles(slugs: string[]): UserRole[] {
  return slugs.filter(isUserRole);
}
