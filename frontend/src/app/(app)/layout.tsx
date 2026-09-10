"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";
import { FullPageLoader } from "@/components/FullPageLoader";
import { AppShell } from "@/components/AppShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  // Wait for auth state to be restored before deciding what to render, so a
  // logged-in user isn't bounced to /login during the initial /auth/me check.
  if (isLoading || !isAuthenticated) {
    return <FullPageLoader />;
  }

  return <AppShell>{children}</AppShell>;
}
