/**
 * Formatting and URL helpers for public event pages.
 */

export function formatEventDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatEventTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatEventDateRange(startIso, endIso) {
  if (!startIso) return '';
  const start = new Date(startIso);
  const end = endIso ? new Date(endIso) : null;
  if (Number.isNaN(start.getTime())) return '';

  const sameDay =
    end &&
    !Number.isNaN(end.getTime()) &&
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  if (sameDay) {
    return `${formatEventDate(startIso)} • ${formatEventTime(startIso)} – ${formatEventTime(endIso)}`;
  }

  if (end && !Number.isNaN(end.getTime())) {
    return `${formatEventDate(startIso)}, ${formatEventTime(startIso)} – ${formatEventDate(endIso)}, ${formatEventTime(endIso)}`;
  }

  return `${formatEventDate(startIso)} • ${formatEventTime(startIso)}`;
}

export function getEventStatus(startIso, endIso) {
  const now = Date.now();
  const start = startIso ? new Date(startIso).getTime() : 0;
  const end = endIso ? new Date(endIso).getTime() : start;

  if (end < now) return 'completed';
  if (start <= now && end >= now) return 'ongoing';
  return 'upcoming';
}

export function buildCalendarJumpUrl(startIso) {
  if (!startIso) return '/calendar';
  const d = new Date(startIso);
  if (Number.isNaN(d.getTime())) return '/calendar';
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return `/calendar?year=${year}&month=${month}&day=${day}`;
}

export function toSafeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}
