import type { Metadata } from "next";
import SummaryView from "./SummaryView";

export const metadata: Metadata = { title: "Your summary" };

export default function SummaryPage() {
  return <SummaryView />;
}
