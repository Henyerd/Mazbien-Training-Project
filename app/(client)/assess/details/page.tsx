import type { Metadata } from "next";
import DetailsForm from "./DetailsForm";

export const metadata: Metadata = { title: "Training details" };

export default function DetailsPage() {
  return <DetailsForm />;
}
