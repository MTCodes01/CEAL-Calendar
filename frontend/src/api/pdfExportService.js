import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

/**
 * Returns true if text contains characters outside Latin-1 (e.g. Malayalam, Hindi, Tamil, CJK)
 * that jsPDF's built-in WinAnsi fonts cannot encode.
 */
const hasNonLatin1 = (text) => typeof text === 'string' && /[^\x00-\xFF]/.test(text);

/**
 * Wraps text on a 2D canvas context to fit within maxWidthPx.
 */
const wrapCanvasText = (ctx, text, maxWidthPx) => {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidthPx) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidthPx) {
        current = word;
      } else {
        // Hard-break a single long word that exceeds the cell width
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidthPx) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
};

/**
 * Renders Unicode text onto a high-DPI transparent canvas and returns a PNG data URL.
 */
const renderUnicodeCellToPng = (text, widthMm, heightMm, textColorRgb, fontSizePt = 7) => {
  if (typeof document === 'undefined') return null;

  const scale = 4;
  const pxPerMm = (96 / 25.4) * scale;
  const canvasW = Math.max(1, Math.round(widthMm * pxPerMm));
  const canvasH = Math.max(1, Math.round(heightMm * pxPerMm));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontPx = fontSizePt * (96 / 72) * scale;
  const lineHeightPx = fontPx * 1.3;
  ctx.font = `${fontPx}px system-ui, -apple-system, "Segoe UI", "Noto Sans Malayalam", "Noto Sans", sans-serif`;
  ctx.fillStyle = `rgb(${textColorRgb[0]}, ${textColorRgb[1]}, ${textColorRgb[2]})`;
  ctx.textBaseline = 'middle';

  const lines = wrapCanvasText(ctx, text, canvasW - 2 * scale);
  const totalTextH = lines.length * lineHeightPx;
  const startY = Math.max(lineHeightPx / 2, (canvasH - totalTextH) / 2 + lineHeightPx / 2);

  lines.forEach((line, idx) => {
    ctx.fillText(line, 0, startY + idx * lineHeightPx);
  });

  return { dataUrl: canvas.toDataURL('image/png'), lineCount: lines.length };
};

/**
 * Helper to convert color hex to RGB array
 */
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#4f7cff');
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [79, 124, 255];
};

/**
 * Helper to get contrast color (white or black) based on background luminance
 */
const getContrastColor = (rgb) => {
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance > 0.5 ? [0, 0, 0] : [255, 255, 255];
};

/**
 * Draws a 12-month (3x4) annual calendar grid for Year View
 */
