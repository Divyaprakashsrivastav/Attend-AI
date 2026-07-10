import { v4 as uuidv4 } from "uuid";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { serverConfig } from "@/server/config";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors";
import {
  createAccessToken,
  createRefreshTokenJwt,
  decodeToken,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@/server/auth/security";
import type { AuthUser } from "@/server/auth/types";
import {
  getFullName,
  getPrimaryRole,
  parseUserRoles,
} from "@/server/auth/types";
import { slugify } from "@/server/utils/slugify";

export type RoleSlug = "student" | "teacher" | "admin";

const USER_STATUS_ACTIVE = "ACTIVE";

type UserWithRelations = Prisma.UserGetPayload<{
  include: {
    institution: true;
    userRoles: { include: { role: true } };
    student: { include: { registeredDevices: true } };
    teacher: true;
  };
}>;

function asUtc(value: Date): Date {
  return new Date(value.getTime());
}

function isPasswordResetValid(record: {
  usedAt: Date | null;
  expiresAt: Date;
}): boolean {
  return record.usedAt === null && record.expiresAt > new Date();
}

export class AuthService {
  async register(params: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: RoleSlug;
    institution_name: string;
    roll_number?: string | null;
    employee_id?: string | null;
    department?: string | null;
    semester?: number | null;
    section?: string | null;
    user_agent?: string | null;
    ip_address?: string | null;
  }): Promise<[AuthUser, string, string]> {
    const normalizedEmail = params.email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      throw new ConflictError(
        "An account with this email already exists",
        "duplicate_email",
      );
    }

    const institutionId = await this.getOrCreateInstitution(
      params.institution_name.trim(),
    );

    if (params.role === "student") {
      const rollNumber = params.roll_number?.trim();
      if (!rollNumber) {
        throw new ValidationError(
          "Roll number is required for student registration",
        );
      }
      if (await this.studentRollExists(institutionId, rollNumber)) {
        throw new ConflictError(
          "This roll number is already registered at this institution",
          "duplicate_roll_number",
        );
      }
    } else if (params.role === "teacher") {
      const employeeId = params.employee_id?.trim();
      if (!employeeId) {
        throw new ValidationError(
          "Employee ID is required for teacher registration",
        );
      }
      if (await this.teacherEmployeeExists(institutionId, employeeId)) {
        throw new ConflictError(
          "This employee ID is already registered at this institution",
          "duplicate_employee_id",
        );
      }
    }

    const passwordHash = hashPassword(params.password);

    let userId: string;
    try {
      userId = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            institutionId,
            email: normalizedEmail,
            passwordHash,
            firstName: params.first_name.trim(),
            lastName: params.last_name.trim(),
            status: USER_STATUS_ACTIVE,
            emailVerifiedAt: new Date(),
          },
        });

        const roleId = await this.getRoleId(tx, institutionId, params.role);
        if (!roleId) {
          throw new ValidationError(
            `Role ${params.role} not found for institution`,
          );
        }

        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId,
          },
        });

        if (params.role === "student") {
          const rollNumber = (
            params.roll_number ?? `STU-${uuidv4().slice(0, 8).toUpperCase()}`
          )
            .trim()
            .toUpperCase();

          await tx.student.create({
            data: {
              userId: user.id,
              institutionId,
              rollNumber,
              department: params.department?.trim() || null,
              semester: params.semester ?? null,
              section: params.section?.trim().toUpperCase() || null,
            },
          });
        } else if (params.role === "teacher") {
          const employeeId = (
            params.employee_id ?? `TCH-${uuidv4().slice(0, 8).toUpperCase()}`
          )
            .trim()
            .toUpperCase();

          await tx.teacher.create({
            data: {
              userId: user.id,
              institutionId,
              employeeId,
            },
          });
        }

        return user.id;
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new ValidationError(error.message);
      }
      throw error;
    }

    const authUser = await this.getAuthUser(userId);
    if (!authUser) {
      throw new NotFoundError("User could not be loaded after registration");
    }

    const [accessToken, refreshToken] = await this.issueTokenPair(authUser, {
      userAgent: params.user_agent,
      ipAddress: params.ip_address,
    });

    return [authUser, accessToken, refreshToken];
  }

  async login(params: {
    email: string;
    password: string;
    user_agent?: string | null;
    ip_address?: string | null;
  }): Promise<[AuthUser, string, string]> {
    const user = await prisma.user.findUnique({
      where: { email: params.email.toLowerCase().trim() },
    });

    if (!user || !verifyPassword(params.password, user.passwordHash)) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.status !== USER_STATUS_ACTIVE) {
      throw new UnauthorizedError("Account is not active");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser = await this.getAuthUser(user.id);
    if (!authUser) {
      throw new NotFoundError("User not found");
    }

    const [accessToken, refreshToken] = await this.issueTokenPair(authUser, {
      userAgent: params.user_agent,
      ipAddress: params.ip_address,
    });

    return [authUser, accessToken, refreshToken];
  }

  async refresh(params: {
    refresh_token: string;
    user_agent?: string | null;
    ip_address?: string | null;
  }): Promise<[AuthUser, string, string]> {
    let payload;
    try {
      payload = decodeToken(params.refresh_token);
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }

    if (payload.type !== "refresh") {
      throw new UnauthorizedError("Invalid token type");
    }

    const jti = payload.jti;
    const userId = payload.sub;
    if (
      !jti ||
      !userId ||
      typeof jti !== "string" ||
      typeof userId !== "string"
    ) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { jti },
    });

    if (!stored || stored.revokedAt !== null) {
      throw new UnauthorizedError("Refresh token revoked");
    }
    if (asUtc(stored.expiresAt) < new Date()) {
      throw new UnauthorizedError("Refresh token expired");
    }
    if (stored.userId !== userId) {
      throw new UnauthorizedError("Refresh token mismatch");
    }

    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const authUser = await this.getAuthUser(userId);
    if (!authUser || authUser.status !== USER_STATUS_ACTIVE) {
      throw new UnauthorizedError("User not found or inactive");
    }

    const [accessToken, newRefresh] = await this.issueTokenPair(authUser, {
      userAgent: params.user_agent,
      ipAddress: params.ip_address,
    });

    return [authUser, accessToken, newRefresh];
  }

  async logout(refreshToken: string | null | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    let payload;
    try {
      payload = decodeToken(refreshToken);
    } catch {
      return;
    }

    const jti = payload.jti;
    if (!jti || typeof jti !== "string") {
      return;
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { jti },
    });

    if (stored && stored.revokedAt === null) {
      await prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });
    }
  }

  async forgotPassword(email: string): Promise<string | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      return null;
    }

    const rawToken = generateOpaqueToken();
    const expiresAt = new Date(
      Date.now() + serverConfig.passwordResetExpireHours * 60 * 60 * 1000,
    );

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt,
      },
    });

    const resetUrl = `${serverConfig.frontendUrl.replace(/\/$/, "")}/reset-password?token=${rawToken}`;

    if (!serverConfig.isProduction) {
      return resetUrl;
    }

    return null;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = hashToken(token);
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || !isPasswordResetValid(resetRecord)) {
      throw new UnauthorizedError("Invalid or expired reset token");
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash: hashPassword(newPassword) },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      prisma.refreshToken.updateMany({
        where: {
          userId: resetRecord.userId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async getCurrentUser(userId: string): Promise<AuthUser> {
    const authUser = await this.getAuthUser(userId);
    if (!authUser) {
      throw new NotFoundError("User not found");
    }
    if (authUser.status !== USER_STATUS_ACTIVE) {
      throw new UnauthorizedError("Account is not active");
    }
    return authUser;
  }

  private async issueTokenPair(
    authUser: AuthUser,
    meta: { userAgent?: string | null; ipAddress?: string | null },
  ): Promise<[string, string]> {
    const accessToken = createAccessToken(authUser.id, {
      email: authUser.email,
      roles: [...authUser.roles],
      institution_id: authUser.institution_id,
    });

    const [refreshToken, jti, expiresAt] = createRefreshTokenJwt(authUser.id);

    await prisma.refreshToken.create({
      data: {
        userId: authUser.id,
        tokenHash: hashToken(refreshToken),
        jti,
        expiresAt,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
      },
    });

    return [accessToken, refreshToken];
  }

  private async getAuthUser(userId: string): Promise<AuthUser | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        institution: true,
        userRoles: { include: { role: true } },
        student: { include: { registeredDevices: true } },
        teacher: true,
      },
    });

    if (!user) {
      return null;
    }

    return this.toAuthUser(user);
  }

  private toAuthUser(user: UserWithRelations): AuthUser {
    const roles = parseUserRoles(
      user.userRoles.map((userRole) => userRole.role.slug),
    );

    let rollNumber: string | null = null;
    let employeeId: string | null = null;
    let semester: number | null = null;
    let section: string | null = null;
    let title: string | null = null;
    let department: string | null = null;
    let batch: string | null = null;
    let onboardingCompleted = false;
    let profileCompleted = false;
    let faceRegistered = false;
    let deviceRegistered = false;

    if (user.student) {
      rollNumber = user.student.rollNumber;
      semester = user.student.semester;
      section = user.student.section;
      department = user.student.department;
      batch = user.student.batch;
      onboardingCompleted = user.student.onboardingCompleted;
      profileCompleted = user.student.profileCompleted;
      faceRegistered = user.student.faceRegistered;
      deviceRegistered = user.student.registeredDevices.some(
        (device) => device.isActive,
      );
    } else if (user.teacher) {
      employeeId = user.teacher.employeeId;
      title = user.teacher.title;
    }

    return {
      id: user.id,
      email: user.email,
      first_name: user.firstName,
      last_name: user.lastName,
      full_name: getFullName({
        first_name: user.firstName,
        last_name: user.lastName,
      }),
      institution_id: user.institutionId,
      institution_name: user.institution?.name ?? "",
      roles,
      primary_role: getPrimaryRole(roles),
      status: user.status,
      avatar_url: user.avatarUrl,
      roll_number: rollNumber,
      employee_id: employeeId,
      semester,
      section,
      title,
      department,
      batch,
      phone: user.phone,
      onboarding_completed: onboardingCompleted,
      profile_completed: profileCompleted,
      face_registered: faceRegistered,
      device_registered: deviceRegistered,
    };
  }

  private async getOrCreateInstitution(name: string): Promise<string> {
    const slug = slugify(name);
    const existing = await prisma.institution.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (existing) {
      return existing.id;
    }

    const institution = await prisma.institution.create({
      data: {
        name,
        slug,
        type: "UNIVERSITY",
      },
    });

    await this.ensureSystemRoles(institution.id);
    return institution.id;
  }

  private async ensureSystemRoles(
    institutionId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<void> {
    const defaults: Array<{
      name: string;
      slug: RoleSlug;
      description: string;
    }> = [
      {
        name: "Admin",
        slug: "admin",
        description: "Institution administrator",
      },
      { name: "Teacher", slug: "teacher", description: "Teacher / instructor" },
      { name: "Student", slug: "student", description: "Student" },
    ];

    for (const role of defaults) {
      const existing = await tx.role.findFirst({
        where: {
          institutionId,
          slug: role.slug,
        },
        select: { id: true },
      });

      if (existing) {
        continue;
      }

      await tx.role.create({
        data: {
          institutionId,
          name: role.name,
          slug: role.slug,
          description: role.description,
          isSystem: true,
        },
      });
    }
  }

  private async getRoleId(
    tx: Prisma.TransactionClient,
    institutionId: string,
    slug: RoleSlug,
  ): Promise<string | null> {
    await this.ensureSystemRoles(institutionId, tx);

    const role = await tx.role.findFirst({
      where: {
        institutionId,
        slug,
      },
      select: { id: true },
    });

    return role?.id ?? null;
  }

  private async studentRollExists(
    institutionId: string,
    rollNumber: string,
  ): Promise<boolean> {
    const student = await prisma.student.findFirst({
      where: {
        institutionId,
        rollNumber: rollNumber.trim().toUpperCase(),
      },
      select: { id: true },
    });

    return student !== null;
  }

  private async teacherEmployeeExists(
    institutionId: string,
    employeeId: string,
  ): Promise<boolean> {
    const teacher = await prisma.teacher.findFirst({
      where: {
        institutionId,
        employeeId: employeeId.trim().toUpperCase(),
      },
      select: { id: true },
    });

    return teacher !== null;
  }
}

export const authService = new AuthService();
