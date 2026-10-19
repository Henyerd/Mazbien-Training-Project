import { STATUS_LABELS, type RequestStatus } from "@/lib/requests";

// Palette only. The label is always shown, so colour is never the only signal.
const styles: Record<RequestStatus, string> = {
  new: "bg-navy text-white",
  contacted: "bg-white text-navy ring-1 ring-navy ring-inset",
  confirmed: "bg-navy/15 text-navy",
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