const drawYearGrid = (doc, events, dateRange, options, themeColors, timezone) => {
  const { margin, gridWidth, pageWidth } = options;
  const year = new Date(dateRange.start).getFullYear();

  // Title & subtitle
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...themeColors.textPrimary);
  doc.text(`${year} Annual Calendar`, pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...themeColors.textSecondary);
  doc.text(
    `${events.length} Scheduled Event${events.length === 1 ? '' : 's'}`,
    pageWidth / 2,
    24,
    { align: 'center' }
  );

  // Pre-index events by YYYY-MM-DD in target timezone and count per month
  const toKey = (dateInput) => {
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return null;
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone || 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d);
    } catch {
      const yy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    }
  };

  const eventsByDay = new Map();
  const monthCounts = Array(12).fill(0);
  const yearStartMs = new Date(year, 0, 1).getTime();
  const yearEndMs = new Date(year, 11, 31).getTime();

  events.forEach((ev) => {
    const sKey = toKey(ev.start);
    if (!sKey) return;
    const eKey = ev.end ? toKey(ev.end) : sKey;
    const [sy, sm, sd] = sKey.split('-').map(Number);
    const [ey, em, ed] = (eKey || sKey).split('-').map(Number);

    const rangeStart = new Date(Math.max(new Date(sy, sm - 1, sd).getTime(), yearStartMs));
    const rangeEnd = new Date(Math.min(new Date(ey, em - 1, ed).getTime(), yearEndMs));
    if (rangeStart > rangeEnd) return;

    const seenMonths = new Set();
    const cursor = new Date(rangeStart);
    while (cursor <= rangeEnd) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      if (!eventsByDay.has(key)) eventsByDay.set(key, []);
      eventsByDay.get(key).push(ev);
      seenMonths.add(cursor.getMonth());
      cursor.setDate(cursor.getDate() + 1);
    }
    seenMonths.forEach((mIdx) => {
      monthCounts[mIdx] += 1;
    });
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const cols = 3;
  const colGap = 5;
  const rowGap = 5;
  const cardW = (gridWidth - colGap * (cols - 1)) / cols;
  const cardH = 54;
  const startY = 30;

  for (let m = 0; m < 12; m++) {
    const col = m % cols;
    const row = Math.floor(m / cols);
    const cx = margin + col * (cardW + colGap);
    const cy = startY + row * (cardH + rowGap);

    // Card background & border
    doc.setFillColor(...themeColors.surface);
    doc.setDrawColor(...themeColors.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(cx, cy, cardW, cardH, 2, 2, 'FD');

    // Month header
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...themeColors.textPrimary);
    doc.text(monthNames[m], cx + 3, cy + 5.5);

    const mCount = monthCounts[m];
    if (mCount > 0) {
      const badgeText = `${mCount}`;
      doc.setFontSize(6);
      doc.setFont('helvetica', 'bold');
      const bw = Math.max(5.5, doc.getTextWidth(badgeText) + 3);
      doc.setFillColor(37, 99, 235);
      doc.roundedRect(cx + cardW - bw - 3, cy + 2, bw, 4.2, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.text(badgeText, cx + cardW - 3 - bw / 2, cy + 5, { align: 'center' });
    }

    // Divider under month header
    doc.setDrawColor(...themeColors.border);
    doc.setLineWidth(0.15);
    doc.line(cx + 2.5, cy + 7.5, cx + cardW - 2.5, cy + 7.5);

    const innerX = cx + 2.5;
    const innerW = cardW - 5;
    const cellW = innerW / 7;

    // Weekday headers
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...themeColors.textSecondary);
    weekDays.forEach((wd, wdIdx) => {
      doc.text(wd, innerX + wdIdx * cellW + cellW / 2, cy + 11.5, { align: 'center' });
    });

    // Days grid (up to 6 rows)
    const firstDow = new Date(year, m, 1).getDay();
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const cellH = 6.3;
    const daysStartY = cy + 13.5;

    for (let d = 1; d <= daysInMonth; d++) {
      const slot = firstDow + (d - 1);
      const rIdx = Math.floor(slot / 7);
      const cIdx = slot % 7;
      const dx = innerX + cIdx * cellW;
      const dy = daysStartY + rIdx * cellH;

      const dayKey = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = eventsByDay.get(dayKey) || [];

      if (dayEvents.length > 0) {
        const rgb = hexToRgb(dayEvents[0].club?.color);
        doc.setFillColor(...rgb);
        doc.roundedRect(dx + 0.6, dy, cellW - 1.2, cellH - 0.8, 1, 1, 'F');

        const contrast = getContrastColor(rgb);
        doc.setTextColor(...contrast);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.text(`${d}`, dx + cellW / 2, dy + 3.8, { align: 'center' });
      } else {
        doc.setTextColor(...themeColors.textSecondary);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.text(`${d}`, dx + cellW / 2, dy + 3.8, { align: 'center' });
      }
    }
  }

  return startY + 4 * cardH + 3 * rowGap;
};

/**
 * Draws a traditional calendar grid for Month View with rounded card styling and badge-style IDs
 */
