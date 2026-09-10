"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";
import { FullPageLoader } from "@/components/FullPageLoader";

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Not a real login event - just bouncing an already-authenticated user
    // away from a public page they wandered onto. Resumes their last
    // conversation instead of forcing a fresh one (unlike the actual
    // login/register submit handlers, which pass ?new=1).
    if (!isLoading && isAuthenticated) {
      router.replace("/assistant");
    }
  }, [isLoading, isAuthenticated, router]);

  // Wait for auth state to be restored before deciding what to render, so an
  // already-logged-in user isn't shown the login/register form momentarily.
  if (isLoading || isAuthenticated) {
    return <FullPageLoader />;
  }

  return <>{children}</>;
}
