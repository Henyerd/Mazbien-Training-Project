import type { ComponentProps } from "react";

export const inputClass =
  "w-full rounded-xl border border-stone/50 bg-white px-4 py-3 text-ink placeholder:text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

/** A native select drawn with the same box as the text inputs, with its own chevron. */
export function Select({ className = "", children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select {...props} className={`${inputClass} appearance-none pr-11 ${className}`}>
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2 text-stone"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 8l5 5 5-5" />
      </svg>
    </div>
  );
}

/** A visible label, the control, and a short Stone message when something is missing. */
export default function Field({
  id,
  label,
  optional = false,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  /** Message shown under the field. Give the control aria-describedby={`${id}-error`} when set. */
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-bold text-ink">
        {label}
        {optional && <span className="ml-2 text-sm font-normal text-stone">Optional</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-stone">
          {error}
        </p>
      )}
    </div>
  );
}
