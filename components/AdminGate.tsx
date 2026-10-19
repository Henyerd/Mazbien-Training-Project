"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAdminStatus } from "@/lib/admin-requests";
import Container from "./Container";

/**
 * Shows the admin pages only to a signed-in admin. A signed-out visitor is sent
 * to /login; anyone else sees "Admin access only". This is a courtesy: the
 * database refuses to hand requests to anyone who isn't an admin.
 */
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const status = useAdminStatus();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "signed-out") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status === "admin") return <>{children}</>;
  if (status === "not-admin") {
    return (
      <Container className="py-10 sm:py-14">
        <div className="flex items-center gap-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-8 w-8 text-navy"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Admin access only</h1>
        </div>
        <p className="mt-4 max-w-xl text-lg text-ink">
          This account doesn&apos;t have access to the admin pages.
        </p>
        <p className="mt-6">
          <Link
            href="/"
            className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            Back to home
          </Link>
        </p>
      </Container>
    );
  }
  // Loading, or about to be sent to /login: show nothing in between.
  return null;
}
