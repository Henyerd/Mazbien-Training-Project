import type { Metadata } from "next";
import { safeNext } from "@/lib/auth-redirect";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; email?: string | string[] }>;
}) {
  const { next, email } = await searchParams;
  return (
    <SignupForm
      next={safeNext(next, "/my-requests")}
      initialEmail={typeof email === "string" ? email : ""}
    />
  );
}
