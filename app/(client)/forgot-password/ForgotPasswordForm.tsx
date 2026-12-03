"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { createClient } from "@/utils/supabase/client";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

/**
 * Step 1 of a password reset: the person enters their email and Supabase sends
 * a link that brings them to /reset-password. The page says the same thing
 * whether or not an account exists, so it can't be used to check who has one.
 */
export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: resetError } = await createClient().auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (resetError) {
      setError(
        resetError.code === "over_email_send_rate_limit" || resetError.code === "over_request_rate_limit"
          ? "Too many attempts for now. Wait a few minutes and try again."
          : "We couldn't send the email right now. Try again in a moment.",
      );
      return;
    }
    setSentTo(trimmed);
  }

  if (sentTo) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="max-w-xl rounded-2xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Check your email</h1>
          <p className="mt-4 text-lg text-ink">
            If there&apos;s an account for <strong>{sentTo}</strong>, we sent it a link to choose a new
            password. Open the link in this browser.
          </p>
          <p className="mt-4 text-ink">
            No email after a few minutes? Check your spam folder.{" "}
            <Link href="/login" className={linkClass}>
              Back to sign in
            </Link>
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Reset your password</h1>
      <p className="mt-4 max-w-xl text-lg text-ink">
        Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <Field id="email" label="Email" error={error}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "email-error" : undefined}
            className={inputClass}
          />
        </Field>
        <div className="pt-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-ink">
        Remembered it?{" "}
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
      </p>
    </Container>
  );
}
