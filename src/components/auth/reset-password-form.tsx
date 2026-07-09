"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthAlert, AuthSubmitButton } from "@/components/auth/auth-alert";
import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_ROUTES } from "@/constants/auth";
import { AuthSubmitError, useAuthSubmit } from "@/hooks/use-auth-submit";
import { ApiError } from "@/lib/api/errors";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/validations/auth";
import { useAuth } from "@/providers/auth-provider";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { resetPassword } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const { state, errorMessage, submit } = useAuthSubmit({
    onSuccess: () => router.push(AUTH_ROUTES.login),
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const password = watch("password");

  if (!token) {
    return (
      <AuthGlassCard>
        <AuthAlert
          variant="error"
          message="Invalid or missing reset token. Request a new password reset link."
        />
        <Link
          href={AUTH_ROUTES.forgotPassword}
          className="mt-4 block text-center text-sm text-muted-foreground hover:text-foreground"
        >
          Request reset link
        </Link>
      </AuthGlassCard>
    );
  }

  const onSubmit = handleSubmit(async (data) => {
    await submit(async () => {
      try {
        await resetPassword(token, data.password);
      } catch (err) {
        if (err instanceof ApiError) {
          throw new AuthSubmitError(err.message);
        }
        throw err;
      }
    });
  });

  if (state === "success") {
    return (
      <AuthGlassCard>
        <div className="space-y-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/10">
            <KeyRound className="size-7 text-emerald-400" />
          </div>
          <AuthAlert
            variant="success"
            message="Password updated successfully. Redirecting to login..."
          />
        </div>
      </AuthGlassCard>
    );
  }

  return (
    <AuthGlassCard>
      <form onSubmit={onSubmit} className="space-y-5">
        {state === "error" && errorMessage && (
          <AuthAlert variant="error" message={errorMessage} />
        )}

        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              className="pr-10"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
              aria-label="Toggle password visibility"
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
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Confirm new password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <AuthSubmitButton isLoading={state === "loading"}>
          Reset password
        </AuthSubmitButton>

        <Link
          href={AUTH_ROUTES.login}
          className="block text-center text-sm text-muted-foreground hover:text-foreground"
        >
          Back to login
        </Link>
      </form>
    </AuthGlassCard>
  );
}
