"use client";

import { useAuth } from "@/lib/auth-context";
import { LearningSetup } from "@/components/onboarding/LearningSetup";

export default function GetStartedPage() {
  const { user } = useAuth();
  return user ? <LearningSetup key={user.id} userId={user.id} /> : null;
}
