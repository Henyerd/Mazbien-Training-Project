import type { Metadata } from "next";
import PainsForm from "./PainsForm";

export const metadata: Metadata = { title: "Your pains" };

export default function PainsPage() {
  return <PainsForm />;
}
