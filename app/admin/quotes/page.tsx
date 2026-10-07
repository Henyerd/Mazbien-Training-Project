import type { Metadata } from "next";
import QuotesList from "./QuotesList";

export const metadata: Metadata = { title: "Admin: requests" };

export default function QuotesPage() {
  return <QuotesList />;
}
