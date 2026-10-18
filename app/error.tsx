"use client";

import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

// Shown when a page can't load, for example if the packages can't be read from the database.
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Header />
      <main className="flex-1">
        <Container className="py-10 sm:py-14">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">We couldn&apos;t load this page</h1>
          <p className="mt-4 max-w-xl text-lg text-ink">
            Something went wrong on our side. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button onClick={() => retry()}>Try again</Button>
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
