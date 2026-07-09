"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthAlert, AuthSubmitButton } from "@/components/auth/auth-alert";
import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_ROUTES } from "@/constants/auth";
import { AuthSubmitError, useAuthSubmit } from "@/hooks/use-auth-submit";
import { ApiError } from "@/lib/api/errors";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/validations/auth";
import { useAuth } from "@/providers/auth-provider";

export function ForgotPasswordForm() {
  const { forgotPassword } = useAuth();
  const { state, submit } = useAuthSubmit();

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (data) => {
    await submit(async () => {
      try {
        const resetUrl = await forgotPassword(data.email);
        if (resetUrl) {
          toast.message("Development reset link", {
            description: resetUrl,
            duration: 10000,
          });
        }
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
            <Mail className="size-7 text-emerald-400" />
          </div>
          <AuthAlert
            variant="success"
            message={`If an account exists for ${getValues("email")}, a reset link has been sent.`}
          />
          <Link
            href={AUTH_ROUTES.login}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to login
          </Link>
        </div>
      </AuthGlassCard>
    );
  }

  return (
    <AuthGlassCard>
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@university.edu"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <AuthSubmitButton isLoading={state === "loading"}>
          Send reset link
        </AuthSubmitButton>

        <Link
          href={AUTH_ROUTES.login}
          className="flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to login
        </Link>
      </form>
    </AuthGlassCard>
  );
}
