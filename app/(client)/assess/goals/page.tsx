import type { Metadata } from "next";
import GoalsForm from "./GoalsForm";

export const metadata: Metadata = { title: "Your goals" };

export default function GoalsPage() {
  return <GoalsForm />;
}
