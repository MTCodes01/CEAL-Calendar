import { useMemo } from 'react';
import { formatDateParam } from '../utils/dateUtils';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function toDateKeyInTimezone(dateInput, timezone) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;
  try {
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return formatDateParam(date);
  }
}

export default function YearView({ year, events = [], timezone = 'Asia/Kolkata', onSelectMonth, onSelectDay }) {
  const todayKey = useMemo(() => toDateKeyInTimezone(new Date(), timezone), [timezone]);

  // Index events by YYYY-MM-DD and count per month for O(1) cell lookup
  const { eventsByDay, monthEventCounts } = useMemo(() => {
    const byDay = new Map();
    const monthCounts = Array(12).fill(0);

    for (const event of events) {
      const startKey = toDateKeyInTimezone(event.start, timezone);
      if (!startKey) continue;

      const endKey = event.end ? toDateKeyInTimezone(event.end, timezone) : startKey;
      const [sy, sm, sd] = startKey.split('-').map(Number);
      const [ey, em, ed] = (endKey || startKey).split('-').map(Number);

      // Clamp iteration to the displayed year to keep multi-year events fast
      const rangeStart = new Date(Math.max(new Date(sy, sm - 1, sd).getTime(), new Date(year, 0, 1).getTime()));
      const rangeEnd = new Date(Math.min(new Date(ey, em - 1, ed).getTime(), new Date(year, 11, 31).getTime()));

      // If end is midnight (00:00:00) on a later day, don't count that exclusive end day
      if (event.end && endKey !== startKey) {
        const endDateObj = new Date(event.end);
        const endTimeStr = new Intl.DateTimeFormat('en-GB', {
          timeZone: timezone || 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(endDateObj);
        if (endTimeStr === '00:00:00') {
          rangeEnd.setDate(rangeEnd.getDate() - 1);
        }
      }

      if (rangeStart > rangeEnd) continue;

      const seenMonths = new Set();
      const cursor = new Date(rangeStart);
      while (cursor <= rangeEnd) {
        const key = formatDateParam(cursor);
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(event);
        seenMonths.add(cursor.getMonth());
        cursor.setDate(cursor.getDate() + 1);
      }

      seenMonths.forEach((mIdx) => {
        monthCounts[mIdx] += 1;
      });
    }

    return { eventsByDay: byDay, monthEventCounts: monthCounts };
  }, [events, year, timezone]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
      {MONTH_NAMES.map((monthName, monthIndex) => {
        const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();
        const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
        const monthCount = monthEventCounts[monthIndex];

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
          cells.push(null);
        }
        for (let d = 1; d <= daysInMonth; d++) {
          cells.push(d);
        }

        return (
          <div
            key={monthName}
            className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-3.5 shadow-xs hover:border-slate-300 dark:hover:border-neutral-700 transition-colors flex flex-col"
          >
            {/* Month Header */}
            <button
              type="button"
              onClick={() => onSelectMonth?.(year, monthIndex + 1)}
              className="flex items-center justify-between mb-2.5 px-1 py-0.5 rounded-md hover:bg-slate-50 dark:hover:bg-neutral-800/70 transition-colors text-left group"
              title={`Open ${monthName} ${year}`}
            >
              <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {monthName}
              </span>
              {monthCount > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800/60">
                  {monthCount} {monthCount === 1 ? 'event' : 'events'}
                </span>
              )}
            </button>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {WEEKDAYS.map((wd, idx) => (
                <div
                  key={idx}
                  className="text-center text-[10px] font-semibold text-slate-400 dark:text-neutral-500 py-0.5"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="h-8" />;
                }

                const mm = String(monthIndex + 1).padStart(2, '0');
                const dd = String(day).padStart(2, '0');
                const dayKey = `${year}-${mm}-${dd}`;
                const dayEvents = eventsByDay.get(dayKey) || [];
                const isToday = dayKey === todayKey;
                const hasEvents = dayEvents.length > 0;
                const tooltip = hasEvents
                  ? `${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}: ${dayEvents.map((e) => e.title).join(', ')}`
                  : `View ${monthName} ${day}, ${year}`;

                return (
                  <button
                    key={dayKey}
                    type="button"
                    onClick={() => onSelectDay?.(dayKey)}
                    title={tooltip}
                    className={`h-8 rounded-lg flex flex-col items-center justify-center relative text-xs transition-colors ${
                      isToday
                        ? 'bg-blue-600 text-white font-bold shadow-xs hover:bg-blue-700'
                        : hasEvents
                        ? 'bg-slate-100/90 dark:bg-neutral-800/90 text-slate-900 dark:text-white font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50'
                        : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="leading-none">{day}</span>
                    {hasEvents && (
                      <div className="flex items-center justify-center gap-0.5 mt-0.5 max-w-full px-0.5">
                        {dayEvents.slice(0, 3).map((ev, dotIdx) => (
                          <span
                            key={`${ev.id}-${dotIdx}`}
                            className="w-1 h-1 rounded-full flex-shrink-0"
                            style={{
                              backgroundColor: isToday ? '#ffffff' : (ev.club?.color || '#3b82f6'),
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
