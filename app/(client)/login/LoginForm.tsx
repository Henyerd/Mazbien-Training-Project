"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { createClient } from "@/utils/supabase/client";

export default function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (email.trim() === "" || password === "") {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setBusy(false);
      setError("That email and password don't match. Check them and try again.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Sign in</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <Field id="email" label="Email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="password" label="Password">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-ink">
            {error}
          </p>
        )}
        <div className="pt-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </div>
      </form>
    </Container>
  );
}
