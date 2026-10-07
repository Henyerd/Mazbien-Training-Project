import type { Metadata } from "next";
import RecommendationView from "./RecommendationView";

export const metadata: Metadata = { title: "Your recommendation" };

export default function RecommendationPage() {
  return <RecommendationView />;
}
