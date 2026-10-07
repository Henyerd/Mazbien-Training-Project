export default function StepProgress({ current, total = 3 }: { current: number; total?: number }) {
  return (
    <div>
      <p className="text-sm font-bold text-navy">
        Step {current} of {total}
      </p>
      <div className="mt-2 flex max-w-xs gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < current ? "bg-navy" : "bg-stone/25"}`}
          />
        ))}
      </div>
    </div>
  );
}
