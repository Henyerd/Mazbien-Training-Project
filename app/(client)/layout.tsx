import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { IntakeProvider } from "./intake-context";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <IntakeProvider>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </IntakeProvider>
  );
}
