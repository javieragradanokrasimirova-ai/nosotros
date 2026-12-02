import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AppState, CalendarEvent, EventOwner } from '../types';
import {
  formatLongDateES,
  getMonthGridDates,
  getOccurrencesForDate,
  getTodayISO,
  MONTHS_ES,
  WEEKDAYS_SHORT_MON_ES,
} from '../lib/dateUtils';
import { EventRow } from '../components/EventRow';
import { getOwnerColor } from '../components/OwnerBadge';

interface CalendarViewProps {
  state: AppState;
  onToggleOccurrence: (eventId: string, date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onOpenNewEvent: (date: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  state,
  onToggleOccurrence,
  onEditEvent,
  onOpenNewEvent,
}) => {
  const todayISO = getTodayISO();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [ownerFilter, setOwnerFilter] = useState<'all' | EventOwner>('all');

  const filteredEvents = useMemo(() => {
    if (ownerFilter === 'all') return state.events;
    return state.events.filter((e) => e.owner === ownerFilter || (ownerFilter !== 'both' && e.owner === 'both'));
  }, [state.events, ownerFilter]);

  const monthCells = useMemo(
    () => getMonthGridDates(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedOccurrences = useMemo(
    () => getOccurrencesForDate(filteredEvents, selectedDate),
    [filteredEvents, selectedDate]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(todayISO);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header & Owner filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-3xl capitalize">
            {MONTHS_ES[viewMonth]} <span className="text-[var(--ink-muted)] font-medium font-mono-num text-2xl">{viewYear}</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] text-xs font-medium">
            {(['all', 'a', 'b', 'both'] as const).map((f) => {
              const label =
                f === 'all'
                  ? 'Todos'
                  : f === 'a'
                  ? state.settings.partners.a.name
                  : f === 'b'
                  ? state.settings.partners.b.name
                  : 'Juntos';
              const active = ownerFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOwnerFilter(f)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Mes anterior"
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Mes siguiente"
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-4 sm:p-5">
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS_SHORT_MON_ES.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] py-1"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const occs = getOccurrencesForDate(filteredEvents, cell.iso);
              const isToday = cell.iso === todayISO;
              const isSelected = cell.iso === selectedDate;
              // Collect up to 3 distinct owner colors for dots
              const dotColors = Array.from(
                new Set(occs.map((o) => getOwnerColor(o.event.owner, state.settings)))
              ).slice(0, 3);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] shadow-sm'
                      : isToday
                      ? 'bg-[var(--bg-subtle)] font-bold ring-1 ring-[var(--border-strong)]'
                      : cell.inMonth
                      ? 'hover:bg-[var(--bg-hover)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-muted)]/55 hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span className="text-sm tabular-nums leading-none">{cell.dayNum}</span>
                  <div className="flex items-center gap-0.5 h-1.5">
                    {dotColors.map((col, idx) => (
                      <span
                        key={idx}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected ? 'var(--bg-surface)' : col,
                        }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: state.settings.partners.a.color }}
              />
              {state.settings.partners.a.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: state.settings.partners.b.color }}
              />
              {state.settings.partners.b.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-both)' }}
              />
              Los dos
            </span>
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono-num text-[11px] uppercase tracking-[0.12em] font-semibold text-[var(--ink-muted)]">
                Agenda del día
              </p>
              <h2 className="font-display font-bold text-xl">
                {formatLongDateES(selectedDate)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewEvent(selectedDate)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Añadir
            </button>
          </div>

          {selectedOccurrences.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--ink-secondary)]">
                Sin eventos este día
              </p>
              <button
                type="button"
                onClick={() => onOpenNewEvent(selectedDate)}
                className="text-xs font-semibold underline underline-offset-4 text-[var(--ink-primary)] cursor-pointer"
              >
                Apuntar algo para el {selectedDate.split('-').reverse().slice(0, 2).join('/')}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedOccurrences.map((occ) => (
                <EventRow
                  key={`${occ.event.id}-${occ.occurrenceDate}`}
                  event={occ.event}
                  occurrenceDate={occ.occurrenceDate}
                  isCompleted={occ.isCompleted}
                  settings={state.settings}
                  onToggle={() => onToggleOccurrence(occ.event.id, occ.occurrenceDate)}
                  onEdit={() => onEditEvent(occ.event)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
