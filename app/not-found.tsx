import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B0F19] px-6">
      <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600">
          404 · Page Not Found
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          HereCollage Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          The page you requested could not be found. Return to the collage workspace to continue editing.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          Back to HereCollage
        </Link>
      </div>
    </main>
  );
}
