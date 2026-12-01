const COLORS: Record<string, string> = {
  placed: "bg-amber-100 text-amber-800",
  accepted: "bg-blue-100 text-blue-800",
  preparing: "bg-blue-100 text-blue-800",
  ready: "bg-indigo-100 text-indigo-800",
  picked_up: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${COLORS[status] ?? "bg-stone-100"}`}>
      {label}
    </span>
  );
}
