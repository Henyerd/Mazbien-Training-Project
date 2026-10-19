import type { Metadata } from "next";
import AdminGate from "@/components/AdminGate";
import AdminHeader from "@/components/AdminHeader";
import { BlueprintProvider } from "@/components/BlueprintProvider";
import Footer from "@/components/Footer";
import { getCatalog } from "@/lib/catalog";

// Keep the admin side out of search engines.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <BlueprintProvider catalog={catalog}>
      <AdminHeader />
      <main className="flex-1">
        <AdminGate>{children}</AdminGate>
      </main>
      <Footer />
    </BlueprintProvider>
  );
}
