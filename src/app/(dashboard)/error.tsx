"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
        <AlertTriangle className="size-7 text-red-400" />
      </div>
      <h1 className="text-xl font-semibold">Dashboard failed to load</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Something went wrong rendering this page. Try refreshing or restarting
        the dev server with{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
          npm run dev:clean
        </code>
        .
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
