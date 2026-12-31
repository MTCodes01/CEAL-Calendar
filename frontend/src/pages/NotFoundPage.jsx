import { Link, useLocation } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';
import { useSEO } from '../utils/seo';

export default function NotFoundPage() {
  const location = useLocation();

  useSEO({
    title: '404 — Page Not Found | CEAL Calendar',
    description: 'The requested page on CEAL Calendar could not be found.',
    canonicalPath: location.pathname || '/',
    robots: 'noindex, follow',
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-lg w-full rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 sm:p-10 text-center shadow-xs">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-mono text-xl font-bold mb-5">
            404
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-3">
            Page Not Found
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 leading-relaxed mb-8">
            The page <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-xs font-mono text-slate-800 dark:text-neutral-200">{location.pathname}</code> is not available or may have been moved.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
            >
              Go to Homepage
            </Link>
            <Link
              to="/events"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 text-sm font-semibold transition-colors"
            >
              Browse Events
            </Link>
            <Link
              to="/calendar"
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Open Calendar
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
