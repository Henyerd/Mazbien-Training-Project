import { STATUS_LABELS, type RequestStatus } from "@/lib/requests";

// Palette only. The label is always shown, so colour is never the only signal.
const styles: Record<RequestStatus, string> = {
  new: "bg-coral text-white",
  contacted: "bg-amber/15 text-amber ring-1 ring-amber/40 ring-inset",
  confirmed: "bg-moss/15 text-moss ring-1 ring-moss/40 ring-inset",
  lost: "bg-stone/15 text-stone",
};

export default function StatusPill({ status }: { status: RequestStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
