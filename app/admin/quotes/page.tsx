import { Suspense } from "react";
import type { Metadata } from "next";
import QuotesList from "./QuotesList";

export const metadata: Metadata = { title: "Admin: requests" };

export default function QuotesPage() {
  // QuotesList reads the page and filter from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <QuotesList />
    </Suspense>
  );
}
