import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import ConfirmationDetails from "./ConfirmationDetails";
import CreateAccountPrompt from "./CreateAccountPrompt";
import StartOverButton from "./StartOverButton";

export const metadata: Metadata = { title: "Request received" };

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const { type } = await searchParams;
  if (type !== "reserved" && type !== "call") notFound();

  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-2xl">
        {type === "reserved" ? (
          <>
            <h1 className="text-3xl font-bold text-ink sm:text-4xl">Your package is reserved.</h1>
            <p className="mt-4 text-lg text-ink">
              A Mazbien consultant will email you within 1 business day to confirm details and
              pricing.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-ink sm:text-4xl">Thanks.</h1>
            <p className="mt-4 text-lg text-ink">
              A Mazbien expert will reach out to book a call.
            </p>
          </>
        )}

        <ConfirmationDetails type={type} />
        <CreateAccountPrompt />

        <div className="mt-10 flex flex-wrap gap-4">
          <Button href="/" variant="secondary">
            Back to home
          </Button>
          <StartOverButton />
        </div>
      </div>
    </Container>
  );
}
