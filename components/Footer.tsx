import Link from "next/link";
import Container from "./Container";

export default function Footer() {
  return (
    <footer className="py-10">
      <Container className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone">
          © 2026 Mazbien IntelliHub. Prices are starting estimates; a consultant confirms your final
          quote.
        </p>
        <Link
          href="/privacy"
          className="text-sm text-stone underline underline-offset-4 hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          Privacy notice
        </Link>
      </Container>
    </footer>
  );
}
