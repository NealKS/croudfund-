export default function Loading() {
  return (
    <div className="shell section" role="status" aria-label="Loading projects">
      <span className="sr-only">Loading the next good thing…</span>
      <div
        aria-hidden="true"
        className="mb-10 h-16 w-3/4 rounded-frame border-[3px] border-ink bg-cream skeleton"
      />
      <div className="grid gap-7 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-card border-[3px] border-ink bg-cream p-4 shadow-hard"
          >
            <div className="skeleton aspect-[1.45] rounded-frame border-2 border-ink" />
            <div className="skeleton my-6 h-7 w-3/4 rounded-pill" />
            <div className="skeleton h-16 rounded-frame" />
          </div>
        ))}
      </div>
    </div>
  );
}
