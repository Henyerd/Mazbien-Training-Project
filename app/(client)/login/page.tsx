import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  // Only follow links to pages on this site.
  const target = typeof next === "string" && /^\/(?!\/)/.test(next) ? next : "/";
  return <LoginForm next={target} />;
}
