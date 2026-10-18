import { BlueprintProvider } from "@/components/BlueprintProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { getCatalog } from "@/lib/catalog";
import { IntakeProvider } from "./intake-context";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <BlueprintProvider catalog={catalog}>
      <IntakeProvider>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </IntakeProvider>
    </BlueprintProvider>
  );
}
