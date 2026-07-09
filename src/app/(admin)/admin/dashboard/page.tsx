import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

export default function AdminDashboardPage() {
  return (
    <main className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-6 p-8">
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">
          Administration
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          AttendAI Admin
        </h1>
        <p className="text-muted-foreground">
          Institution-wide settings, user management, and system configuration
          will live here.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link href={ROUTES.dashboard}>Teacher dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={ROUTES.home}>Back to home</Link>
        </Button>
      </div>
    </main>
  );
}
