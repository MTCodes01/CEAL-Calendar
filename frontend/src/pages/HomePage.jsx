import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import PublicNavbar from '../components/PublicNavbar';
import { SITE_URL, useSEO } from '../utils/seo';
import {
  formatEventDateRange,
  formatEventDate,
  formatEventTime,
  buildCalendarJumpUrl,
} from '../utils/publicEventUtils';

const FEATURES = [
  {
    title: 'Centralized Calendar',
    description:
      'Discover college events and activities across departments and student chapters in one unified schedule.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    ),
  },
  {
    title: 'Event Management',
    description:
      'Organize and manage college programs with role-based club permissions, conflict visibility, and audit trails.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
      />
    ),
  },
  {
    title: 'Club Activities',
    description:
      'Stay updated with activities conducted by college clubs, sub-clubs, and cross-club collaborations at CEAL.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
      />
    ),
  },
  {
    title: 'Upcoming Events',
    description:
      'Discover workshops, competitions, hackathons, and technical programs happening across the campus.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M13 10V3L4 14h7v7l9-11h-7z"
      />
    ),
  },
  {
    title: 'Academic Activities',
    description:
      'Keep track of important academic schedules, seminars, and institutional milestones without missing deadlines.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
      />
    ),
  },
  {
    title: 'Easy Accessibility',
    description:
      'Access the platform from desktop and mobile devices with responsive views, dark mode, and shareable links.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
      />
    ),
  },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [selectedClubSlug, setSelectedClubSlug] = useState('all');
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);

  const homepageJsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'CEAL Calendar — College of Engineering Attingal',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/CEAL%20Calendar%20-%20Main.png`,
        parentOrganization: {
          '@type': 'CollegeOrUniversity',
          name: 'College of Engineering Attingal',
          url: 'https://www.ceal.in',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Attingal',
            addressRegion: 'Kerala',
            addressCountry: 'IN',
          },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'CEAL Calendar',
        url: `${SITE_URL}/`,
        description:
          'Centralized event and schedule management platform for College of Engineering Attingal (CEAL), Kerala, India.',
      },
    ],
    []
  );

  useSEO({
    title: 'CEAL Calendar | College Events & Academic Calendar – CEAL',
    description:
      'Discover college events, workshops, technical programs, club activities and academic schedules at College of Engineering Attingal with CEAL Calendar.',
    canonicalPath: '/',
    jsonLd: homepageJsonLd,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPublicData() {
      setLoadingEvents(true);
      setEventsError(false);
      try {
        const [eventsRes, clubsRes] = await Promise.allSettled([
          api.get('/api/events/public/', {
            params: { upcoming: 'true', limit: 20 },
            signal: controller.signal,
          }),
          api.get('/api/clubs/', { signal: controller.signal }),
        ]);

        if (eventsRes.status === 'fulfilled') {
          const list = eventsRes.value.data?.results || [];
          setEvents(Array.isArray(list) ? list : []);
        } else if (eventsRes.reason?.name !== 'CanceledError') {
          setEventsError(true);
        }

        if (clubsRes.status === 'fulfilled') {
          const rawClubs = clubsRes.value.data;
          const clubList = Array.isArray(rawClubs) ? rawClubs : rawClubs?.results || [];
          setClubs(Array.isArray(clubList) ? clubList : []);
        }
      } catch {
        setEventsError(true);
      } finally {
        setLoadingEvents(false);
      }
    }

    fetchPublicData();
    return () => controller.abort();
  }, []);

  const upcomingSix = useMemo(() => events.slice(0, 6), [events]);

  const previewEvents = useMemo(() => {
    if (selectedClubSlug === 'all') return events.slice(0, 5);
    return events
      .filter(
        (ev) =>
          ev.club?.slug === selectedClubSlug ||
          ev.collaborating_clubs?.some((c) => c.slug === selectedClubSlug)
      )
      .slice(0, 5);
  }, [events, selectedClubSlug]);

  // Mini-calendar grid with month switching
  const calendarGrid = useMemo(() => {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const year = target.getFullYear();
    const month = target.getMonth();
    const firstDay = target.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = target.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const eventDayMap = new Map();
    events.forEach((ev) => {
      const d = new Date(ev.start);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const dayNum = d.getDate();
        if (!eventDayMap.has(dayNum)) eventDayMap.set(dayNum, []);
        eventDayMap.get(dayNum).push(ev);
      }
    });

    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const isToday =
        day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      cells.push({
        day,
        isToday,
        dayEvents: eventDayMap.get(day) || [],
      });
    }
    return { monthLabel, cells };
  }, [events, monthOffset]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="border-b border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3">
                <img
                  src="/CEAL%20Calendar%20-%20Main.svg"
                  alt="CEAL Calendar Emblem"
                  width="28"
                  height="42"
                  fetchpriority="high"
                  className="h-9 w-auto flex-shrink-0"
                />
                <span className="text-sm font-semibold text-slate-600 dark:text-neutral-300">
                  College of Engineering Attingal
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.08]">
                Everything Happening at CEAL, In One Calendar.
              </h1>

              <p className="text-sm sm:text-lg text-slate-600 dark:text-neutral-300 max-w-xl leading-relaxed">
                Unified campus scheduling for College of Engineering Attingal, Kerala. Track
                technical workshops, club meetups, hackathons, and academic milestones across every
                department and student chapter.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/calendar"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Explore Calendar
                </Link>

                {isAuthenticated ? (
                  <Link
                    to="/profile"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 text-slate-800 dark:text-neutral-100 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-sm font-semibold transition-colors"
                  >
                    Manage Profile
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 text-slate-800 dark:text-neutral-100 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-sm font-semibold transition-colors"
                  >
                    Login
                  </Link>
                )}

                <Link
                  to="/events"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Browse Public Events &rarr;
                </Link>
              </div>
            </div>

            {/* Hero Visual: Interactive Month Mini-Calendar Card (matches Calendar.jsx controls) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-4 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-neutral-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {calendarGrid.monthLabel}
                  </span>
                  <div className="h-8 flex items-center bg-slate-100 dark:bg-neutral-800/90 rounded-full p-0.5 border border-slate-200 dark:border-neutral-700">
                    <button
                      type="button"
                      onClick={() => setMonthOffset((m) => m - 1)}
                      aria-label="Previous month"
                      className="h-6.5 w-7 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <div className="w-px h-3.5 bg-slate-200 dark:bg-neutral-700 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => setMonthOffset((m) => m + 1)}
                      aria-label="Next month"
                      className="h-6.5 w-7 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500 py-1"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarGrid.cells.map((cell, idx) => {
                    if (!cell) {
                      return <div key={`empty-${idx}`} className="h-9 rounded-lg" />;
                    }
                    const hasEvents = cell.dayEvents.length > 0;
                    const dots = cell.dayEvents.slice(0, 3);
                    return (
                      <div
                        key={cell.day}
                        className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-medium border transition-colors tabular-nums ${
                          cell.isToday
                            ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-xs'
                            : hasEvents
                            ? 'bg-slate-50 dark:bg-neutral-900 text-slate-900 dark:text-white border-slate-200 dark:border-neutral-800 font-semibold'
                            : 'text-slate-600 dark:text-neutral-400 border-transparent'
                        }`}
                        title={hasEvents ? cell.dayEvents.map((e) => e.title).join(', ') : undefined}
                      >
                        <span>{cell.day}</span>
                        {hasEvents && (
                          <span className="flex items-center gap-0.5 mt-0.5" aria-hidden="true">
                            {dots.map((ev) => (
                              <span
                                key={ev.id}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{
                                  backgroundColor: cell.isToday ? '#ffffff' : ev.club?.color || '#2563eb',
                                }}
                              />
                            ))}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-neutral-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {clubs.slice(0, 4).map((club) => (
                      <span key={club.id} className="inline-flex items-center gap-1.5 font-medium">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: club.color || '#2563eb' }}
                          aria-hidden="true"
                        />
                        {club.name}
                      </span>
                    ))}
                  </div>
                  <Link
                    to="/calendar"
                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline ml-auto"
                  >
                    Full View &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS SECTION */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Upcoming Events
            </h2>
            <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
              Workshops, technical programs, and club activities at College of Engineering Attingal.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex-shrink-0"
          >
            View all events &rarr;
          </Link>
        </div>

        {loadingEvents ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 animate-pulse"
              >
                <div className="h-4 w-24 bg-slate-200 dark:bg-neutral-800 rounded-full mb-4" />
                <div className="h-5 w-3/4 bg-slate-200 dark:bg-neutral-800 rounded mb-3" />
                <div className="h-3 w-full bg-slate-100 dark:bg-neutral-800/60 rounded mb-2" />
                <div className="h-3 w-2/3 bg-slate-100 dark:bg-neutral-800/60 rounded" />
              </div>
            ))}
          </div>
        ) : eventsError ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-neutral-300">
              Unable to load upcoming events right now.
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 mb-4">
              You can still open the interactive calendar to view the campus schedule.
            </p>
            <Link
              to="/calendar"
              className="inline-flex items-center px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              Open Calendar
            </Link>
          </div>
        ) : upcomingSix.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
              No upcoming public events scheduled right now
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 mb-4">
              Check past events or open the full calendar to browse previous college activities.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/events"
                className="px-4 py-2 rounded-full border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
              >
                View Past Events
              </Link>
              <Link
                to="/calendar"
                className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Explore Calendar
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcomingSix.map((event) => {
              const clubColor = event.club?.color || '#2563eb';
              return (
                <article
                  key={event.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-xs hover:border-blue-500/60 dark:hover:border-blue-500/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: clubColor }}
                          aria-hidden="true"
                        />
                        {event.organizer || event.club?.name || 'CEAL'}
                      </span>
                      {event.location && (
                        <span className="text-xs text-slate-500 dark:text-neutral-400 truncate max-w-[150px]">
                          {event.location}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug mb-1.5">
                      <Link
                        to={`/events/${event.slug}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        {event.title}
                      </Link>
                    </h3>

                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-2.5">
                      {formatEventDateRange(event.start, event.end)}
                    </p>

                    {event.description && (
                      <p className="text-sm text-slate-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {event.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                    <Link
                      to={`/events/${event.slug}`}
                      className="font-semibold text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      Event details
                    </Link>
                    <Link
                      to={buildCalendarJumpUrl(event.start)}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View on calendar
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* CAMPUS SCHEDULE PREVIEW SECTION */}
      <section className="border-y border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Campus Schedule Preview
              </h2>
              <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
                Filter upcoming public events by club or open the full interactive calendar.
              </p>
            </div>

            {/* Pill-Capsule Club Filter Bar (scrollable on mobile) */}
            <div
              className="flex items-center gap-1 bg-slate-100 dark:bg-neutral-800/90 rounded-full p-1 border border-slate-200 dark:border-neutral-700 overflow-x-auto max-w-full"
              role="group"
              aria-label="Filter preview by club"
            >
              <button
                type="button"
                onClick={() => setSelectedClubSlug('all')}
                className={`h-7 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap flex-shrink-0 ${
                  selectedClubSlug === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              {clubs.slice(0, 6).map((club) => {
                const active = selectedClubSlug === club.slug;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setSelectedClubSlug(club.slug)}
                    className={`h-7 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap flex-shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {club.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Agenda Container: Stacked Cards on Mobile, Table on Desktop */}
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden shadow-xs">
            {previewEvents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-neutral-400">
                No upcoming public events match this filter.{' '}
                <Link to="/calendar" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Explore Full Calendar
                </Link>
              </div>
            ) : (
              <>
                {/* Mobile Stacked List */}
                <ul className="md:hidden divide-y divide-slate-200 dark:divide-neutral-800">
                  {previewEvents.map((ev) => (
                    <li key={ev.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500 dark:text-neutral-400 tabular-nums">
                          {formatEventDate(ev.start)} &bull; {formatEventTime(ev.start)}
                        </span>
                        <Link
                          to={`/events/${ev.slug}`}
                          className="px-3 py-1 rounded-full border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-blue-600 dark:text-blue-400"
                        >
                          Open
                        </Link>
                      </div>
                      <Link
                        to={`/events/${ev.slug}`}
                        className="block text-sm font-bold text-slate-900 dark:text-white"
                      >
                        {ev.title}
                      </Link>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-neutral-300">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: ev.club?.color || '#2563eb' }}
                            aria-hidden="true"
                          />
                          {ev.organizer || ev.club?.name}
                        </span>
                        <span className="truncate">{ev.location || 'CEAL Campus'}</span>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                        <th scope="col" className="py-3 px-6">Time</th>
                        <th scope="col" className="py-3 px-6">Event Title</th>
                        <th scope="col" className="py-3 px-6">Club</th>
                        <th scope="col" className="py-3 px-6">Venue</th>
                        <th scope="col" className="py-3 px-6 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 text-sm">
                      {previewEvents.map((ev) => (
                        <tr
                          key={ev.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/70 transition-colors"
                        >
                          <td className="py-3.5 px-6 whitespace-nowrap text-xs font-medium text-slate-600 dark:text-neutral-300 tabular-nums">
                            {formatEventDate(ev.start)} &bull; {formatEventTime(ev.start)}
                          </td>
                          <td className="py-3.5 px-6 font-semibold text-slate-900 dark:text-white">
                            <Link
                              to={`/events/${ev.slug}`}
                              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                              {ev.title}
                            </Link>
                          </td>
                          <td className="py-3.5 px-6 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-neutral-300">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full flex-shrink-0"
                                style={{ backgroundColor: ev.club?.color || '#2563eb' }}
                                aria-hidden="true"
                              />
                              {ev.organizer || ev.club?.name}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 whitespace-nowrap text-xs text-slate-500 dark:text-neutral-400">
                            {ev.location || 'CEAL Campus'}
                          </td>
                          <td className="py-3.5 px-6 whitespace-nowrap text-right">
                            <Link
                              to={`/events/${ev.slug}`}
                              className="inline-flex items-center px-3 py-1 rounded-full border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                            >
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="mt-5 flex justify-end">
            <Link
              to="/calendar"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
            >
              Explore Full Calendar &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Built for Campus Clarity
          </h2>
          <p className="text-sm text-slate-600 dark:text-neutral-400 mt-2">
            Engineered for students, club leads, and faculty at College of Engineering Attingal to
            keep technical events, workshops, and academic schedules organized.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-xs"
            >
              <div className="w-9 h-9 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  {feature.icon}
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                {feature.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section className="border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                About CEAL Calendar
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-neutral-300 leading-relaxed">
                CEAL Calendar is a centralized event and schedule management platform designed for
                the College of Engineering Attingal community. It brings college events, club
                activities, workshops and important schedules together in one accessible platform,
                helping students stay informed and connected.
              </p>
              <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
                Discover college events in Attingal, engineering college events in Kerala,
                workshops at CEAL, and technical events at CEAL on one shared college academic
                calendar.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
              <Link
                to="/calendar"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                Explore Full Calendar
              </Link>
              <a
                href="https://www.ceal.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 text-sm font-semibold transition-colors"
              >
                <span>Visit ceal.in</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
