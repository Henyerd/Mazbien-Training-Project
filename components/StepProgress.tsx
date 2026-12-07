export default function StepProgress({ current, total = 3 }: { current: number; total?: number }) {
  return (
    <div>
      <p className="text-sm font-bold tracking-wide text-coral uppercase">
        Step {current} of {total}
      </p>
      <div className="mt-2 flex max-w-xs gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full transition-colors ${
              i < current - 1 ? "bg-navy" : i === current - 1 ? "bg-coral" : "bg-stone/20"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
