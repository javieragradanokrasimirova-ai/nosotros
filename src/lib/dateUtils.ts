import { CalendarEvent, EventOccurrence, RecurrenceType } from '../types';

export const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export const MONTHS_SHORT_ES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

export const WEEKDAYS_ES = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
];

export const WEEKDAYS_SHORT_MON_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getTomorrowISO(): string {
  return addDays(getTodayISO(), 1);
}

export function diffDays(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatLongDateES(iso: string): string {
  const d = parseISODate(iso);
  const weekday = WEEKDAYS_ES[d.getDay()];
  const day = d.getDate();
  const month = MONTHS_ES[d.getMonth()];
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} de ${month}`;
}

export function formatShortDateES(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
}

export function formatRelativeDayES(iso: string): string {
  const today = getTodayISO();
  const diff = diffDays(today, iso);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  if (diff > 1 && diff <= 6) {
    const d = parseISODate(iso);
    const w = WEEKDAYS_ES[d.getDay()];
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  return formatShortDateES(iso);
}

export function formatRelativeTimestamp(isoTimestamp: string): string {
  const now = Date.now();
  const then = new Date(isoTimestamp).getTime();
  const diffMin = Math.max(0, Math.floor((now - then) / 60000));
  if (diffMin < 1) return 'ahora mismo';
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `hace ${diffHours} h`;
  const diffDaysCount = Math.floor(diffHours / 24);
  if (diffDaysCount === 1) return 'ayer';
  return `hace ${diffDaysCount} días`;
}

export function recurrenceLabel(rec: RecurrenceType): string {
  switch (rec) {
    case 'daily': return 'Cada día';
    case 'weekly': return 'Cada semana';
    case 'monthly': return 'Cada mes';
    case 'yearly': return 'Cada año';
    default: return 'Una vez';
  }
}

export function reminderLabel(minutes: number | null): string {
  if (minutes === null) return 'Sin aviso';
  if (minutes === 0) return 'A la hora exacta';
  if (minutes === 15) return '15 min antes';
  if (minutes === 60) return '1 hora antes';
  if (minutes === 1440) return '1 día antes';
  return `${minutes} min antes`;
}

/** Check whether an event occurs on a specific YYYY-MM-DD date */
export function eventOccursOnDate(event: CalendarEvent, targetISO: string): boolean {
  if (targetISO < event.date) return false;
  if (event.recurrence === 'none') return event.date === targetISO;

  const start = parseISODate(event.date);
  const target = parseISODate(targetISO);

  switch (event.recurrence) {
    case 'daily':
      return true;
    case 'weekly':
      return start.getDay() === target.getDay();
    case 'monthly': {
      const lastDayOfTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      const expectedDay = Math.min(start.getDate(), lastDayOfTargetMonth);
      return target.getDate() === expectedDay;
    }
    case 'yearly':
      return start.getMonth() === target.getMonth() && start.getDate() === target.getDate();
    default:
      return false;
  }
}

export function getOccurrencesForDate(events: CalendarEvent[], targetISO: string): EventOccurrence[] {
  return events
    .filter((ev) => eventOccursOnDate(ev, targetISO))
    .map((event) => ({
      event,
      occurrenceDate: targetISO,
      isCompleted: event.completedDates.includes(targetISO),
    }))
    .sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      const tA = a.event.time || '23:59';
      const tB = b.event.time || '23:59';
      return tA.localeCompare(tB);
    });
}

export function getMonthGridDates(year: number, monthIndex: number): { iso: string; inMonth: boolean; dayNum: number }[] {
  const firstDay = new Date(year, monthIndex, 1);
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - startOffset);

  const cells: { iso: string; inMonth: boolean; dayNum: number }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      iso: toISODate(d),
      inMonth: d.getMonth() === monthIndex,
      dayNum: d.getDate(),
    });
  }
  return cells;
}

/** Build a 1-tap Google Calendar URL (opens natively in Google Calendar on Android) */
export function buildGoogleCalendarUrl(event: CalendarEvent, occurrenceDate?: string): string {
  const dateISO = occurrenceDate || event.date;
  const compactDate = dateISO.replace(/-/g, '');

  let datesParam = '';
  if (event.time) {
    const [hh, mm] = event.time.split(':').map(Number);
    const startH = String(hh).padStart(2, '0');
    const startM = String(mm).padStart(2, '0');

    let endH = String((hh + 1) % 24).padStart(2, '0');
    let endM = startM;
    let endDateCompact = compactDate;
    if (event.endTime) {
      const [eh, em] = event.endTime.split(':').map(Number);
      endH = String(eh).padStart(2, '0');
      endM = String(em).padStart(2, '0');
    } else if (hh === 23) {
      endDateCompact = addDays(dateISO, 1).replace(/-/g, '');
    }
    datesParam = `${compactDate}T${startH}${startM}00/${endDateCompact}T${endH}${endM}00`;
  } else {
    const nextDayCompact = addDays(dateISO, 1).replace(/-/g, '');
    datesParam = `${compactDate}/${nextDayCompact}`;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: datesParam,
  });

  if (event.notes) params.set('details', event.notes);
  if (event.location) params.set('location', event.location);

  if (event.recurrence !== 'none') {
    const rruleMap: Record<RecurrenceType, string> = {
      none: '',
      daily: 'RRULE:FREQ=DAILY',
      weekly: 'RRULE:FREQ=WEEKLY',
      monthly: 'RRULE:FREQ=MONTHLY',
      yearly: 'RRULE:FREQ=YEARLY',
    };
    params.set('recur', rruleMap[event.recurrence]);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Generate and trigger download of an .ics calendar file */
export function downloadICS(event: CalendarEvent, occurrenceDate?: string): void {
  const dateISO = occurrenceDate || event.date;
  const compactDate = dateISO.replace(/-/g, '');
  let dtStart = `DTSTART;VALUE=DATE:${compactDate}`;
  let dtEnd = `DTEND;VALUE=DATE:${addDays(dateISO, 1).replace(/-/g, '')}`;

  if (event.time) {
    const [hh, mm] = event.time.split(':').map(Number);
    const startStr = `${compactDate}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
    const endH = event.endTime ? event.endTime.split(':')[0] : String((hh + 1) % 24).padStart(2, '0');
    const endM = event.endTime ? event.endTime.split(':')[1] : String(mm).padStart(2, '0');
    const endDate = !event.endTime && hh === 23 ? addDays(dateISO, 1).replace(/-/g, '') : compactDate;
    dtStart = `DTSTART:${startStr}`;
    dtEnd = `DTEND:${endDate}T${endH}${endM}00`;
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nosotros//Agenda en Pareja//ES',
    'BEGIN:VEVENT',
    `UID:${event.id}@nosotros.app`,
    dtStart,
    dtEnd,
    `SUMMARY:${event.title.replace(/\n/g, ' ')}`,
    event.notes ? `DESCRIPTION:${event.notes.replace(/\n/g, '\\n')}` : '',
    event.location ? `LOCATION:${event.location.replace(/\n/g, ' ')}` : '',
    event.reminderMinutes !== null
      ? `BEGIN:VALARM\nTRIGGER:-PT${event.reminderMinutes}M\nACTION:DISPLAY\nDESCRIPTION:${event.title}\nEND:VALARM`
      : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 32) || 'evento'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
