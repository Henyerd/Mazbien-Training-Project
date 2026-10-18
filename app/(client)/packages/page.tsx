import type { Metadata } from "next";
import Button from "@/components/Button";
import Container from "@/components/Container";
import TierCard from "@/components/TierCard";
import { COPY } from "@/lib/blueprint-data";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Packages" };

export default async function PackagesPage() {
  const { tiers } = await getCatalog();
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Packages</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink">
        Three training packages. Each one includes everything in the package below it.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {tiers.map((tier) => (
          <TierCard key={tier.id} tier={tier} />
        ))}
      </div>

      <div className="mt-12 flex flex-col items-start gap-4">
        <Button href="/assess/team">Start</Button>
        <p className="text-sm text-stone">{COPY.samplePricesNote}</p>
      </div>
    </Container>
  );
}
