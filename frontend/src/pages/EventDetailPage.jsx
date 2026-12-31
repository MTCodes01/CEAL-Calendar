import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import PublicNavbar from '../components/PublicNavbar';
import { DEFAULT_OG_IMAGE, SITE_URL, useSEO } from '../utils/seo';
import {
  formatEventDateRange,
  getEventStatus,
  buildCalendarJumpUrl,
  toSafeExternalUrl,
} from '../utils/publicEventUtils';
import { getContrastColor } from '../utils/colorUtils';

export default function EventDetailPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [relatedEvents, setRelatedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadEvent() {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await api.get(`/api/events/public/${encodeURIComponent(slug)}/`, {
          signal: controller.signal,
        });
        setEvent(res.data?.event || null);
        setRelatedEvents(res.data?.related_events || []);
      } catch (err) {
        if (err?.name !== 'CanceledError') {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
      }
    }
    loadEvent();
    return () => controller.abort();
  }, [slug]);

  const seoConfig = useMemo(() => {
    if (!event) {
      return {
        title: notFound ? 'Event Not Found | CEAL Calendar' : 'Event Details | CEAL Calendar',
        description:
          'View public event details, schedule, venue, and organizer information at College of Engineering Attingal.',
        canonicalPath: `/events/${slug}`,
        robots: notFound ? 'noindex, follow' : 'index, follow',
      };
    }

    const eventUrl = `${SITE_URL}/events/${event.slug}`;
    const desc =
      event.description?.trim() ||
      `${event.title} organized by ${event.organizer || event.club?.name || 'CEAL'} at College of Engineering Attingal.`;

    const eventSchema = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: event.title,
      description: desc,
      startDate: event.start,
      endDate: event.end,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      url: eventUrl,
      image: [DEFAULT_OG_IMAGE],
      organizer: {
        '@type': 'Organization',
        name: event.organizer || event.club?.name || 'College of Engineering Attingal',
        url: SITE_URL,
      },
      ...(event.location
        ? {
            location: {
              '@type': 'Place',
              name: event.location,
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'College of Engineering Attingal',
                addressLocality: 'Attingal',
                addressRegion: 'Kerala',
                addressCountry: 'IN',
              },
            },
          }
        : {}),
    };

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Events', item: `${SITE_URL}/events` },
        { '@type': 'ListItem', position: 3, name: event.title, item: eventUrl },
      ],
    };

    return {
      title: `${event.title} | CEAL Calendar`,
      description: desc.slice(0, 160),
      canonicalPath: `/events/${event.slug}`,
      ogType: 'event',
      jsonLd: [eventSchema, breadcrumbSchema],
    };
  }, [event, notFound, slug]);

  useSEO(seoConfig);

  const status = event ? getEventStatus(event.start, event.end) : null;
  const clubColor = event?.club?.color || '#2563eb';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
      <PublicNavbar />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-neutral-400 mb-6">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/events" className="hover:text-blue-600 dark:hover:text-blue-400">
                Events
              </Link>
            </li>
            {event && (
              <>
                <li aria-hidden="true">/</li>
                <li className="font-semibold text-slate-800 dark:text-neutral-200 truncate max-w-[260px]">
                  {event.title}
                </li>
              </>
            )}
          </ol>
        </nav>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 animate-pulse space-y-4">
            <div className="h-5 w-28 bg-slate-200 dark:bg-neutral-800 rounded" />
            <div className="h-8 w-2/3 bg-slate-200 dark:bg-neutral-800 rounded" />
            <div className="h-4 w-1/2 bg-slate-100 dark:bg-neutral-800/60 rounded" />
            <div className="h-24 w-full bg-slate-100 dark:bg-neutral-800/60 rounded" />
          </div>
        ) : notFound || !event ? (
          <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Event Not Found
            </h1>
            <p className="text-sm text-slate-600 dark:text-neutral-400 mb-6">
              The requested event may have been removed or the link is incorrect.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                to="/events"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                Browse All Events
              </Link>
              <Link
                to="/calendar"
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-sm font-semibold"
              >
                Open Calendar
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            <article className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span
                  className="inline-flex items-center px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wide"
                  style={{
                    backgroundColor: clubColor,
                    color: getContrastColor(clubColor),
                  }}
                >
                  {event.organizer || event.club?.name}
                </span>

                {event.collaborating_clubs?.map((collab) => (
                  <span
                    key={collab.id}
                    className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-300"
                  >
                    with {collab.name}
                  </span>
                ))}

                <span
                  className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${
                    status === 'upcoming'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : status === 'ongoing'
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-400'
                  }`}
                >
                  {status === 'upcoming'
                    ? 'Upcoming Event'
                    : status === 'ongoing'
                    ? 'Happening Now'
                    : 'Completed Event'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">
                {event.title}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 mb-6">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1">
                    Date &amp; Time
                  </h2>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {formatEventDateRange(event.start, event.end)}
                  </p>
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1">
                    Venue
                  </h2>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {event.location || 'College of Engineering Attingal'}
                  </p>
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1">
                    Organizer
                  </h2>
                  <p className="text-sm font-medium text-slate-800 dark:text-neutral-200">
                    {event.organizer || event.club?.name}
                    {event.club?.parent_name ? ` (${event.club.parent_name})` : ''}
                  </p>
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1">
                    Institution
                  </h2>
                  <p className="text-sm font-medium text-slate-800 dark:text-neutral-200">
                    College of Engineering Attingal, Kerala
                  </p>
                </div>
              </div>

              {event.description && (
                <div className="prose prose-slate dark:prose-invert max-w-none mb-8">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                    About This Event
                  </h2>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
                    {event.description}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
                {toSafeExternalUrl(event.registration_url) && (
                  <a
                    href={toSafeExternalUrl(event.registration_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
                  >
                    <span>Register Now</span>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                )}
                {toSafeExternalUrl(event.website_url) && (
                  <a
                    href={toSafeExternalUrl(event.website_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-sm font-semibold transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                    </svg>
                    <span>Visit Website</span>
                  </a>
                )}
                <Link
                  to={buildCalendarJumpUrl(event.start)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
                >
                  View on Full Calendar
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 text-sm font-semibold transition-colors"
                >
                  &larr; All CEAL Events
                </Link>
              </div>
            </article>

            {/* Related Events */}
            {relatedEvents.length > 0 && (
              <section aria-labelledby="related-events-heading">
                <h2
                  id="related-events-heading"
                  className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-4"
                >
                  Related CEAL Events
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {relatedEvents.map((rel) => (
                    <article
                      key={rel.id}
                      className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 hover:border-blue-500/60 transition-colors"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400 mb-1">
                        {rel.organizer || rel.club?.name}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">
                        <Link to={`/events/${rel.slug}`} className="hover:underline">
                          {rel.title}
                        </Link>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        {formatEventDateRange(rel.start, rel.end)}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
