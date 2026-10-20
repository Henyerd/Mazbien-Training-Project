import type { Metadata } from "next";
import MyRequests from "./MyRequests";

export const metadata: Metadata = { title: "My requests" };

export default function MyRequestsPage() {
  return <MyRequests />;
}