const drawMonthGrid = (doc, events, dateRange, options, themeColors) => {
  const { margin, gridWidth, pageWidth } = options;
  const start = new Date(dateRange.start);
  const end = new Date(dateRange.end);
  const midDate = new Date((start.getTime() + end.getTime()) / 2);

  // Title & Subtitle
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...themeColors.textPrimary);
  const monthTitle = midDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  doc.text(monthTitle, pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...themeColors.textSecondary);
  doc.text(
    `${events.length} Scheduled Event${events.length === 1 ? '' : 's'}`,
    pageWidth / 2,
    24,
    { align: 'center' }
  );

  // Grid Settings
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const colWidth = gridWidth / 7;
  const gridTop = 32;
  const headerH = 8;

  // Calculate Rows
  const diffTime = Math.abs(end - start);
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const rowCount = Math.ceil(totalDays / 7);
  const rowHeight = Math.min(24, 132 / rowCount);
  const gridHeight = headerH + rowCount * rowHeight;

  // Outer Rounded Card
  doc.setFillColor(...themeColors.surface);
  doc.setDrawColor(...themeColors.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, gridTop, gridWidth, gridHeight, 2, 2, 'FD');

  // Weekday Header Row
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...themeColors.textSecondary);
  dayLabels.forEach((label, i) => {
    const x = margin + i * colWidth;
    doc.text(label, x + colWidth / 2, gridTop + 5.5, { align: 'center' });
    if (i > 0) {
      doc.setDrawColor(...themeColors.border);
      doc.setLineWidth(0.15);
      doc.line(x, gridTop, x, gridTop + gridHeight);
    }
  });
  doc.setDrawColor(...themeColors.border);
  doc.setLineWidth(0.2);
  doc.line(margin, gridTop + headerH, margin + gridWidth, gridTop + headerH);

  // Render Day Cells
  for (let r = 0; r < rowCount; r++) {
    const y = gridTop + headerH + r * rowHeight;
    if (r > 0) {
      doc.setDrawColor(...themeColors.border);
      doc.setLineWidth(0.15);
      doc.line(margin, y, margin + gridWidth, y);
    }

    for (let c = 0; c < 7; c++) {
      const dIdx = r * 7 + c;
      if (dIdx < totalDays) {
        const d = new Date(start);
        d.setDate(d.getDate() + dIdx);
        const x = margin + c * colWidth;
        const isCurrentMonth = d.getMonth() === midDate.getMonth();

        // Date Number
        doc.setFontSize(6.5);
        doc.setFont('helvetica', isCurrentMonth ? 'bold' : 'normal');
        doc.setTextColor(...(isCurrentMonth ? themeColors.textPrimary : themeColors.textSecondary));
        doc.text(`${d.getDate()}`, x + colWidth - 2.2, y + 4.5, { align: 'right' });

        // Render events as rounded square badges
        const dayEvents = events.filter(e => {
          const eStart = new Date(e.start);
          const eEnd = new Date(e.end || e.start);
          const dStart = new Date(d); dStart.setHours(0,0,0,0);
          const dEnd = new Date(d); dEnd.setHours(23,59,59,999);
          return eStart <= dEnd && eEnd >= dStart;
        });

        const badgeSize = 5.2;
        const badgeMargin = 1;
        const startX = x + 2;
        const startY = y + 6.5;
        const badgesPerRow = Math.max(1, Math.floor((colWidth - 4) / (badgeSize + badgeMargin)));

        dayEvents.forEach((e, eIdx) => {
          const row = Math.floor(eIdx / badgesPerRow);
          const col = eIdx % badgesPerRow;
          const bx = startX + col * (badgeSize + badgeMargin);
          const by = startY + row * (badgeSize + badgeMargin);

          if (by + badgeSize < y + rowHeight - 1.5) {
            const rgb = hexToRgb(e.club?.color);
            doc.setFillColor(...rgb);
            doc.roundedRect(bx, by, badgeSize, badgeSize, 1, 1, 'F');

            const textColor = getContrastColor(rgb);
            doc.setTextColor(...textColor);
            doc.setFontSize(4.2);
            doc.setFont('helvetica', 'bold');
            doc.text(`#${e._displayId}`, bx + badgeSize / 2, by + badgeSize / 2 + 1.2, { align: 'center' });
            doc.setFont('helvetica', 'normal');
          }
        });
      }
    }
  }

  return gridTop + gridHeight;
};

/**
 * Draws the high-fidelity vertical timeline (Week & Day Views) with unified card styling
 */
