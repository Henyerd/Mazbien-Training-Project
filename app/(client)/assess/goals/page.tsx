import type { Metadata } from "next";
import GoalsForm from "./GoalsForm";

export const metadata: Metadata = { title: "Your goals and delivery" };

export default function GoalsPage() {
  return <GoalsForm />;
}
