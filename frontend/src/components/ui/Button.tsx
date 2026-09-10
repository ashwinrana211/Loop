"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
  children: ReactNode;
}

/**
 * Shared button. Reused across auth pages and future screens so
 * loading/disabled behavior stays consistent everywhere.
 */
export function Button({
  isLoading = false,
  loadingLabel,
  variant = "primary",
  children,
  disabled,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={["btn", `btn-${variant}`, className].filter(Boolean).join(" ")}
    >
      {isLoading && <span className="spinner" aria-hidden="true" />}
      {isLoading ? loadingLabel ?? children : children}
    </button>
  );
}
