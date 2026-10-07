import type { Metadata } from "next";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Container className="py-12 sm:py-20">
          <h1 className="text-3xl font-bold text-ink sm:text-5xl">This page doesn&apos;t exist</h1>
          <p className="mt-4 max-w-xl text-lg text-ink">
            The link may be old or mistyped. You can start again from the home page.
          </p>
          <div className="mt-8">
            <Button href="/" variant="secondary">
              Back to home
            </Button>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
