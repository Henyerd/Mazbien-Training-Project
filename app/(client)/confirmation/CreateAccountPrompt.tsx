"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { useIntake } from "../intake-context";

/** For a visitor who isn't signed in: a way to make an account with the email they just used. */
export default function CreateAccountPrompt() {
  const { user, loading } = useAuth();
  const { intake } = useIntake();
  if (loading || user) return null;

  const email = intake.contactEmail.trim();
  const href = email ? `/signup?email=${encodeURIComponent(email)}` : "/signup";

  return (
    <div className="mt-8 rounded-2xl bg-white p-5 shadow-card">
      <Link
        href={href}
        className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      >
        Create an account to track this request
      </Link>
      <p className="mt-2 text-sm text-stone">
        Optional. Your request is already with us either way.
      </p>
    </div>
  );
}
