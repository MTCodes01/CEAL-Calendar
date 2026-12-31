import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import PublicNavbar from '../components/PublicNavbar';
import Pagination from '../components/Pagination';
import { SITE_URL, useSEO } from '../utils/seo';
import {
  formatEventDateRange,
  getEventStatus,
  buildCalendarJumpUrl,
} from '../utils/publicEventUtils';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [filterMode, setFilterMode] = useState('upcoming'); // 'upcoming' | 'past' | 'all'
  const [selectedClub, setSelectedClub] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'CEAL Events — College of Engineering Attingal',
        url: `${SITE_URL}/events`,
        description:
          'Directory of upcoming and historical college events, workshops, technical programs, and club activities at College of Engineering Attingal (CEAL).',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Events', item: `${SITE_URL}/events` },
        ],
      },
    ],
    []
  );

  useSEO({
    title: 'CEAL Events | Workshops, Technical Programs & Club Activities',
    description:
      'Browse upcoming and past college events, workshops, technical programs, and club activities at College of Engineering Attingal (CEAL), Kerala.',
    canonicalPath: '/events',
    jsonLd,
  });

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/api/clubs/', { signal: controller.signal })
      .then((res) => {
        const raw = res.data;
        const list = Array.isArray(raw) ? raw : raw?.results || [];
        setClubs(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadEvents() {
      setLoading(true);
      setError(false);
      try {
        const params = { page, page_size: limit };
        if (filterMode === 'upcoming') params.upcoming = 'true';
        else if (filterMode === 'past') params.upcoming = 'false';
        if (selectedClub) params.club = selectedClub;
        if (searchQuery.trim()) params.q = searchQuery.trim();

        const res = await api.get('/api/events/public/', {
          params,
          signal: controller.signal,
        });
        setEvents(res.data?.results || []);
        setTotalCount(res.data?.count ?? (res.data?.results?.length || 0));
        setTotalPages(res.data?.total_pages ?? 1);
      } catch (err) {
        if (err?.name !== 'CanceledError') {
          setError(true);
        }
      } finally {
        setLoading(false);
      }
    }
    loadEvents();
    return () => controller.abort();
  }, [filterMode, selectedClub, searchQuery, page, limit]);

  const handlePageChange = (newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLimitChange = (newLimit) => {
    setLimit(newLimit);
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
      <PublicNavbar />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex-1">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-neutral-400 mb-3">
          <ol className="flex items-center gap-2">
            <li>
              <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-slate-800 dark:text-neutral-200">Events</li>
          </ol>
        </nav>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              CEAL Campus Events &amp; Workshops
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1.5 max-w-2xl">
              Discover technical workshops, club meetups, hackathons, and academic sessions across
              College of Engineering Attingal.
            </p>
          </div>
          <Link
            to="/calendar"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-800 dark:text-neutral-100 hover:bg-slate-50 dark:hover:bg-neutral-800 text-xs sm:text-sm font-semibold shadow-xs transition-colors flex-shrink-0 self-start md:self-auto"
          >
            <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Open Interactive Calendar
          </Link>
        </div>

        {/* Pill-Capsule Filter Toolbar */}
        <div className="mb-6 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
          <div className="h-9 inline-flex items-center rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 p-1 self-start">
            {[
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Past Events' },
              { id: 'all', label: 'All Events' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterMode(tab.id);
                  setPage(1);
                }}
                className={`h-7 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterMode === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <label htmlFor="event-search" className="sr-only">
                Search events
              </label>
              <svg
                className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                id="event-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search events, venues, or clubs..."
                className="w-full h-9 pl-9 pr-4 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {clubs.length > 0 && (
              <div>
                <label htmlFor="club-filter" className="sr-only">
                  Filter by club
                </label>
                <select
                  id="club-filter"
                  value={selectedClub}
                  onChange={(e) => {
                    setSelectedClub(e.target.value);
                    setPage(1);
                  }}
                  className="w-full sm:w-48 h-9 px-3.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">All Clubs</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Event List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-52 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
              Could not load events right now.
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Please try again or open the interactive calendar.
            </p>
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
              No events found for this filter
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 mb-4">
              Try switching between Upcoming, Past Events, or clearing your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSelectedClub('');
                setSearchQuery('');
                setPage(1);
              }}
              className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((event) => {
                const clubColor = event.club?.color || '#2563eb';
                const status = getEventStatus(event.start, event.end);
                return (
                  <article
                    key={event.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-xs hover:border-blue-500/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: clubColor }}
                            aria-hidden="true"
                          />
                          {event.organizer || event.club?.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            status === 'upcoming'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                              : status === 'ongoing'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-400'
                          }`}
                        >
                          {status === 'upcoming'
                            ? 'Upcoming'
                            : status === 'ongoing'
                            ? 'Ongoing'
                            : 'Completed'}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug mb-2.5">
                        <Link
                          to={`/events/${event.slug}`}
                          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {event.title}
                        </Link>
                      </h2>

                      <div className="space-y-1.5 mb-3 text-xs text-slate-600 dark:text-neutral-300">
                        <p className="flex items-center gap-1.5 font-medium">
                          <svg className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{formatEventDateRange(event.start, event.end)}</span>
                        </p>

                        {event.location && (
                          <p className="flex items-center gap-1.5 text-slate-500 dark:text-neutral-400">
                            <svg className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="truncate">{event.location}</span>
                          </p>
                        )}
                      </div>

                      {event.description && (
                        <p className="text-sm text-slate-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                          {event.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                      <Link
                        to={`/events/${event.slug}`}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        View Event
                      </Link>
                      <Link
                        to={buildCalendarJumpUrl(event.start)}
                        className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        <span>Open in Calendar</span>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            <Pagination
              page={page}
              limit={limit}
              totalPages={totalPages}
              totalCount={totalCount}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
            />
          </>
        )}
      </div>
    </div>
  );
}