const drawScheduleTimeline = (doc, events, dateRange, options, themeColors, timeFormat) => {
  const { margin, gridWidth, pageWidth } = options;
  const gutterWidth = 18;
  const timelineHeight = 136;
  const hourHeight = timelineHeight / 24;
  const allDayHeight = 9;
  const headerH = 8;
  const gridTop = 32;

  const startLimit = new Date(dateRange.start);
  const endLimit = new Date(dateRange.end);
  const displayEnd = new Date(endLimit.getTime() - 1);

  const diffTime = Math.abs(endLimit - startLimit);
  const actualDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

  // Title & Subtitle
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...themeColors.textPrimary);
  const titleText = actualDays > 1
    ? `${startLimit.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${displayEnd.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
    : startLimit.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  doc.text(titleText, pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...themeColors.textSecondary);
  doc.text(
    `${events.length} Scheduled Event${events.length === 1 ? '' : 's'}`,
    pageWidth / 2,
    24,
    { align: 'center' }
  );

  const totalCardH = headerH + allDayHeight + timelineHeight;
  const bodyTop = gridTop + headerH;

  // Outer Rounded Card
  doc.setFillColor(...themeColors.surface);
  doc.setDrawColor(...themeColors.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, gridTop, gridWidth, totalCardH, 2, 2, 'FD');

  // Gutter background (below day header)
  const gutterColor = themeColors.theme === 'dark' ? [15, 23, 42] : [241, 245, 249];
  doc.setFillColor(...gutterColor);
  doc.rect(margin + 0.2, bodyTop, gutterWidth - 0.2, allDayHeight + timelineHeight - 0.2, 'F');

  // Header divider & all-day divider
  doc.setDrawColor(...themeColors.border);
  doc.setLineWidth(0.2);
  doc.line(margin, bodyTop, margin + gridWidth, bodyTop);
  doc.setLineWidth(0.15);
  doc.line(margin, bodyTop + allDayHeight, margin + gridWidth, bodyTop + allDayHeight);

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...themeColors.textSecondary);
  doc.text('all-day', margin + 2, bodyTop + 5.8);

  for (let i = 0; i <= 24; i++) {
    const y = bodyTop + allDayHeight + (i * hourHeight);
    if (i > 0 && i < 24) {
      doc.setDrawColor(...themeColors.border);
      doc.setLineWidth(0.1);
      doc.line(margin + gutterWidth, y, margin + gridWidth, y);
    }

    let label;
    if (timeFormat === '12h') {
      label = i === 0 ? '12 am' : i < 12 ? `${i} am` : i === 12 ? '12 pm' : `${i - 12} pm`;
    } else {
      label = i < 10 ? `0${i}:00` : `${i}:00`;
    }

    if (i < 24) {
      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...themeColors.textSecondary);
      doc.text(label, margin + 2, y + 3.2);
    }
  }

  const colWidth = (gridWidth - gutterWidth) / actualDays;

  for (let dIdx = 0; dIdx < actualDays; dIdx++) {
    const currentDayStart = new Date(startLimit);
    currentDayStart.setDate(currentDayStart.getDate() + dIdx);
    currentDayStart.setHours(0,0,0,0);
    const dayX = margin + gutterWidth + (dIdx * colWidth);
    doc.setDrawColor(...themeColors.border);
    doc.setLineWidth(0.15);
    doc.line(dayX, gridTop, dayX, gridTop + totalCardH);

    doc.setFontSize(actualDays > 7 ? 5 : 7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...themeColors.textPrimary);
    const dayLabel = actualDays > 7
      ? `${currentDayStart.getDate()}`
      : currentDayStart.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
    doc.text(dayLabel, dayX + (colWidth / 2), gridTop + 5.5, { align: 'center' });

    const currentDayEnd = new Date(currentDayStart);
    currentDayEnd.setHours(23, 59, 59, 999);

    const dayEvents = events.filter(e => {
      const eStart = new Date(e.start);
      const eEnd = new Date(e.end || e.start);
      return eStart <= currentDayEnd && eEnd >= currentDayStart;
    }).sort((a, b) => new Date(a.start) - new Date(b.start));

    const lanes = [];
    const tEvents = dayEvents.filter(e => !e.allDay);
    const adEvents = dayEvents.filter(e => e.allDay);

    tEvents.forEach(e => {
      const eStart = new Date(e.start);
      const eEnd = new Date(e.end || e.start);
      const startMin = eStart < currentDayStart ? 0 : (eStart.getHours() * 60 + eStart.getMinutes());
      const endMin = eEnd > currentDayEnd ? 1440 : (eEnd.getHours() * 60 + eEnd.getMinutes() || (startMin + 45));
      let lIdx = lanes.findIndex(lEnd => lEnd <= startMin);
      if (lIdx === -1) {
        lanes.push(endMin);
        lIdx = lanes.length - 1;
      } else {
        lanes[lIdx] = endMin;
      }
      e._lane = lIdx;
      e._sMin = startMin;
      e._eMin = endMin;
    });

    const totalLanes = lanes.length || 1;
    const lWidth = (colWidth - 0.8) / totalLanes;

    tEvents.forEach(e => {
      const y = bodyTop + allDayHeight + (e._sMin / 60) * hourHeight;
      const h = Math.max(2.5, ((e._eMin - e._sMin) / 60) * hourHeight);
      const x = dayX + (e._lane * lWidth) + 0.4;
      const w = Math.max(1.5, lWidth - 0.4);

      const rgb = hexToRgb(e.club?.color);
      doc.setFillColor(...rgb);
      doc.roundedRect(x, y, w, h, 0.8, 0.8, 'F');

      const textColor = getContrastColor(rgb);
      doc.setTextColor(...textColor);
      doc.setFontSize(Math.min(6, Math.max(3.5, lWidth * 1.3)));
      if (h > 3 && w > 2) {
        doc.setFont('helvetica', 'bold');
        doc.text(`#${e._displayId}`, x + (w / 2), y + (h / 2) + 0.8, { align: 'center' });
      }
    });

    if (adEvents.length) {
      const adW = (colWidth - 0.8) / adEvents.length;
      adEvents.forEach((e, i) => {
        const rgb = hexToRgb(e.club?.color);
        doc.setFillColor(...rgb);
        doc.roundedRect(dayX + (i * adW) + 0.4, bodyTop + 1.5, Math.max(1.5, adW - 0.4), 6, 0.8, 0.8, 'F');
        doc.setTextColor(...getContrastColor(rgb));
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(Math.min(5.5, Math.max(3.5, adW * 1.3)));
        doc.text(`#${e._displayId}`, dayX + (i * adW) + (adW / 2), bodyTop + 5.5, { align: 'center' });
      });
    }
  }

  return gridTop + totalCardH;
};

