import Image from "next/image";
import Link from "next/link";
import Container from "./Container";

export default function Header() {
  return (
    <header className="py-5">
      <Container className="flex items-center justify-between gap-4">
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
        <Link
          href="/packages"
          className="inline-flex min-h-11 items-center rounded-lg px-1 font-bold text-navy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          Packages
        </Link>
      </Container>
    </header>
  );
}
