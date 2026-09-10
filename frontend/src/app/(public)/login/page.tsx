"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { login as loginRequest } from "@/lib/auth-api";
import { useAuth } from "@/lib/auth-context";
import { getAuthErrorMessage } from "@/lib/auth-error-messages";
import { isValidEmail } from "@/lib/validation";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import layout from "../AuthLayout.module.css";

interface FieldValues {
  email: string;
  password: string;
}

function validate(values: FieldValues) {
  const errors: Partial<FieldValues> = {};
  if (!values.email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  }

  return errors;
}

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [values, setValues] = useState<FieldValues>({ email: "", password: "" });
  const [touched, setTouched] = useState<Partial<Record<keyof FieldValues, boolean>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errors = validate(values);

  function updateField(field: keyof FieldValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function markTouched(field: keyof FieldValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched({ email: true, password: true });
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const { access_token } = await loginRequest(values.email, values.password);
      await login(access_token);
      router.replace("/assistant?new=1");
    } catch (err) {
      setFormError(getAuthErrorMessage(err, "login"));
      setIsSubmitting(false);
    }
  }

  return (
    <div className={layout.page}>
      <div className={layout.glow} aria-hidden="true" />

      <div className={`card ${layout.card}`}>
        <BrandMark />

        <div className={layout.header}>
          <h1 className={layout.title}>Good to see you again</h1>
          <p className={layout.subtitle}>Pick up right where you left off.</p>
        </div>

        <form className={layout.form} onSubmit={handleSubmit} noValidate>
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={values.email}
            disabled={isSubmitting}
            onChange={(e) => updateField("email", e.target.value)}
            onBlur={() => markTouched("email")}
            error={touched.email ? errors.email : null}
          />

          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            disabled={isSubmitting}
            onChange={(e) => updateField("password", e.target.value)}
            onBlur={() => markTouched("password")}
            error={touched.password ? errors.password : null}
          />

          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

          <Button
            type="submit"
            className={layout.submit}
            isLoading={isSubmitting}
            loadingLabel="Logging in..."
          >
            Log in
          </Button>
        </form>

        <p className={layout.switchLink}>
          New here? <Link href="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
