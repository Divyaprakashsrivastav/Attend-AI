"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { AuthAlert, AuthSubmitButton } from "@/components/auth/auth-alert";
import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { SocialLoginButtons } from "@/components/auth/social-login-buttons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_ROUTES, DEMO_CREDENTIALS } from "@/constants/auth";
import { AuthSubmitError, useAuthSubmit } from "@/hooks/use-auth-submit";
import { ApiError } from "@/lib/api/errors";
import {
  loginSchema,
  type AuthRole,
  type LoginFormValues,
} from "@/lib/validations/auth";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";

interface LoginFormProps {
  role: AuthRole;
}

export function LoginForm({ role }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, redirectForUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const { state, errorMessage, submit } = useAuthSubmit();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  const fillDemoCredentials = () => {
    const email =
      role === "student"
        ? DEMO_CREDENTIALS.studentEmail
        : DEMO_CREDENTIALS.email;
    setValue("email", email, { shouldValidate: true });
    setValue("password", DEMO_CREDENTIALS.password, { shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (data) => {
    await submit(async () => {
      try {
        const user = await login(data.email, data.password);

        if (role === "student" && !user.roles.includes("student")) {
          throw new AuthSubmitError(
            "This account is not registered as a student. Try teacher login instead.",
          );
        }
        if (
          role === "teacher" &&
          !user.roles.includes("teacher") &&
          !user.roles.includes("admin")
        ) {
          throw new AuthSubmitError(
            "This account is not registered as a teacher. Try student login instead.",
          );
        }

        const nextPath = searchParams.get("next");
        if (
          nextPath &&
          nextPath.startsWith("/") &&
          !nextPath.startsWith("//")
        ) {
          router.replace(nextPath);
          return;
        }
        redirectForUser(user);
      } catch (err) {
        if (err instanceof ApiError) {
          throw new AuthSubmitError(err.message);
        }
        if (err instanceof Error) {
          throw new AuthSubmitError(err.message);
        }
        throw new AuthSubmitError("Something went wrong. Please try again.");
      }
    });
  });

  return (
    <AuthGlassCard>
      <form onSubmit={onSubmit} className="space-y-5">
        {state === "error" && errorMessage && (
          <AuthAlert variant="error" message={errorMessage} />
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder={`${role}@university.edu`}
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href={AUTH_ROUTES.forgotPassword}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              className="pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <Controller
          name="rememberMe"
          control={control}
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <Checkbox
                id="rememberMe"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
              <Label
                htmlFor="rememberMe"
                className="cursor-pointer text-sm font-normal text-muted-foreground"
              >
                Remember me for 30 days
              </Label>
            </div>
          )}
        />

        <AuthSubmitButton isLoading={state === "loading"}>
          Sign in as {role}
        </AuthSubmitButton>

        <SocialLoginButtons />

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href={AUTH_ROUTES.register}
            className="font-medium text-foreground hover:underline"
          >
            Create account
          </Link>
        </p>

        <div
          className={cn(
            "space-y-3 rounded-lg border border-white/10 bg-white/5 p-3 text-center text-xs text-muted-foreground",
          )}
        >
          <p>
            Demo ({role}): use Fill demo credentials — password{" "}
            <span className="font-mono text-foreground">
              {DEMO_CREDENTIALS.password}
            </span>
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={fillDemoCredentials}
          >
            Fill demo credentials
          </Button>
        </div>
      </form>
    </AuthGlassCard>
  );
}
