"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthAlert, AuthSubmitButton } from "@/components/auth/auth-alert";
import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { SocialLoginButtons } from "@/components/auth/social-login-buttons";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AUTH_ROUTES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { ApiError, getRegisterFieldFromErrorCode } from "@/lib/api/errors";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/lib/validations/auth";
import { useAuth } from "@/providers/auth-provider";

export function RegisterForm() {
  const { register: registerUser, redirectForUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      role: "student",
      institution: "",
      rollNumber: "",
      employeeId: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const password = watch("password");
  const acceptTerms = watch("acceptTerms");
  const role = watch("role");

  const onSubmit = handleSubmit(async (data) => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const user = await registerUser({
        email: data.email,
        password: data.password,
        first_name: data.firstName,
        last_name: data.lastName,
        role: data.role,
        institution_name: data.institution,
        roll_number:
          data.role === "student" ? data.rollNumber?.trim() : undefined,
        employee_id:
          data.role === "teacher" ? data.employeeId?.trim() : undefined,
      });

      redirectForUser(user);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Registration failed. Please try again.";

      setFormError(message);
      toast.error(message);

      if (err instanceof ApiError) {
        const field = getRegisterFieldFromErrorCode(err.code);
        if (field) {
          setError(field, { message });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <AuthGlassCard>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && !Object.keys(errors).length && (
          <AuthAlert variant="error" message={formError} />
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName"
              placeholder="Alex"
              autoComplete="given-name"
              aria-invalid={!!errors.firstName}
              disabled={isSubmitting}
              {...register("firstName")}
            />
            {errors.firstName && (
              <p className="text-xs text-destructive">
                {errors.firstName.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Last name</Label>
            <Input
              id="lastName"
              placeholder="Chen"
              autoComplete="family-name"
              aria-invalid={!!errors.lastName}
              disabled={isSubmitting}
              {...register("lastName")}
            />
            {errors.lastName && (
              <p className="text-xs text-destructive">
                {errors.lastName.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@university.edu"
            autoComplete="email"
            aria-invalid={!!errors.email}
            disabled={isSubmitting}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="role">I am a</Label>
            <Select
              value={role}
              disabled={isSubmitting}
              onValueChange={(val) => {
                setValue("role", val as RegisterFormValues["role"], {
                  shouldValidate: true,
                });
                if (val === "student") {
                  setValue("employeeId", "");
                } else {
                  setValue("rollNumber", "");
                }
              }}
            >
              <SelectTrigger id="role">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="teacher">Teacher</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="institution">Institution</Label>
            <Input
              id="institution"
              placeholder="State University"
              aria-invalid={!!errors.institution}
              disabled={isSubmitting}
              {...register("institution")}
            />
            {errors.institution && (
              <p className="text-xs text-destructive">
                {errors.institution.message}
              </p>
            )}
          </div>
        </div>

        {role === "student" ? (
          <div className="space-y-2">
            <Label htmlFor="rollNumber">Roll number</Label>
            <Input
              id="rollNumber"
              placeholder="CS2024001"
              aria-invalid={!!errors.rollNumber}
              disabled={isSubmitting}
              {...register("rollNumber")}
            />
            {errors.rollNumber && (
              <p className="text-xs text-destructive">
                {errors.rollNumber.message}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="employeeId">Employee ID</Label>
            <Input
              id="employeeId"
              placeholder="TCH-1042"
              aria-invalid={!!errors.employeeId}
              disabled={isSubmitting}
              {...register("employeeId")}
            />
            {errors.employeeId && (
              <p className="text-xs text-destructive">
                {errors.employeeId.message}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              autoComplete="new-password"
              className="pr-10"
              aria-invalid={!!errors.password}
              disabled={isSubmitting}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
              aria-label="Toggle password visibility"
              disabled={isSubmitting}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          <PasswordStrengthMeter password={password} />
          {errors.password && (
            <p className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            disabled={isSubmitting}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            id="acceptTerms"
            checked={acceptTerms}
            disabled={isSubmitting}
            onCheckedChange={(checked) =>
              setValue("acceptTerms", checked === true, {
                shouldValidate: true,
              })
            }
          />
          <Label
            htmlFor="acceptTerms"
            className="cursor-pointer text-sm font-normal leading-relaxed text-muted-foreground"
          >
            I agree to the{" "}
            <Link href="#" className="text-foreground hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="#" className="text-foreground hover:underline">
              Privacy Policy
            </Link>
          </Label>
        </div>
        {errors.acceptTerms && (
          <p className="text-xs text-destructive">
            {errors.acceptTerms.message}
          </p>
        )}

        <AuthSubmitButton isLoading={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </AuthSubmitButton>

        <p className="text-center text-xs text-muted-foreground">
          After registration you&apos;ll be sent to{" "}
          {role === "student" ? ROUTES.studentDashboard : ROUTES.dashboard}.
        </p>

        <SocialLoginButtons />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={AUTH_ROUTES.login}
            className="font-medium text-foreground hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthGlassCard>
  );
}
