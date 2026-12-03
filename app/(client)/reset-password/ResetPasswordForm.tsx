"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { createClient } from "@/utils/supabase/client";

const MIN_PASSWORD = 8;

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

function updateMessage(code: string | undefined): string {
  switch (code) {
    case "same_password":
      return "That's your current password. Choose a different one.";
    case "weak_password":
      return `Choose a stronger password (at least ${MIN_PASSWORD} characters).`;
    default:
      return "We couldn't change your password. Request a new link and try again.";
  }
}

/**
 * Step 2 of a password reset. The link in the email signs the person in for
 * this browser (the Supabase client reads the code in the address when the page
 * loads), then they choose a new password here.
 */
export default function ResetPasswordForm() {
  const { user, loading, isAdmin } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found: typeof errors = {};
    if (password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (confirm !== password) found.confirm = "The two passwords don't match.";
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setFormError(updateMessage(error.code));
      return;
    }
    setDone(true);
  }

  if (loading) {
    return (
      <Container className="py-10 sm:py-14">
        <p className="text-lg text-ink" role="status">
          Checking your link…
        </p>
      </Container>
    );
  }

  if (done) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="max-w-xl rounded-2xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Password changed</h1>
          <p className="mt-4 text-lg text-ink">You&apos;re signed in with your new password.</p>
          <p className="mt-6">
            <Link href={isAdmin ? "/admin" : "/my-requests"} className={linkClass}>
              {isAdmin ? "Go to the dashboard" : "Go to my requests"}
            </Link>
          </p>
        </div>
      </Container>
    );
  }

  // No session: the link was old, already used, or opened in a different browser.
  if (!user) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="max-w-xl rounded-2xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">This link has expired</h1>
          <p className="mt-4 text-lg text-ink">
            Reset links work once, for one hour, in the browser where you asked for them. Ask for a
            new one and open it on this device.
          </p>
          <p className="mt-6">
            <Link href="/forgot-password" className={linkClass}>
              Send a new link
            </Link>
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Choose a new password</h1>
      <p className="mt-4 max-w-xl text-lg text-ink">
        For <strong>{user.email}</strong>.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <Field id="password" label="New password" error={errors.password}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={inputClass}
          />
        </Field>
        <Field id="confirm" label="Confirm new password" error={errors.confirm}>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
            className={inputClass}
          />
        </Field>
        {formError && (
          <p role="alert" className="text-sm text-ink">
            {formError}
          </p>
        )}
        <div className="pt-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save new password"}
          </Button>
        </div>
      </form>
    </Container>
  );
}
