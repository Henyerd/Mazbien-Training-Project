export default function RadioCard({
  name,
  value,
  label,
  detail,
  checked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  detail?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white p-5 shadow-card transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy ${
        checked ? "border-coral bg-coral/5" : "border-transparent hover:border-coral/40"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
          checked ? "border-coral" : "border-stone/50"
        }`}
      >
        {checked && <span className="h-3 w-3 rounded-full bg-coral" />}
      </span>
      <span>
        <span className="block font-bold text-ink">{label}</span>
        {detail && <span className="mt-1 block text-stone">{detail}</span>}
      </span>
    </label>
  );
}
