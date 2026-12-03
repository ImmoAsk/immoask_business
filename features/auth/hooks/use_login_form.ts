"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, type FormEvent } from "react";
import { loginWithPassword } from "@/lib/auth/login";
import { DEFAULT_AFTER_LOGIN, returnPathFromLocation } from "@/lib/auth/redirect";
import { getSession } from "@/lib/auth/session";
import type { LoginCredentials, LoginError, LoginField, LoginFieldErrors, LoginStatus } from "../types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }: Pick<LoginCredentials, "email" | "password">): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  if (!email.trim()) errors.email = "Saisissez votre adresse e-mail.";
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Cette adresse e-mail n'est pas valide.";
  if (!password) errors.password = "Saisissez votre mot de passe.";
  return errors;
}

const errorMessages: Record<LoginError, string> = {
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  forbidden_role: "Vous n'avez pas le droit d'acceder ImmoAsk Business",
  network: "Connexion impossible pour le moment. Vérifiez votre réseau puis réessayez.",
};

export type UseLoginFormOptions = {
  /** Where to go after a successful sign-in, unless the URL has a valid `?next=` back-office page. */
  redirectTo?: string;
};

const EMPTY_VALUES: LoginCredentials = { email: "", password: "", remember: true };

/** State, validation and submission for the email/password sign-in form. */
export function useLoginForm({ redirectTo = DEFAULT_AFTER_LOGIN }: UseLoginFormOptions = {}) {
  const router = useRouter();
  const [values, setValues] = useState<LoginCredentials>(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<LoginError | null>(null);
  const [status, setStatus] = useState<LoginStatus>("idle");

  // A valid session is already stored in this browser: skip the form.
  useEffect(() => {
    if (getSession()) router.replace(returnPathFromLocation(redirectTo));
  }, [router, redirectTo]);

  // Next.js hides this page after sign-in instead of unmounting it. Without this reset, the form would come back
  // after logout still locked on "Redirection…", with the password filled in.
  useLayoutEffect(() => {
    return () => {
      setValues(EMPTY_VALUES);
      setFieldErrors({});
      setFormError(null);
      setStatus("idle");
    };
  }, []);

  function setField<K extends keyof LoginCredentials>(field: K, value: LoginCredentials[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    // Clear a field's error as soon as the user edits it.
    if (field !== "remember") {
      setFieldErrors((current) => ({ ...current, [field as LoginField]: undefined }));
    }
    setFormError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return;

    const errors = validateLogin(values);
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      const firstInvalid = errors.email ? "email" : "password";
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus("submitting");
    setFormError(null);
    try {
      const result = await loginWithPassword({ ...values, email: values.email.trim() });
      if (result.ok) {
        setStatus("success");
        router.replace(returnPathFromLocation(redirectTo));
        return;
      }
      setFormError(result.error);
    } catch {
      setFormError("network");
    }
    setStatus("idle");
  }

  return {
    values,
    setField,
    fieldErrors,
    formError: formError
      ? { message: errorMessages[formError], variant: formError === "forbidden_role" ? ("warning" as const) : ("danger" as const) }
      : null,
    status,
    onSubmit,
  };
}
