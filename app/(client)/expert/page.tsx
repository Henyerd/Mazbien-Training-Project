import type { Metadata } from "next";
import ExpertForm from "./ExpertForm";

export const metadata: Metadata = { title: "Talk to an expert" };

export default function ExpertPage() {
  return <ExpertForm />;
}
