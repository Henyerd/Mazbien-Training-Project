"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import Container from "./Container";

const navLink =
  "inline-flex min-h-11 items-center rounded-lg px-1 font-bold text-navy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy";

export default function Header() {
  const { user, loading, isAdmin, signOut } = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <header className="py-5">
      <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          <Image src="/blueprint-mark.svg" alt="" width={32} height={40} priority />
          <span className="flex flex-col leading-tight">
            <span className="text-xl font-bold text-navy">Blueprint</span>
            <span className="text-xs text-stone">by Mazbien IntelliHub</span>
          </span>
          <span className="sr-only">Home</span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5">
          <Link href="/packages" className={navLink}>
            Packages
          </Link>
          {/* Nothing extra until we know whether someone is signed in, so the links don't flicker. */}
          {!loading && !user && (
            <Link href="/login" className={navLink}>
              Sign in
            </Link>
          )}
          {user && (
            <>
              <Link href="/my-requests" className={navLink}>
                My requests
              </Link>
              {isAdmin && (
                <Link href="/admin/quotes" className={navLink}>
                  Admin
                </Link>
              )}
              <button type="button" onClick={handleSignOut} className={navLink}>
                Sign out
              </button>
            </>
          )}
        </nav>
      </Container>
    </header>
  );
}