/**
 * Main Export Service
 */
export const exportToPDF = async (events, selectedClubs, dateRange, viewType, theme = 'dark', timeFormat = '12h', timezone = 'Asia/Kolkata') => {
  const doc = new jsPDF('p', 'mm', 'a4');

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Theme Palettes
  const getThemeColors = (t) => {
    if (t === 'dark') {
      return {
        theme: 'dark',
        background: [7, 10, 18],      // gray-950
        surface: [11, 15, 24],        // gray-900
        textPrimary: [245, 247, 250], // gray-50
        textSecondary: [139, 149, 167], // gray-400
        border: [28, 37, 54],         // gray-600
        tableBody: [7, 10, 18],
        tableAlt: [11, 15, 24],
        tableText: [245, 247, 250]
      };
    }
    return {
      theme: 'light',
      background: [248, 250, 252],    // slate-50
      surface: [255, 255, 255],
      textPrimary: [15, 23, 42],      // slate-900
      textSecondary: [71, 85, 105],   // slate-600
      border: [226, 232, 240],        // slate-200
      tableBody: [255, 255, 255],
      tableAlt: [249, 250, 251],
      tableText: [51, 65, 85]
    };
  };

  const themeColors = getThemeColors(theme);

  // Helper to draw background
  const drawBackground = (d) => {
    d.setFillColor(...themeColors.background);
    d.rect(0, 0, d.internal.pageSize.getWidth(), d.internal.pageSize.getHeight(), 'F');
  };

  // Override addPage to ensure background is drawn on every new page
  const originalAddPage = doc.addPage.bind(doc);
  doc.addPage = function() {
    originalAddPage.apply(this, arguments);
    drawBackground(this);
    return this;
  };

  // Draw background on the first page
  drawBackground(doc);

  const options = {
    margin: 12,
    gridTop: 40,
    gridWidth: pageWidth - 24,
    pageWidth: pageWidth
  };

  const filteredEvents = events.filter(e => {
    const s = new Date(e.start);
    const end = new Date(e.end || e.start);
    return s <= new Date(dateRange.end) && end >= new Date(dateRange.start);
  }).sort((a, b) => new Date(a.start) - new Date(b.start));

  // Assign sequential display IDs for this PDF report
  filteredEvents.forEach((e, i) => {
    e._displayId = i + 1;
  });

  let lastY;
  if (viewType === 'year') {
    drawYearGrid(doc, filteredEvents, dateRange, options, themeColors, timezone);
    if (filteredEvents.length > 0) {
      doc.addPage();
      const year = new Date(dateRange.start).getFullYear();
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...themeColors.textPrimary);
      doc.text(`${year} Event Schedule`, pageWidth / 2, 16, { align: 'center' });
      lastY = 10;
    } else {
      lastY = 260;
    }
  } else if (viewType === 'dayGridMonth') {
    lastY = drawMonthGrid(doc, filteredEvents, dateRange, options, themeColors);
  } else {
    lastY = drawScheduleTimeline(doc, filteredEvents, dateRange, options, themeColors, timeFormat);
  }

  const tableRows = filteredEvents.map(e => [
    `#${e._displayId}`,
    e.title,
    new Date(e.start).toLocaleString([], { hour12: timeFormat === '12h', dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }),
    new Date(e.end || e.start).toLocaleString([], { hour12: timeFormat === '12h', dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }),

    e.club?.parent_name || e.club?.name || 'N/A',
    e.club?.parent_name ? (e.club?.name || '-') : '-',
    (e.collaborating_clubs && e.collaborating_clubs.length > 0)
      ? e.collaborating_clubs.map(c => c.name).join(', ')
      : '-'
  ]);

  if (tableRows.length > 0) {
    if (viewType !== 'year') {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...themeColors.textPrimary);
      doc.text('Event Schedule', pageWidth / 2, lastY + 10, { align: 'center' });
    }

    doc.autoTable({
      startY: viewType === 'year' ? lastY + 15 : lastY + 14,
      head: [['ID', 'Event Title', 'Start', 'End', 'Main Club', 'Sub Club', 'Collaborating Clubs']],
      body: tableRows,
      theme: 'grid',
      headStyles: { 
        fillColor: themeColors.theme === 'dark' ? [11, 15, 24] : [51, 65, 85], 
        textColor: themeColors.theme === 'dark' ? [245, 247, 250] : [255, 255, 255] 
      },
      bodyStyles: { 
        fillColor: themeColors.tableBody, 
        textColor: themeColors.tableText, 
        fontSize: 7 
      },
      alternateRowStyles: { 
        fillColor: themeColors.tableAlt 
      },
      styles: { 
        lineColor: themeColors.border 
      },
      columnStyles: { 6: { cellWidth: 40 } },
      margin: { left: 12, right: 12 },
      didParseCell: (data) => {
        if (data.section === 'body' && hasNonLatin1(data.cell.raw)) {
          data.cell._unicodeText = String(data.cell.raw);
          data.cell.text = [''];
        }
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.cell._unicodeText) {
          const padLeft = data.cell.padding('left');
          const padRight = data.cell.padding('right');
          const padTop = data.cell.padding('top');
          const padBottom = data.cell.padding('bottom');
          const innerW = Math.max(4, data.cell.width - padLeft - padRight);
          const innerH = Math.max(3, data.cell.height - padTop - padBottom);
          const rendered = renderUnicodeCellToPng(
            data.cell._unicodeText,
            innerW,
            innerH,
            themeColors.tableText,
            data.cell.styles.fontSize || 7
          );
          if (rendered?.dataUrl) {
            doc.addImage(
              rendered.dataUrl,
              'PNG',
              data.cell.x + padLeft,
              data.cell.y + padTop,
              innerW,
              innerH
            );
          }
        }
      }
    });
  }

  // Generate dynamic filename based on dateRange and viewType
  const formatFileNameDate = (date) => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}_${month}_${year}`;
  };

  const startStr = formatFileNameDate(dateRange.start);
  let fileName;

  if (viewType === 'year') {
    const year = new Date(dateRange.start).getFullYear();
    fileName = `CEAL_Calendar_${year}.pdf`;
  } else if (viewType === 'timeGridDay') {
    fileName = `CEAL_Calendar_${startStr}.pdf`;
  } else if (viewType === 'timeGridWeek') {
    const endStr = formatFileNameDate(new Date(dateRange.end).getTime() - 86400000); // Subtract 1 day because FC end is exclusive
    fileName = `CEAL_Calendar_${startStr}_to_${endStr}.pdf`;
  } else if (viewType === 'dayGridMonth') {
    const midDate = new Date((new Date(dateRange.start).getTime() + new Date(dateRange.end).getTime()) / 2);
    const monthName = midDate.toLocaleDateString(undefined, { month: '2-digit' });
    const year = midDate.getFullYear();
    fileName = `CEAL_Calendar_${monthName}_${year}.pdf`;
  } else {
    fileName = `CEAL_Calendar_${new Date().toISOString().split('T')[0]}.pdf`;
  }

  doc.save(fileName);
};
