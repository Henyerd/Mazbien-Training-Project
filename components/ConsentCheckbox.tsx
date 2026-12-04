import Link from "next/link";

/**
 * The tick box a person must check before their name and email are stored.
 * Unticked by default, and the form can't be sent until it is ticked.
 */
export default function ConsentCheckbox({
  checked,
  onChange,
  text = "I agree to Mazbien storing my contact details and answers to prepare my training quote and contact me about it.",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  text?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <input
        id="consent"
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      />
      <label htmlFor="consent" className="text-sm text-ink">
        {text}{" "}
        <Link
          href="/privacy"
          target="_blank"
          className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          Read the privacy notice
        </Link>
      </label>
    </div>
  );
}
