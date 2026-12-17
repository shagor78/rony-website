interface NotFoundPageProps {
  onGoHome: () => void;
}

export function NotFoundPage({ onGoHome }: NotFoundPageProps) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16] px-6">
      <div className="max-w-md w-full text-center p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
          404
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          The page you requested does not exist or has been moved.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-6 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
        >
          Return to Portfolio
        </button>
      </div>
    </main>
  );
}
