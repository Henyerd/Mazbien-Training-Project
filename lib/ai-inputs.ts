// What the AI recommendation is given, and how to tell whether an answer is
// still current. Browser-safe: the page and the server route share it, so both
// agree on exactly what was asked.
//
// Only the answers that matter go in: the selected pains, the hands-on answer
// and the three free-text fields. Never name, email, phone or company.

/** The longest piece of free text sent to the model. The full text is still saved on the request. */
export const AI_TEXT_CAP = 2000;

export interface AiInputs {
  /** Selected pain ids, sorted so the same answers always look the same. */
  pains: string[];
  /** The hands-on answer: a package id, or "". */
  handsOn: string;
  /** The "something else" pain text (only when that pain is selected). */
  painOther: string;
  success: string;
  tried: string;
}

interface IntakeLike {
  pains: string[];
  handsOn: string;
  painOther: string;
  success: string;
  tried: string;
}

const cap = (text: string) => text.trim().slice(0, AI_TEXT_CAP);

export function buildAiInputs(intake: IntakeLike): AiInputs {
  return {
    pains: [...new Set(intake.pains)].sort(),
    handsOn: intake.handsOn,
    painOther: intake.pains.includes("other") ? cap(intake.painOther) : "",
    success: cap(intake.success),
    tried: cap(intake.tried),
  };
}

/** True when there is any free text for the AI to read. With none, the rules already say everything. */
export function hasAiText(inputs: AiInputs): boolean {
  return inputs.painOther !== "" || inputs.success !== "" || inputs.tried !== "";
}

/** The expert path is never decided by the AI. */
export function pickedExpertPain(inputs: AiInputs): boolean {
  return inputs.pains.includes("expert");
}

/** A string that changes whenever any of the answers change. Compared to know if a stored result is current. */
export function aiKey(inputs: AiInputs): string {
  return JSON.stringify(inputs);
}

/** All the client's own words, for checking that the AI didn't introduce numbers of its own. */
export function clientText(inputs: AiInputs): string {
  return [inputs.painOther, inputs.success, inputs.tried].join("\n");
}
