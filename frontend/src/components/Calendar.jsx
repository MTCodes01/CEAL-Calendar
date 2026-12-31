// @ts-nocheck
import { useRef, forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import momentTimezonePlugin from '@fullcalendar/moment-timezone';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { getContrastColor } from '../utils/colorUtils';
import { formatDateParam } from '../utils/dateUtils';
import YearView from './YearView';

const Calendar = forwardRef(({ events, userColor = '#3779e6', timeFormat = '12h', selectable = true, timezone = 'Asia/Kolkata', initialDate, initialView = 'dayGridMonth', onEventClick, onDateSelect, onDatesSet, onEventDrop, onEventResize, onViewDateChange }, ref) => {
  const calendarRef = useRef(/** @type {any} */ (null));
  const [currentDate, setCurrentDate] = useState(() => (initialDate ? new Date(`${initialDate}T12:00:00`) : new Date()));
  const [currentView, setCurrentView] = useState(initialView);
  const [mountDate, setMountDate] = useState(initialDate);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const switchToView = (targetView, targetDateStr) => {
    if (targetView === 'year') {
      const y = targetDateStr ? Number(targetDateStr.slice(0, 4)) : currentDate.getFullYear();
      const nextDate = new Date(y, 0, 1);
      setCurrentDate(nextDate);
      setCurrentView('year');
      setMountDate(`${y}-01-01`);
      onViewDateChange?.(`${y}-01-01`, 'year');
      onDatesSet?.(new Date(y, 0, 1), new Date(y + 1, 0, 1));
      return;
    }

    if (currentView === 'year') {
      const fallbackDate = targetDateStr || formatDateParam(currentDate);
      setMountDate(fallbackDate);
      setCurrentDate(new Date(`${fallbackDate}T12:00:00`));
      setCurrentView(targetView);
      return;
    }

    const api = calendarRef.current?.getApi();
    if (api) {
      if (targetDateStr) {
        api.changeView(targetView, targetDateStr);
      } else {
        api.changeView(targetView);
      }
    }
  };

  const handlePrev = () => {
    if (currentView === 'year') {
      const prevYear = currentDate.getFullYear() - 1;
      switchToView('year', `${prevYear}-01-01`);
    } else {
      calendarRef.current?.getApi()?.prev();
    }
  };

  const handleNext = () => {
    if (currentView === 'year') {
      const nextYear = currentDate.getFullYear() + 1;
      switchToView('year', `${nextYear}-01-01`);
    } else {
      calendarRef.current?.getApi()?.next();
    }
  };

  const handleToday = () => {
    if (currentView === 'year') {
      const nowYear = new Date().getFullYear();
      switchToView('year', `${nowYear}-01-01`);
    } else {
      calendarRef.current?.getApi()?.today();
    }
  };

  useImperativeHandle(ref, () => ({
    getApi: () => calendarRef.current?.getApi(),
    changeView: switchToView,
  }));

  const calendarEvents = events.map((event) => ({
    id: event.id,
    title: event.title,
    start: event.start,
    end: event.end,
    backgroundColor: event.club.color,
    borderColor: event.club.color,
    editable: isMobile ? false : event.editable,
    startEditable: isMobile ? false : event.startEditable,
    durationEditable: isMobile ? false : event.durationEditable,
    resourceEditable: isMobile ? false : event.resourceEditable,
    extendedProps: {
      description: event.description,
      location: event.location,
      website_url: event.website_url || '',
      registration_url: event.registration_url || '',
      club: event.club,
      created_by: event.created_by,
      created_by_name: event.created_by_name,
    },
  }));

  return (
    <div className="flex flex-col relative w-full h-full">
      <style>{`
        .fc-highlight {
          background-color: var(--fc-highlight-color, ${userColor}) !important;
          opacity: 0.35 !important;
          border-radius: 4px !important;
          transition: background-color 0.1s ease;
        }
        .fc-event-mirror,
        .fc .fc-event-mirror {
          box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.95), 0 12px 24px -4px rgba(0,0,0,0.35) !important;
        }
        .calendar-header-datepicker-wrapper {
          width: auto !important;
        }
        .react-datepicker-popper {
          z-index: 50 !important;
          padding-top: 6px !important;
        }
        
        /* Force DatePicker month grid layout */
        .calendar-header-popup {
          width: 250px !important;
          font-family: inherit !important;
        }
        .calendar-header-popup .react-datepicker__month-container {
          width: 100% !important;
        }
        .calendar-header-popup .react-datepicker__month-wrapper {
          display: flex !important;
          flex-wrap: nowrap !important;
          justify-content: space-evenly !important;
          padding: 0.25rem !important;
        }
        .calendar-header-popup .react-datepicker__month-text {
          flex: 1 1 0px !important;
          width: auto !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 0.5rem 0 !important;
          margin: 0.125rem !important;
        }
        /* Center DatePicker popup header arrows vertically */
        .calendar-header-popup .react-datepicker__navigation {
          top: 12px !important;
        }
        /* Fix FullCalendar sticky headers overlapping with our custom sticky header on Desktop */
        @media (min-width: 768px) {
          .fc .fc-scrollgrid-section-header.fc-scrollgrid-section-sticky > * {
            top: 65px !important;
            z-index: 10 !important;
          }
          .fc .fc-scrollgrid-section-all-day.fc-scrollgrid-section-sticky > * {
            top: 102px !important; /* 65px custom header + approx 37px day header */
            z-index: 10 !important;
          }
        }
      `}</style>
      
      {/* Mobile Sticky Header (Hidden on Desktop) */}
      <div className="flex md:hidden sticky top-0 z-10 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border border-slate-200 dark:border-neutral-800 rounded-2xl p-2.5 mb-2.5 shadow-xs flex-col items-center gap-2 transition-colors">
        
        {/* Row 1: < Title > */}
        <div className="flex items-center justify-between gap-2 w-full">
          <button 
            onClick={handlePrev}
            className="h-9 w-9 flex items-center justify-center rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 transition-colors flex-shrink-0"
            aria-label="Previous"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          
          <div className="text-slate-900 dark:text-white flex items-center justify-center relative min-w-0">
            {currentView === 'year' ? (
              <span className="h-9 px-3.5 rounded-full bg-slate-100 dark:bg-neutral-800/90 border border-slate-200 dark:border-neutral-700 font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap">
                <svg className="w-3.5 h-3.5 opacity-70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {currentDate.getFullYear()}
              </span>
            ) : (
              <DatePicker
                selected={currentDate}
                onChange={(date) => {
                  if (date) calendarRef.current?.getApi()?.gotoDate(date);
                }}
                dateFormat="MMMM yyyy"
                showMonthYearPicker
                popperPlacement="bottom"
                wrapperClassName="calendar-header-datepicker-wrapper"
                calendarClassName="calendar-header-popup"
                customInput={
                  <button className="h-9 px-3.5 rounded-full bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 font-semibold text-sm flex items-center gap-2 outline-none transition-colors whitespace-nowrap">
                    {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    <svg className="w-3.5 h-3.5 opacity-50 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                }
              />
            )}
          </div>

          <button 
            onClick={handleNext}
            className="h-9 w-9 flex items-center justify-center rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 transition-colors flex-shrink-0"
            aria-label="Next"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>

        {/* Row 2: Today | Views */}
        <div className="flex items-center gap-2 w-full">
          <button 
            onClick={handleToday}
            className="h-9 px-3 text-xs font-semibold rounded-full bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 transition-colors flex-shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <svg className="w-3.5 h-3.5 opacity-70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Today
          </button>

          <div className="w-px h-5 bg-slate-200 dark:bg-neutral-700 flex-shrink-0" />

          <div className="h-9 flex flex-1 bg-slate-100 dark:bg-neutral-800/90 rounded-full p-1 border border-slate-200 dark:border-neutral-700 items-center">
            {['year', 'dayGridMonth', 'timeGridWeek', 'timeGridDay'].map((view) => (
              <button
                key={view}
                onClick={() => switchToView(view)}
                className={`flex-1 h-7 flex items-center justify-center text-xs font-semibold rounded-full transition-colors ${
                  currentView === view 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {view === 'year' ? 'Year' : view === 'dayGridMonth' ? 'Month' : view === 'timeGridWeek' ? 'Week' : 'Day'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Sticky Header (Hidden on Mobile) */}
      <div className="hidden md:flex sticky top-0 z-20 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border border-slate-200 dark:border-neutral-800 px-2.5 lg:px-3 py-2 rounded-full shadow-xs items-center justify-between gap-2 lg:gap-4 transition-colors">
        
        {/* Left: Prev/Next/Today */}
        <div className="flex items-center gap-1.5 lg:gap-2 flex-shrink-0">
          <div className="h-9 flex items-center bg-slate-100 dark:bg-neutral-800/90 rounded-full p-1 border border-slate-200 dark:border-neutral-700">
            <button 
              onClick={handlePrev}
              className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 transition-colors"
              aria-label="Previous"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="w-px h-3.5 bg-slate-200 dark:bg-neutral-700 mx-0.5" />
            <button 
              onClick={handleNext}
              className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 transition-colors"
              aria-label="Next"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <button 
            onClick={handleToday}
            className="h-9 px-3 lg:px-3.5 text-xs font-semibold rounded-full bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <svg className="w-3.5 h-3.5 opacity-70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Today
          </button>
        </div>

        {/* Center: Title / DatePicker */}
        <div className="text-slate-900 dark:text-white flex items-center justify-center relative min-w-0">
          {currentView === 'year' ? (
            <span className="h-9 px-3.5 lg:px-4 rounded-full bg-slate-100 dark:bg-neutral-800/90 border border-slate-200 dark:border-neutral-700 font-semibold text-xs lg:text-sm inline-flex items-center gap-2 whitespace-nowrap">
              <svg className="w-3.5 h-3.5 opacity-70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {currentDate.getFullYear()}
            </span>
          ) : (
            <DatePicker
              selected={currentDate}
              onChange={(date) => {
                if (date) calendarRef.current?.getApi()?.gotoDate(date);
              }}
              dateFormat="MMMM yyyy"
              showMonthYearPicker
              popperPlacement="bottom"
              wrapperClassName="calendar-header-datepicker-wrapper"
              calendarClassName="calendar-header-popup"
              customInput={
                <button className="h-9 px-3.5 lg:px-4 rounded-full bg-slate-100 dark:bg-neutral-800/90 hover:bg-slate-200/70 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 font-semibold text-xs lg:text-sm flex items-center gap-2 outline-none transition-colors whitespace-nowrap">
                  {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  <svg className="w-3.5 h-3.5 opacity-50 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                </button>
              }
            />
          )}
        </div>

        {/* Right: Views */}
        <div className="h-9 flex bg-slate-100 dark:bg-neutral-800/90 rounded-full p-1 border border-slate-200 dark:border-neutral-700 flex-shrink-0 items-center">
          {['year', 'dayGridMonth', 'timeGridWeek', 'timeGridDay'].map((view) => (
            <button
              key={view}
              onClick={() => switchToView(view)}
              className={`h-7 px-2.5 lg:px-3 text-xs font-semibold rounded-full transition-colors whitespace-nowrap flex items-center justify-center ${
                currentView === view 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {view === 'year' ? 'Year' : view === 'dayGridMonth' ? 'Month' : view === 'timeGridWeek' ? 'Week' : 'Day'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-1 md:mt-0 pt-0 md:pt-4">
        {currentView === 'year' ? (
          <YearView
            year={currentDate.getFullYear()}
            events={events}
            timezone={timezone}
            onSelectMonth={(y, m) => {
              const mm = String(m).padStart(2, '0');
              switchToView('dayGridMonth', `${y}-${mm}-01`);
            }}
            onSelectDay={(dayKey) => {
              switchToView('timeGridDay', dayKey);
            }}
          />
        ) : (
        <FullCalendar
          ref={calendarRef}
      plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, momentTimezonePlugin]}
      timeZone={timezone}
      initialView={currentView}
      initialDate={mountDate}
      headerToolbar={false}
      events={calendarEvents}
      views={{
        timeGridDay: {
          dayHeaderFormat: { weekday: 'long', month: 'short', day: 'numeric', omitCommas: false }
        }
      }}
      dayMaxEvents={4}
      selectable={isMobile ? false : selectable}
      selectMirror={!isMobile}
      unselectAuto={false}
      selectOverlap={true}
      slotEventOverlap={false}
      editable={!isMobile}
      eventStartEditable={!isMobile}
      eventDurationEditable={!isMobile}
      eventResizableFromStart={!isMobile}
      droppable={!isMobile}
      fixedMirrorParent={typeof document !== 'undefined' ? (document.body || undefined) : undefined}
      eventDragStart={(info) => {
        const color = info.event.backgroundColor || info.event.borderColor || info.event.extendedProps?.club?.color;
        if (color && typeof document !== 'undefined') {
          document.documentElement.style.setProperty('--fc-highlight-color', color);
        }
      }}
      eventDragStop={() => {
        if (typeof document !== 'undefined') {
          document.documentElement.style.removeProperty('--fc-highlight-color');
        }
      }}
      eventResizeStart={(info) => {
        const color = info.event.backgroundColor || info.event.borderColor || info.event.extendedProps?.club?.color;
        if (color && typeof document !== 'undefined') {
          document.documentElement.style.setProperty('--fc-highlight-color', color);
        }
      }}
      eventResizeStop={() => {
        if (typeof document !== 'undefined') {
          document.documentElement.style.removeProperty('--fc-highlight-color');
        }
      }}
      slotLabelFormat={{
        hour: 'numeric',
        minute: '2-digit',
        omitZeroMinute: false,
        meridiem: timeFormat === '12h' ? 'short' : false,
        hour12: timeFormat === '12h'
      }}
      eventTimeFormat={{
        hour: 'numeric',
        minute: '2-digit',
        meridiem: timeFormat === '12h' ? 'short' : false,
        hour12: timeFormat === '12h'
      }}
      eventDrop={(info) => {
        if (typeof document !== 'undefined') {
          document.documentElement.style.removeProperty('--fc-highlight-color');
        }
        if (onEventDrop) onEventDrop(info);
      }}
      eventResize={(info) => {
        if (typeof document !== 'undefined') {
          document.documentElement.style.removeProperty('--fc-highlight-color');
        }
        if (onEventResize) onEventResize(info);
      }}
      select={(info) => {
        const isMonthView = info.view.type === 'dayGridMonth';
        const diffInMs = info.end.getTime() - info.start.getTime();
        const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24));
        
        if (isMonthView && diffInDays <= 1) {
          // This is a single click in month view.
          // The dateClick handler will handle navigating to the day view.
          calendarRef.current?.getApi()?.unselect();
          return;
        }

        if (onDateSelect) {
          onDateSelect(info.start, info.end);
        }
        // Selection is now persisted until manually cleared
      }}
      eventClick={(info) => {
        // Use loose equality (==) because FullCalendar IDs are strings, 
        // but local state IDs might be numbers
        const event = events.find((e) => e.id == info.event.id);
        if (event) onEventClick(event);
      }}
      dateClick={(info) => {
        const calendarApi = calendarRef.current?.getApi();
        if (calendarApi?.view?.type === 'dayGridMonth') {
          calendarApi.changeView('timeGridDay', info.dateStr);
        }
      }}
      datesSet={(dateInfo) => {
        // Find the "middle" date of the view to accurately determine the current month
        // ActiveStart/End might include dates from prev/next months
        const midPointMs = (dateInfo.view.activeStart.getTime() + dateInfo.view.activeEnd.getTime()) / 2;
        const midDate = new Date(midPointMs);
        setCurrentDate(midDate);
        setCurrentView(dateInfo.view.type);
        if (onViewDateChange) {
          const activeDateStr =
            dateInfo.view.type === 'timeGridDay' || dateInfo.view.type === 'timeGridWeek'
              ? dateInfo.startStr.slice(0, 10)
              : formatDateParam(midDate);
          onViewDateChange(activeDateStr, dateInfo.view.type);
        }
        if (onDatesSet) {
          onDatesSet(dateInfo.start, dateInfo.end);
        }
      }}
      eventContent={(eventInfo) => {
        const bgColor = eventInfo.event.backgroundColor;
        const textColor = getContrastColor(bgColor);
        if (eventInfo.view.type === 'dayGridMonth') {
          return (
            <div 
              className="px-2 py-0.5 rounded text-xs font-medium truncate w-full text-center"
              style={{ backgroundColor: bgColor, color: textColor }}
            >
              {eventInfo.event.title}
            </div>
          );
        }
        return (
          <div className="p-1 cursor-pointer h-full flex flex-col overflow-hidden">
            <div className="flex justify-between items-start mb-0.5">
              <div className="text-xs font-bold truncate" style={{ color: textColor }}>{eventInfo.timeText}</div>
              {eventInfo.event.extendedProps?.club && (
                <div
                  className="text-[10px] px-1.5 py-0.5 rounded truncate max-w-[55%] font-medium"
                  style={{
                    color: textColor,
                    border: `1px solid ${textColor === '#000000' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.5)'}`,
                    boxShadow: `0 1px 3px rgba(0,0,0,0.25)`,
                    backgroundColor: textColor === '#000000' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.15)',
                  }}
                >
                  {eventInfo.event.extendedProps.club.name}
                </div>
              )}
            </div>
            <div className="font-semibold text-xs truncate mb-0.5" style={{ color: textColor }}>{eventInfo.event.title}</div>
            {eventInfo.event.extendedProps?.location && (
              <div className="text-[11px] truncate mb-0.5 flex items-center gap-1" style={{ color: textColor, opacity: 0.85 }}>
                <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{eventInfo.event.extendedProps.location}</span>
              </div>
            )}
            {eventInfo.event.extendedProps?.description && (
              <div className="text-[10px] truncate" style={{ color: textColor, opacity: 0.75 }}>
                {eventInfo.event.extendedProps.description}
              </div>
            )}
          </div>
        );
      }}
      height="auto"
      slotMinTime="00:00:00"
      slotMaxTime="24:00:00"
      slotDuration="00:30:00"
      snapDuration="00:15:00"
      dragScroll={!isMobile}
      dragRevertDuration={500}
      expandRows={true}
      stickyHeaderDates={true}
      nowIndicator={true}
      longPressDelay={250}
      eventLongPressDelay={250}
        selectLongPressDelay={250}
        />
        )}
      </div>
    </div>
  );
});

export default Calendar;
