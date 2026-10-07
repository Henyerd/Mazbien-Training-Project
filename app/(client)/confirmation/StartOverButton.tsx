"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { useIntake } from "../intake-context";

/** Clears the client's answers for this visit and starts again. Sent requests stay saved. */
export default function StartOverButton() {
  const { reset } = useIntake();
  const router = useRouter();

  return (
    <Button
      variant="secondary"
      onClick={() => {
        reset();
        router.push("/assess/team");
      }}
    >
      Start a new request
    </Button>
  );
}
