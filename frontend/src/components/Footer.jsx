import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/client';
import { useTheme } from '../context/ThemeContext';

const FRONTEND_VERSION = '1.6.0';

export default function Footer() {
  const [backendVersion, setBackendVersion] = useState('...');
  const location = useLocation();
  const { theme } = useTheme();
  const isPublicPage =
    location.pathname === '/' ||
    location.pathname === '/events' ||
    location.pathname.startsWith('/events/');

  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const response = await api.get('/api/auth/version/');
        setBackendVersion(response.data.version);
      } catch {
        setBackendVersion('1.2.0');
      }
    };
    fetchVersion();
  }, []);

  return (
    <footer className="bg-white dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 transition-colors">
      {isPublicPage && (
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-slate-200 dark:border-neutral-800">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand & Description */}
            <div className="md:col-span-2 space-y-3">
              <Link to="/" className="inline-flex items-center gap-2">
                <img
                  src={
                    theme === 'dark'
                      ? '/CEAL%20Calendar%20-%20White%20-%20Full.svg'
                      : '/CEAL%20Calendar%20-%20Black%20-%20Full.svg'
                  }
                  alt="CEAL Calendar"
                  width="132"
                  height="34"
                  className="h-8 w-auto object-contain"
                />
              </Link>
              <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
                College of Engineering Attingal (CEAL), Kerala, India
              </p>
              <p className="text-sm text-slate-600 dark:text-neutral-400 max-w-md leading-relaxed">
                Centralized event and schedule management platform connecting students, college clubs,
                and academic activities across the CEAL campus.
              </p>
            </div>

            {/* Platform Navigation */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-3">
                Navigation
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Upcoming &amp; Past Events
                  </Link>
                </li>
                <li>
                  <Link
                    to="/calendar"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Interactive Calendar
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Coordinator Login
                  </Link>
                </li>
              </ul>
            </div>

            {/* Institution Links */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-3">
                Institution
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="https://www.ceal.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Official CEAL Website
                  </a>
                </li>
                <li>
                  <a
                    href="https://foss.ceal.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    FOSS CEAL
                  </a>
                </li>
                <li>
                  <a
                    href="/sitemap.xml"
                    className="text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    XML Sitemap
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between h-auto py-3 sm:h-12 gap-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-neutral-400 order-2 sm:order-1 font-medium">
            <span>&copy; {new Date().getFullYear()} CEAL Calendar &bull; College of Engineering Attingal</span>
            <span className="hidden sm:inline text-slate-300 dark:text-neutral-700">|</span>
            <p className="flex items-center gap-1.5">
              <span>Made with</span>
              <svg
                className="w-3.5 h-3.5 text-rose-500 inline fill-current flex-shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              <span>by</span>
              <a
                href="https://sreedevss.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                MT
              </a>
              <span className="text-slate-300 dark:text-neutral-700">|</span>
              <a
                href="https://foss.ceal.in/chamber/303/train.html"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-400 tracking-wide transition-colors"
              >
                TRAIN303
              </a>
            </p>
          </div>

          <div className="text-[11px] font-mono text-slate-500 dark:text-neutral-400 order-1 sm:order-2 bg-slate-100 dark:bg-neutral-800 border border-slate-200/80 dark:border-neutral-700/80 px-2.5 py-0.5 rounded-full flex items-center gap-2.5">
            <span>
              FE: <span className="text-blue-600 dark:text-blue-400 font-bold">{FRONTEND_VERSION}</span>
            </span>
            <span className="text-slate-300 dark:text-neutral-700">|</span>
            <span>
              BE: <span className="text-blue-600 dark:text-blue-400 font-bold">{backendVersion}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
