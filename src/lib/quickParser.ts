import { EventCategory, EventOwner, PartnerId, RecurrenceType } from '../types';
import { addDays, getTodayISO, toISODate } from './dateUtils';

export interface ParsedQuickInput {
  intent: 'event' | 'list';
  title: string;
  date: string;
  time?: string;
  recurrence: RecurrenceType;
  category: EventCategory;
  owner: EventOwner;
  detectedDate: boolean;
}

const MONTH_MAP: Record<string, number> = {
  ene: 0, enero: 0,
  feb: 1, febrero: 1,
  mar: 2, marzo: 2,
  abr: 3, abril: 3,
  may: 4, mayo: 4,
  jun: 5, junio: 5,
  jul: 6, julio: 6,
  ago: 7, agosto: 7,
  sep: 8, sept: 8, septiembre: 8,
  oct: 9, octubre: 9,
  nov: 10, noviembre: 10,
  dic: 11, diciembre: 11,
};

const WEEKDAY_MAP: Record<string, number> = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  miércoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
  sábado: 6,
};

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function nextWeekdayISO(targetDay: number): string {
  const now = new Date();
  const current = now.getDay();
  let diff = (targetDay - current + 7) % 7;
  if (diff === 0) diff = 7;
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  return toISODate(next);
}

function detectCategory(text: string): EventCategory {
  const lower = stripAccents(text.toLowerCase());
  if (/(medico|doctor|dentista|farmacia|pastilla|vacuna|analisis|fisio|hospital|clinica|ginecologo|cita medica|psicologo)/.test(lower)) {
    return 'salud';
  }
  if (/(viaje|vuelo|avion|tren|hotel|escapada|vacaciones|maleta)/.test(lower)) {
    return 'viaje';
  }
  if (/(cena|comer|comida|cine|teatro|concierto|cumple|aniversario|fiesta|cita|copa|restaurante|plan)/.test(lower)) {
    return 'plan';
  }
  if (/(casa|limpiar|basura|alquiler|factura|luz|agua|compra|super|lavadora|plancha|paquete|repartidor|itv|coche)/.test(lower)) {
    return 'hogar';
  }
  if (/(trabajo|reunion|oficina|entrevista|examen|clase|entrega|curso)/.test(lower)) {
    return 'trabajo';
  }
  return 'recordatorio';
}

/**
 * Parses natural Spanish input into an event or shopping/task item.
 * Examples:
 *  - "Médico 24 dic 10:30"
 *  - "Mañana dentista a las 18h"
 *  - "Cada día pastilla 09:00"
 *  - "Viernes cena con amigos 21:30 los dos"
 *  - "Comprar leche y aguacates"
 */
