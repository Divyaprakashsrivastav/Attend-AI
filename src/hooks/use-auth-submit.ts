"use client";

import { useCallback, useState } from "react";

export type SubmitState = "idle" | "loading" | "success" | "error";

export class AuthSubmitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthSubmitError";
  }
}

interface UseAuthSubmitOptions {
  onSuccess?: () => void;
}

export function useAuthSubmit(options: UseAuthSubmitOptions = {}) {
  const { onSuccess } = options;
  const [state, setState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = useCallback(
    async (action: () => void | Promise<void>) => {
      setState("loading");
      setErrorMessage(null);

      try {
        await action();
        setState("success");
        onSuccess?.();
      } catch (err) {
        setState("error");
        if (err instanceof AuthSubmitError) {
          setErrorMessage(err.message);
        }
      }
    },
    [onSuccess],
  );

  const reset = useCallback(() => {
    setState("idle");
    setErrorMessage(null);
  }, []);

  return { state, errorMessage, submit, reset, setErrorMessage };
}
