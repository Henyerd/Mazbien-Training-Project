import type { Metadata } from "next";
import TeamForm from "./TeamForm";

export const metadata: Metadata = { title: "Your team" };

export default function TeamPage() {
  return <TeamForm />;
}
