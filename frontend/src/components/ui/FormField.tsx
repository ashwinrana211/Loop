"use client";

import type { InputHTMLAttributes } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string | null;
}

/**
 * Label + input + inline error, wired for accessibility (associated label,
 * aria-invalid, aria-describedby). Shared by login/register and any future
 * form in the app.
 */
export function FormField({ id, label, error, className, ...rest }: FormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        className={["input", className].filter(Boolean).join(" ")}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error && (
        <p id={errorId} className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
