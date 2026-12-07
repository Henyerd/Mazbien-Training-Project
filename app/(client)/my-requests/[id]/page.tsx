import type { Metadata } from "next";
import RequestDetail from "./RequestDetail";

export const metadata: Metadata = { title: "Your request" };

export default async function MyRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestDetail id={id} />;
}
