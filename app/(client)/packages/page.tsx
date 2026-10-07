import type { Metadata } from "next";
import Button from "@/components/Button";
import Container from "@/components/Container";
import TierCard from "@/components/TierCard";
import { COPY, TIERS } from "@/lib/blueprint-data";

export const metadata: Metadata = { title: "Packages" };

export default function PackagesPage() {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-4xl font-bold text-ink sm:text-5xl">Packages</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink">
        Three training packages. Each one includes everything in the package below it.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {TIERS.map((tier) => (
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
