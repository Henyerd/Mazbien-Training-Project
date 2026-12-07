import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import HeroShowcase from "@/components/HeroShowcase";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: { absolute: "Mazbien Blueprint | Your team's AI training plan" },
};

const steps = [
  { title: "Answer a few questions", text: "Tell us about your team and where it loses the most time." },
  { title: "Get a recommendation", text: "We match you to the training package that fixes those problems." },
  { title: "See your starting price", text: "Know what it costs before you talk to anyone." },
];

// Navy lines at very low opacity: a fine grid every 24px with a slightly stronger line every
// 120px, like drafting paper. It fades out toward the right and bottom so it never reaches the cards.
const blueprintGrid: React.CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, rgb(31 58 95 / 0.09) 1px, transparent 1px)",
    "linear-gradient(to bottom, rgb(31 58 95 / 0.09) 1px, transparent 1px)",
    "linear-gradient(to right, rgb(31 58 95 / 0.045) 1px, transparent 1px)",
    "linear-gradient(to bottom, rgb(31 58 95 / 0.045) 1px, transparent 1px)",
  ].join(", "),
  backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
  maskImage: "radial-gradient(ellipse 90% 100% at 20% 30%, black 35%, transparent 100%)",
  WebkitMaskImage: "radial-gradient(ellipse 90% 100% at 20% 30%, black 35%, transparent 100%)",
};

// Softens the top and bottom edges so the background never ends in a hard line.
const fadeEdges: React.CSSProperties = {
  maskImage: "linear-gradient(to bottom, transparent 0, black 3.5rem, black 55%, transparent 100%)",
  WebkitMaskImage:
    "linear-gradient(to bottom, transparent 0, black 3.5rem, black 55%, transparent 100%)",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string | string[]; type?: string | string[] }>;
}) {
  // A password reset link can land here rather than on /reset-password: the
  // address in the email comes from Supabase, which falls back to the site's
  // home address. Send it on with its one-time code so the link still works.
  const { token_hash, type } = await searchParams;
  const tokenHash = typeof token_hash === "string" ? token_hash : "";
  if (tokenHash !== "" && type === "recovery") {
    redirect(`/reset-password?token_hash=${encodeURIComponent(tokenHash)}&type=recovery`);
  }

  const { tiers } = await getCatalog();

  return (
    <div className="relative isolate overflow-hidden">
      {/* Decoration only: sits behind the hero and never takes clicks or screen reader attention. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem] sm:h-[34rem]"
        style={fadeEdges}
      >
        <div className="absolute inset-0" style={blueprintGrid} />
        <div className="absolute top-0 -right-24 h-56 w-56 rounded-full bg-coral/30 blur-3xl sm:top-2 sm:-right-16 sm:h-[26rem] sm:w-[26rem]" />
        <div className="absolute top-32 -left-20 h-48 w-48 rounded-full bg-navy/15 blur-3xl sm:h-72 sm:w-72" />
      </div>
      <Container className="py-12 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          <section>
            <p className="inline-flex items-center gap-2 rounded-full bg-coral/12 px-4 py-1.5 text-sm font-bold text-coral">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-coral" />
              AI training for Calgary teams
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-ink sm:text-6xl">
              Your team&apos;s AI training plan,{" "}
              <span className="text-coral">priced in minutes.</span>
            </h1>
            <p className="mt-6 text-lg text-ink sm:text-xl">
              Answer a few questions about where your team loses time. Get the package that fixes
              those problems, and a starting price, before you talk to anyone.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button href="/assess/team">Start</Button>
              <Button href="/packages" variant="secondary">
                Browse packages
              </Button>
            </div>
            <p className="mt-6 text-sm text-stone">
              Takes about three minutes. No account needed, and no sales call to get a price.
            </p>
          </section>

          <HeroShowcase />
        </div>

        <section className="mt-20 sm:mt-28" aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="text-2xl font-bold text-ink">
            How it works
          </h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="rounded-2xl bg-white p-6 shadow-card">
                <span
                  aria-hidden="true"
                  className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-white ${
                    ["bg-navy", "bg-coral", "bg-moss"][i] ?? "bg-navy"
                  }`}
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-stone">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-20 sm:mt-28" aria-labelledby="packages-heading">
          <h2 id="packages-heading" className="text-2xl font-bold text-ink">
            Three packages
          </h2>
          <p className="mt-2 text-stone">Each one includes everything in the package below it.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {tiers.map((tier, i) => (
              <li key={tier.id} className="overflow-hidden rounded-2xl bg-white shadow-card">
                <div
                  aria-hidden="true"
                  className={`h-1.5 w-full ${
                    ["bg-navy", "bg-gradient-to-r from-navy to-coral", "bg-coral"][i] ?? "bg-navy"
                  }`}
                />
                <div className="p-6">
                <h3 className="text-lg font-bold text-ink">{tier.name}</h3>
                <p className="mt-1 text-sm text-stone">{tier.tagline}</p>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-navy">{formatPrice(tier.basePrice)}</span>
                  <span className="text-xs text-stone">{CURRENCY}</span>
                </p>
                <p className="mt-1 text-sm text-stone">
                  {tier.lengthDays === 1 ? "1 day" : `${tier.lengthDays} days`} · up to{" "}
                  {tier.includedSeats} people
                </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button href="/packages" variant="secondary">
              See what is in each package
            </Button>
          </div>
        </section>
      </Container>
    </div>
  );
}
