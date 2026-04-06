export default function AppLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10" aria-busy="true" aria-label="Loading workspace">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-white/[0.06]" />
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl border border-white/5 bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]" />
    </div>
  );
}
