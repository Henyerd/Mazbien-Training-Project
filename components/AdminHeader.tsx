"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import Container from "./Container";

const navLink =
  "inline-flex min-h-11 items-center rounded-lg px-1 font-bold text-navy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy";

export default function AdminHeader() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <header className="py-5">
      <Container className="flex items-center justify-between gap-4">
        <Link
          href="/admin/quotes"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          <Image src="/blueprint-mark.svg" alt="" width={32} height={40} priority />
          <span className="flex flex-col leading-tight">
            <span className="text-xl font-bold text-navy">Blueprint</span>
            <span className="text-xs font-bold text-stone">Admin</span>
          </span>
        </Link>
        {user && (
          <button type="button" onClick={handleSignOut} className={navLink}>
            Sign out
          </button>
        )}
      </Container>
    </header>
  );
}
