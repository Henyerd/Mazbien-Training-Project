import type { Metadata } from "next";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password" };

function one(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string | string[]; error_code?: string | string[] }>;
}) {
  const { token_hash, error_code } = await searchParams;
  return <ResetPasswordForm tokenHash={one(token_hash)} errorCode={one(error_code)} />;
}
