"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";

import { PageContainer } from "@/components/common/page-container";
import { Button } from "@/components/ui/button";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageContainer className="flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-7" aria-hidden />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Something went wrong
        </h1>
        <p className="max-w-md text-muted-foreground">
          An unexpected error occurred. Please try again or contact support if
          the problem persists.
        </p>
      </div>
      <Button onClick={reset} variant="outline">
        Try again
      </Button>
    </PageContainer>
  );
}
