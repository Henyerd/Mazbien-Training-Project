"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/Button";
import ConsentCheckbox from "@/components/ConsentCheckbox";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { createClient } from "@/utils/supabase/client";

const MIN_PASSWORD = 8;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

function signUpMessage(code: string | undefined): string {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with that email. Sign in instead.";
    case "weak_password":
      return `Choose a stronger password (at least ${MIN_PASSWORD} characters).`;
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts for now. Wait a few minutes and try again.";
    default:
      return "We couldn't create your account. Check your details and try again.";
  }
}

export default function SignupForm({ next, initialEmail }: { next: string; initialEmail: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [checkEmail, setCheckEmail] = useState<string | null>(null);

  // Signed in already (including right after sign-up when no email confirmation is needed).
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, router, next]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const trimmed = email.trim();
    const found: typeof errors = {};
    if (!EMAIL_PATTERN.test(trimmed)) found.email = "Enter a valid email address.";
    if (password.length < MIN_PASSWORD) {
      found.password = `Use at least ${MIN_PASSWORD} characters.`;
    }
    if (confirm !== password) found.confirm = "The two passwords don't match.";
    setErrors(found);
    setFormError(consent ? null : "Tick the box to agree before creating your account.");
    if (Object.keys(found).length > 0 || !consent) return;

    setBusy(true);
    const { data, error } = await createClient().auth.signUp({
      email: trimmed,
      password,
      // Where the confirmation link in the email brings them back to.
      options: { emailRedirectTo: `${window.location.origin}/my-requests` },
    });
    setBusy(false);

    if (error) {
      setFormError(signUpMessage(error.code));
      return;
    }
    // With email confirmation on, an email that already has an account comes back
    // with no sign-in details at all, rather than an error.
    if (data.user && data.user.identities?.length === 0) {
      setFormError(signUpMessage("user_already_exists"));
      return;
    }
    if (data.session) {
      router.push(next);
      router.refresh();
      return;
    }
    setCheckEmail(trimmed);
  }

  if (checkEmail) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="max-w-xl rounded-2xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Check your email</h1>
          <p className="mt-4 text-lg text-ink">
            We sent a confirmation link to <strong>{checkEmail}</strong>. Open it to finish creating
            your account.
          </p>
          <p className="mt-4 text-ink">
            No email after a few minutes? Check your spam folder.{" "}
            <Link href="/login" className={linkClass}>
              Go to sign in
            </Link>
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Create an account</h1>
      <p className="mt-4 max-w-xl text-lg text-ink">
        An account is optional. It lets you see the status of your requests in one place.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <Field id="email" label="Email" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
        </Field>
        <Field id="password" label="Password" error={errors.password}>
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
        <Field id="confirm" label="Confirm password" error={errors.confirm}>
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
        <ConsentCheckbox
          checked={consent}
          onChange={setConsent}
          text="I agree to Mazbien storing my email so I can sign in and follow my requests."
        />
        {formError && (
          <p role="alert" className="text-sm text-ink">
            {formError}
          </p>
        )}
        <div className="pt-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-ink">
        Already have an account?{" "}
        <Link
          href={next === "/my-requests" ? "/login" : `/login?next=${encodeURIComponent(next)}`}
          className={linkClass}
        >
          Sign in
        </Link>
      </p>
    </Container>
  );
}
