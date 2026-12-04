import type { Metadata } from "next";
import Container from "@/components/Container";

export const metadata: Metadata = { title: "Privacy notice" };

const sections: { heading: string; body: React.ReactNode }[] = [
  {
    heading: "What we collect",
    body: (
      <>
        <p>Only what we need to recommend training and prepare a quote:</p>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>Your name and work email, and your phone number and company if you choose to add them.</li>
          <li>Your answers about your team: its size, how it uses AI today, and where it loses time.</li>
          <li>Anything you write in the free-text boxes.</li>
          <li>The training date you pick, if you choose in-person delivery.</li>
          <li>If you create an account: your email and a password, which is stored scrambled and never visible to anyone.</li>
        </ul>
        <p className="mt-3">
          We don&apos;t ask for payment details, home addresses, or anything about individual employees.
        </p>
      </>
    ),
  },
  {
    heading: "Why we collect it",
    body: (
      <p>
        To recommend a package, show you a starting price, and let a Mazbien consultant confirm your
        quote and contact you about it. We don&apos;t use your details for advertising and we never
        sell them.
      </p>
    ),
  },
  {
    heading: "Who can see it",
    body: (
      <ul className="list-disc space-y-1 pl-6">
        <li>Mazbien consultants, who prepare and confirm your quote.</li>
        <li>You, if you have an account: you see your own requests and no one else&apos;s.</li>
        <li>
          No other client can see your request. The database enforces this on every row, not only the
          screens.
        </li>
      </ul>
    ),
  },
  {
    heading: "How the AI uses your answers",
    body: (
      <p>
        If you&apos;re signed in and write in the free-text boxes, those answers and the problems you
        picked are sent to an AI model (Claude, by Anthropic) to suggest a package. Your name, email,
        company and prices are never sent. The AI can&apos;t change a price, and it can&apos;t
        recommend less training than your answers need: the site checks every suggestion against
        fixed rules.
      </p>
    ),
  },
  {
    heading: "Where it's stored",
    body: (
      <p>
        In a secured cloud database (Supabase). Booking dates are checked against Mazbien&apos;s
        calendar, but none of your personal details are sent to it.
      </p>
    ),
  },
  {
    heading: "How long we keep it, and your choices",
    body: (
      <p>
        We keep a request for as long as it&apos;s useful for your training, and for no more than two
        years after it&apos;s closed. You can ask to see, correct or delete your details at any time
        by contacting Mazbien IntelliHub through{" "}
        <a
          href="https://mazbienintellihub.ca"
          className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          mazbienintellihub.ca
        </a>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Privacy notice</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink">
        Mazbien Blueprint asks for as little as it can. Here&apos;s what we keep, why, and who sees it.
      </p>
      <div className="mt-8 max-w-2xl space-y-8 rounded-2xl bg-white p-6 shadow-card sm:p-8">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-xl font-bold text-ink">{s.heading}</h2>
            <div className="mt-3 text-ink">{s.body}</div>
          </section>
        ))}
      </div>
    </Container>
  );
}
