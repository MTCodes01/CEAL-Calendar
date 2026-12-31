import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';

export default function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const pillLinkClass = ({ isActive }) =>
    `h-7 px-3.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap inline-flex items-center justify-center ${
      isActive
        ? 'bg-blue-600 text-white shadow-xs'
        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-neutral-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo */}
            <Link
              to="/"
              className="flex items-center gap-2.5 flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
              aria-label="CEAL Calendar Home"
            >
              <img
                src={
                  theme === 'dark'
                    ? '/CEAL%20Calendar%20-%20White%20-%20Full.svg'
                    : '/CEAL%20Calendar%20-%20Black%20-%20Full.svg'
                }
                alt="CEAL Calendar"
                width="140"
                height="36"
                className="h-8 sm:h-9 w-auto object-contain"
              />
            </Link>

            {/* Centered Pill-Capsule Navigation (matches Calendar.jsx toolbar) */}
            <nav
              className="hidden md:flex h-9 items-center bg-slate-100 dark:bg-neutral-800/90 rounded-full p-1 border border-slate-200 dark:border-neutral-700"
              aria-label="Main navigation"
            >
              <NavLink to="/" end className={pillLinkClass}>
                Home
              </NavLink>
              <NavLink to="/events" className={pillLinkClass}>
                Events
              </NavLink>
              <NavLink to="/calendar" className={pillLinkClass}>
                Calendar
              </NavLink>
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <ThemeToggle />

              {isAuthenticated && user ? (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/profile"
                    className="h-9 px-3.5 rounded-full text-xs font-semibold border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 text-slate-700 dark:text-neutral-200 hover:bg-slate-200/70 dark:hover:bg-neutral-700 inline-flex items-center transition-colors"
                  >
                    {user.first_name || user.username}
                  </Link>
                  <Link
                    to="/calendar"
                    className="h-9 px-4 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs inline-flex items-center transition-colors"
                  >
                    Open Calendar
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="h-9 w-9 rounded-full inline-flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="h-9 px-4 rounded-full text-xs font-semibold border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 inline-flex items-center transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    to="/calendar"
                    className="h-9 px-4 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs inline-flex items-center transition-colors"
                  >
                    Explore Calendar
                  </Link>
                </div>
              )}

              {/* Mobile menu toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="md:hidden h-9 w-9 rounded-full inline-flex items-center justify-center border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 hover:bg-slate-200/70 dark:hover:bg-neutral-700 transition-colors"
                aria-expanded={mobileOpen}
                aria-controls="public-mobile-drawer"
                aria-label="Open navigation menu"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer (matches CalendarPage mobile sidebar) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/60 transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="public-mobile-drawer"
            aria-label="Mobile navigation"
            className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-neutral-900 border-l border-slate-200 dark:border-neutral-800 p-5 flex flex-col justify-between shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-neutral-800">
                <span className="text-sm font-bold text-slate-900 dark:text-white">CEAL Calendar</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-1.5">
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                        : 'text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`
                  }
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Home
                </NavLink>

                <NavLink
                  to="/events"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                        : 'text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`
                  }
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Events
                </NavLink>

                <NavLink
                  to="/calendar"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                        : 'text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`
                  }
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Calendar
                </NavLink>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-neutral-800 space-y-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full text-center px-4 py-2.5 rounded-full text-xs font-semibold border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    Profile ({user.first_name || user.username})
                  </Link>
                  <Link
                    to="/calendar"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full text-center px-4 py-2.5 rounded-full text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Open Calendar
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-center px-4 py-2 rounded-full text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full text-center px-4 py-2.5 rounded-full text-xs font-semibold border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    Login
                  </Link>
                  <Link
                    to="/calendar"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full text-center px-4 py-2.5 rounded-full text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Explore Calendar
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
