export function SkeletonPortfolio() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16]">
      <div className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-12 w-72 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-6 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-20 w-full rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
