import type { Metadata } from "next";
import AdminHeader from "@/components/AdminHeader";
import Footer from "@/components/Footer";

// Keep the admin side out of search engines.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