export function parseSpanishQuickInput(
  rawInput: string,
  activePartner: PartnerId,
  partnerNames: { a: string; b: string }
): ParsedQuickInput {
  let working = rawInput.trim();
  const todayISO = getTodayISO();
  let date = todayISO;
  let detectedDate = false;
  let time: string | undefined;
  let recurrence: RecurrenceType = 'none';
  let owner: EventOwner = activePartner;

  // 1. Detect shopping / list intent if starts with "comprar" / "lista:" and has no explicit date/time
  const startsWithListCue = /^(comprar|lista:|compra:|apuntar en compra)\s+/i.test(working);

  // 2. Detect recurrence
  if (/\b(cada\s+d[ií]a|todos\s+los\s+d[ií]as|diario|a\s+diario)\b/i.test(working)) {
    recurrence = 'daily';
    detectedDate = true;
    working = working.replace(/\b(cada\s+d[ií]a|todos\s+los\s+d[ií]as|diario|a\s+diario)\b/gi, ' ');
  } else if (/\b(cada\s+semana|semanal|todas\s+las\s+semanas)\b/i.test(working)) {
    recurrence = 'weekly';
    detectedDate = true;
    working = working.replace(/\b(cada\s+semana|semanal|todas\s+las\s+semanas)\b/gi, ' ');
  } else if (/\b(cada\s+mes|mensual|todos\s+los\s+meses)\b/i.test(working)) {
    recurrence = 'monthly';
    detectedDate = true;
    working = working.replace(/\b(cada\s+mes|mensual|todos\s+los\s+meses)\b/gi, ' ');
  } else if (/\b(cada\s+a[ñn]o|anual|todos\s+los\s+a[ñn]os)\b/i.test(working)) {
    recurrence = 'yearly';
    detectedDate = true;
    working = working.replace(/\b(cada\s+a[ñn]o|anual|todos\s+los\s+a[ñn]os)\b/gi, ' ');
  } else {
    // "cada lunes", "todos los martes"
    const recWeekday = working.match(/\b(?:cada|todos\s+los)\s+(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)s?\b/i);
    if (recWeekday) {
      recurrence = 'weekly';
      detectedDate = true;
      const dayKey = stripAccents(recWeekday[1].toLowerCase());
      if (dayKey in WEEKDAY_MAP) {
        date = nextWeekdayISO(WEEKDAY_MAP[dayKey]);
      }
      working = working.replace(recWeekday[0], ' ');
    }
  }

  // 3. Detect owner mentions ("los dos", "juntos", or partner name)
  if (/\b(los\s+dos|ambos|juntos|pareja)\b/i.test(working)) {
    owner = 'both';
    working = working.replace(/\b(los\s+dos|ambos|juntos)\b/gi, ' ');
  } else {
    const nameA = stripAccents(partnerNames.a.toLowerCase());
    const nameB = stripAccents(partnerNames.b.toLowerCase());
    const lowerClean = stripAccents(working.toLowerCase());
    if (nameA.length >= 2 && new RegExp(`\\b(para\\s+)?${nameA}\\b`, 'i').test(lowerClean)) {
      owner = 'a';
    } else if (nameB.length >= 2 && new RegExp(`\\b(para\\s+)?${nameB}\\b`, 'i').test(lowerClean)) {
      owner = 'b';
    }
  }

  // 4. Detect time: "a las 10:30", "10:30", "18h", "9.30h"
  const timeMatch = working.match(/\b(?:a\s+las?\s+)?([01]?\d|2[0-3])(?:[:.]([0-5]\d)|\s*h(?:s|oras?)?)\b/i);
  if (timeMatch) {
    const hh = String(Number(timeMatch[1])).padStart(2, '0');
    const mm = timeMatch[2] ? timeMatch[2] : '00';
    time = `${hh}:${mm}`;
    working = working.replace(timeMatch[0], ' ');
  }

  // 5. Detect dates
  // 5a. "pasado mañana"
  if (/\bpasado\s+ma[ñn]ana\b/i.test(working)) {
    date = addDays(todayISO, 2);
    detectedDate = true;
    working = working.replace(/\b(?:el\s+)?pasado\s+ma[ñn]ana\b/gi, ' ');
  } else if (/\bma[ñn]ana\b/i.test(working)) {
    date = addDays(todayISO, 1);
    detectedDate = true;
    working = working.replace(/\bma[ñn]ana\b/gi, ' ');
  } else if (/\bhoy\b/i.test(working)) {
    date = todayISO;
    detectedDate = true;
    working = working.replace(/\bhoy\b/gi, ' ');
  }

  // 5b. Explicit "24 dic" or "24 de diciembre" or "el 24 de diciembre"
  const monthNamesPattern = Object.keys(MONTH_MAP).join('|');
  const explicitMonthRegex = new RegExp(`\\b(?:el\\s+)?(\\d{1,2})\\s+(?:de\\s+)?(${monthNamesPattern})\\b`, 'i');
  const explicitMonthMatch = working.match(explicitMonthRegex);
  if (explicitMonthMatch) {
    const day = Number(explicitMonthMatch[1]);
    const monthIdx = MONTH_MAP[explicitMonthMatch[2].toLowerCase()];
    if (day >= 1 && day <= 31 && monthIdx !== undefined) {
      const now = new Date();
      let year = now.getFullYear();
      const candidate = new Date(year, monthIdx, day);
      // If date already passed more than 30 days ago, assume next year
      const diffMs = candidate.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (diffMs < -30 * 24 * 60 * 60 * 1000) {
        year += 1;
      }
      date = toISODate(new Date(year, monthIdx, day));
      detectedDate = true;
      working = working.replace(explicitMonthMatch[0], ' ');
    }
  }

  // 5c. Numeric "24/12" or "24-12"
  const numericDateMatch = working.match(/\b(?:el\s+)?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (numericDateMatch) {
    const day = Number(numericDateMatch[1]);
    const month = Number(numericDateMatch[2]) - 1;
    const now = new Date();
    let year = numericDateMatch[3]
      ? Number(numericDateMatch[3].length === 2 ? `20${numericDateMatch[3]}` : numericDateMatch[3])
      : now.getFullYear();
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
      const candidate = new Date(year, month, day);
      if (!numericDateMatch[3] && candidate.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - 30 * 86400000) {
        year += 1;
      }
      date = toISODate(new Date(year, month, day));
      detectedDate = true;
      working = working.replace(numericDateMatch[0], ' ');
    }
  }

  // 5d. Weekday name: "el viernes", "viernes"
  if (!detectedDate) {
    const wdMatch = working.match(/\b(?:el\s+|este\s+|pr[oó]ximo\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i);
    if (wdMatch) {
      const key = stripAccents(wdMatch[1].toLowerCase());
      if (key in WEEKDAY_MAP) {
        date = nextWeekdayISO(WEEKDAY_MAP[key]);
        detectedDate = true;
        working = working.replace(wdMatch[0], ' ');
      }
    }
  }

  const intent: 'event' | 'list' = startsWithListCue && !detectedDate && !time ? 'list' : 'event';

  // Clean residual prepositions & whitespace
  let cleanedTitle = working
    .replace(/^(comprar|lista:|compra:|apuntar en compra)\s+/i, intent === 'list' ? '' : '$1 ')
    .replace(/\s+/g, ' ')
    .replace(/^\s*(el|la|los|las|a|en|de|para)\s+$/i, '')
    .trim();

  if (!cleanedTitle) cleanedTitle = rawInput.trim();
  cleanedTitle = cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1);

  return {
    intent,
    title: cleanedTitle,
    date,
    time,
    recurrence,
    category: detectCategory(rawInput),
    owner,
    detectedDate,
  };
}
