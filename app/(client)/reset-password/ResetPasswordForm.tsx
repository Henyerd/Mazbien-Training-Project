"use client";

import { useEffect, useState } from "react";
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
export default function ResetPasswordForm({
  tokenHash,
  errorCode,
}: {
  /** The one-time token from the email link, if the link carried one. */
  tokenHash: string | null;
  /** Supabase's reason when a link fails (for example "otp_expired"). */
  errorCode: string | null;
}) {
  const { user, loading, isAdmin } = useAuth();
  const willVerify = tokenHash !== null && errorCode === null;
  // "checking" while the token in the link is being turned into a sign-in.
  const [linkState, setLinkState] = useState<"checking" | "done">(willVerify ? "checking" : "done");
  const [linkError, setLinkError] = useState<string | null>(errorCode);

  // Exchanging the token here works in any browser, not only the one where the reset was requested.
  useEffect(() => {
    if (!willVerify || !tokenHash) return;
    createClient()
      .auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
      .then(({ error }) => {
        if (error) setLinkError(error.code ?? "invalid");
        // Remove the used token from the address so a refresh doesn't try it again.
        window.history.replaceState(null, "", "/reset-password");
        setLinkState("done");
      });
  }, [willVerify, tokenHash]);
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

  if (loading || linkState === "checking") {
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
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">This link doesn&apos;t work anymore</h1>
          <p className="mt-4 text-lg text-ink">
            Reset links work once, and only for a limited time. If you asked for more than one, only
            the newest works. Ask for a new link and use it right away.
          </p>
          {linkError && <p className="mt-3 text-sm text-stone">Reason: {linkError}</p>}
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
