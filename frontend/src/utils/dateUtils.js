/**
 * Validates and normalizes calendar URL query parameters.
 * Supports:
 * - ?year=2026 -> { mode: 'year', year: 2026, dateStr: '2026-01-01' }
 * - ?year=2026&week=52 -> { mode: 'week', year: 2026, week: 52, dateStr: '2026-12-20' }
 * - ?year=2026&month=12 -> { mode: 'month', year: 2026, month: 12, dateStr: '2026-12-01' }
 * - ?year=2026&month=12&day=25 -> { mode: 'day', year: 2026, month: 12, day: 25, dateStr: '2026-12-25' }
 * - ?year=2026&month=12&day=20&view=week -> { mode: 'week', year: 2026, month: 12, day: 20, dateStr: '2026-12-20' }
 * - ?date=2026-12-25 (backward-compatible) -> { mode: 'day', year: 2026, month: 12, day: 25, dateStr: '2026-12-25' }
 * Returns null if parameters are missing or invalid.
 */
export function parseCalendarParams(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search);
  const yearRaw = params.get('year');
  const monthRaw = params.get('month');
  const dayRaw = params.get('day');
  const weekRaw = params.get('week');
  const viewRaw = params.get('view')?.trim().toLowerCase();

  if (yearRaw !== null) {
    if (!/^\d{4}$/.test(yearRaw.trim())) return null;
    const year = Number(yearRaw.trim());
    if (year < 1970 || year > 2100) return null;

    // Year + Week (e.g. ?year=2026&week=52)
    if (weekRaw !== null) {
      if (monthRaw !== null || dayRaw !== null) return null;
      if (!/^\d{1,2}$/.test(weekRaw.trim())) return null;
      const week = Number(weekRaw.trim());
      if (week < 1 || week > 53) return null;

      // Week 1 starts at the Sunday on or before Jan 1 of that year
      const jan1 = new Date(year, 0, 1);
      const week1Start = new Date(year, 0, 1 - jan1.getDay());
      const target = new Date(week1Start);
      target.setDate(week1Start.getDate() + (week - 1) * 7);
      return { mode: 'week', year, week, dateStr: formatDateParam(target) };
    }

    // Year + Month (+ optional Day)
    if (monthRaw !== null) {
      if (!/^\d{1,2}$/.test(monthRaw.trim())) return null;
      const month = Number(monthRaw.trim());
      if (month < 1 || month > 12) return null;

      if (dayRaw !== null) {
        if (!/^\d{1,2}$/.test(dayRaw.trim())) return null;
        const day = Number(dayRaw.trim());
        const d = new Date(year, month - 1, day);
        if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
          return null;
        }
        const mm = String(month).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        const mode = viewRaw === 'week' ? 'week' : 'day';
        return { mode, year, month, day, dateStr: `${year}-${mm}-${dd}` };
      }

      const mm = String(month).padStart(2, '0');
      return { mode: 'month', year, month, dateStr: `${year}-${mm}-01` };
    }

    // Day without month is invalid
    if (dayRaw !== null) return null;

    return { mode: 'year', year, dateStr: `${year}-01-01` };
  }

  // Month, day, or week without year is invalid
  if (monthRaw !== null || dayRaw !== null || weekRaw !== null) {
    return null;
  }

  // Backward-compatible ?date=YYYY-MM-DD
  const dateRaw = params.get('date');
  if (dateRaw !== null) {
    const valid = parseDateParam(dateRaw);
    if (!valid) return null;
    const [y, m, d] = valid.split('-').map(Number);
    return { mode: 'day', year: y, month: m, day: d, dateStr: valid };
  }

  return null;
}

/**
 * Validates and normalizes a YYYY-MM-DD date string.
 * Returns the YYYY-MM-DD string if valid, or null otherwise.
 */
export function parseDateParam(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return trimmed;
}

/**
 * Formats a Date object as YYYY-MM-DD using its local calendar fields.
 */
export function formatDateParam(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '';
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Builds a shareable calendar query string for a given view mode and date.
 */
export function buildShareQuery(viewType, dateStr, yearOverride) {
  if (viewType === 'year' || viewType === 'multiMonthYear') {
    const y = yearOverride || (dateStr ? Number(dateStr.slice(0, 4)) : new Date().getFullYear());
    return `year=${y}`;
  }
  if (viewType === 'dayGridMonth' && dateStr) {
    const [y, m] = dateStr.split('-').map(Number);
    return `year=${y}&month=${m}`;
  }
  if (viewType === 'timeGridWeek' && dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return `year=${y}&month=${m}&day=${d}&view=week`;
  }
  if (dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return `year=${y}&month=${m}&day=${d}`;
  }
  const now = new Date();
  return `year=${now.getFullYear()}&month=${now.getMonth() + 1}&day=${now.getDate()}`;
}

/**
 * Returns true if the given URL points to the calendar (or root) with valid calendar params.
 */
export function isShareableCalendarUrl(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '',
  search = typeof window !== 'undefined' ? window.location.search : ''
) {
  if (pathname !== '/calendar' && pathname !== '/') {
    return false;
  }
  return parseCalendarParams(search) !== null;
}
