import { ApiError } from "@/lib/api-client";

/**
 * Translates raw API errors into short, friendly copy. Never surfaces
 * stack traces, raw backend payloads, or endpoint details to the user.
 */
export function getAuthErrorMessage(error: unknown, context: "login" | "register"): string {
  if (!(error instanceof ApiError)) {
    return "Something went wrong. Please try again.";
  }

  if (context === "login" && error.status === 401) {
    return "That email or password doesn't look right.";
  }

  if (context === "register" && error.status === 400) {
    return "An account with this email may already exist.";
  }

  if (error.status === 422) {
    return "Please check the highlighted fields and try again.";
  }

  if (error.status >= 500) {
    return "Something went wrong on our end. Please try again shortly.";
  }

  return "Something went wrong. Please try again.";
}
