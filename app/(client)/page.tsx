import type { Metadata } from "next";
import Button from "@/components/Button";
import Container from "@/components/Container";

export const metadata: Metadata = {
  title: { absolute: "Mazbien Blueprint | Your team's AI training plan" },
};

const steps = [
  { title: "Answer a few questions", text: "Tell us about your team and where it loses the most time." },
  { title: "Get a recommendation", text: "We match you to the training package that fixes those problems." },
  { title: "See your starting price", text: "Know what it costs before you talk to anyone." },
];

export default function HomePage() {
  return (
    <Container className="py-12 sm:py-20">
      <section className="max-w-3xl">
        <h1 className="text-4xl font-bold leading-tight text-ink sm:text-6xl">
          Your team&apos;s AI training plan, priced in minutes.
        </h1>
        <p className="mt-6 text-lg text-ink sm:text-xl">
          Answer a few questions, get a recommended package, and see a starting price. No sales
          call needed.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Button href="/assess/team">Start</Button>
          <Button href="/packages" variant="secondary">
            Browse packages
          </Button>
        </div>
      </section>

      <section className="mt-20 sm:mt-28" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-2xl font-bold text-ink">
          How it works
        </h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-white p-6 shadow-card">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-bold text-white"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-stone">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </Container>
  );
}
