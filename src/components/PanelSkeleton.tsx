// A soft grey placeholder shown while a page's data loads, so the layout doesn't jump around.
export default function PanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse rounded-2xl border border-line bg-surface p-5" aria-hidden="true">
      <div className="mb-5 h-5 w-1/3 rounded bg-line" />
      <div className="space-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-4 rounded bg-line" style={{ width: `${95 - ((i * 13) % 40)}%` }} />
        ))}
      </div>
    </div>
  );
}
