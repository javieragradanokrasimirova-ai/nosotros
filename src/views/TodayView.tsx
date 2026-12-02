import React, { useMemo } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Pin,
  Plus,
  Sparkles,
  Activity,
} from 'lucide-react';
import { AppState, CalendarEvent, NavTab, PartnerId } from '../types';
import {
  addDays,
  diffDays,
  formatLongDateES,
  formatRelativeDayES,
  formatRelativeTimestamp,
  formatShortDateES,
  getOccurrencesForDate,
  getTodayISO,
  getTomorrowISO,
} from '../lib/dateUtils';
import { EventRow } from '../components/EventRow';

interface TodayViewProps {
  state: AppState;
  activePartner: PartnerId;
  onToggleOccurrence: (eventId: string, date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onOpenQuickCapture: () => void;
  onOpenNewEvent: (date?: string) => void;
  onNavigate: (tab: NavTab) => void;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 13) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  activePartner,
  onToggleOccurrence,
  onEditEvent,
  onOpenQuickCapture,
  onOpenNewEvent,
  onNavigate,
}) => {
  const todayISO = getTodayISO();
  const tomorrowISO = getTomorrowISO();
  const partner = state.settings.partners[activePartner];

  const todayOccurrences = useMemo(
    () => getOccurrencesForDate(state.events, todayISO),
    [state.events, todayISO]
  );

  const tomorrowOccurrences = useMemo(
    () => getOccurrencesForDate(state.events, tomorrowISO),
    [state.events, tomorrowISO]
  );

  // Next 14 days (after tomorrow) upcoming non-daily highlights
  const upcomingLater = useMemo(() => {
    const items: { event: CalendarEvent; date: string }[] = [];
    for (let i = 2; i <= 30; i++) {
      const d = addDays(todayISO, i);
      const occs = getOccurrencesForDate(state.events, d);
      for (const o of occs) {
        if (o.event.recurrence === 'daily') continue;
        items.push({ event: o.event, date: d });
      }
      if (items.length >= 4) break;
    }
    return items.slice(0, 4);
  }, [state.events, todayISO]);

  const pinnedNotes = useMemo(
    () => state.notes.filter((n) => n.pinned).slice(0, 3),
    [state.notes]
  );

  const activeCountdowns = useMemo(
    () =>
      [...state.countdowns]
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
        .filter((c) => diffDays(todayISO, c.targetDate) >= 0)
        .slice(0, 3),
    [state.countdowns, todayISO]
  );

  const pendingTodayCount = todayOccurrences.filter((o) => !o.isCompleted).length;
  const recentActivity = state.activity.slice(0, 4);

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Editorial Greeting Header */}
      <header className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {formatLongDateES(todayISO)}
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl tracking-tight mt-1">
              {getGreeting()}, {partner.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onOpenNewEvent(todayISO)}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white transition-transform active:scale-95 cursor-pointer shrink-0"
            style={{ backgroundColor: partner.color }}
          >
            <Plus className="w-4 h-4" />
            Nuevo evento
          </button>
        </div>

        {/* Frictionless 2-second Quick Capture Trigger Bar */}
        <button
          type="button"
          onClick={onOpenQuickCapture}
          className="w-full surface-card rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left hover:border-[var(--border-strong)] transition-all group cursor-pointer"
        >
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 transition-transform group-hover:scale-105"
            style={{ backgroundColor: partner.color }}
          >
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="flex-1 text-sm text-[var(--ink-muted)] truncate">
            Apunta algo en 2 seg... ej. “Médico 24 dic 10:30” o “Comprar leche”
          </span>
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)] bg-[var(--bg-subtle)] rounded-lg">
            Ctrl K
          </kbd>
        </button>
      </header>

      {/* Main 2-column editorial layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Today & Tomorrow */}
        <div className="lg:col-span-7 space-y-6">
          {/* HOY */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif-display text-2xl tracking-tight">Hoy</h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] tabular-nums">
                  {pendingTodayCount === 0
                    ? 'Todo al día'
                    : `${pendingTodayCount} pendiente${pendingTodayCount === 1 ? '' : 's'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenNewEvent(todayISO)}
                className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir hoy
              </button>
            </div>

            {todayOccurrences.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600/75" />
                <p className="text-sm font-semibold">Día despejado</p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  No hay citas ni recordatorios pendientes para hoy.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayOccurrences.map((occ) => (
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
          </section>

          {/* MAÑANA */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <h2 className="font-serif-display text-2xl tracking-tight">Mañana</h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  {formatShortDateES(tomorrowISO)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenNewEvent(tomorrowISO)}
                className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir mañana
              </button>
            </div>

            {tomorrowOccurrences.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-4 text-xs text-[var(--ink-secondary)]">
                Nada apuntado para mañana todavía.
              </div>
            ) : (
              <div className="space-y-2.5">
                {tomorrowOccurrences.map((occ) => (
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
          </section>

          {/* PRÓXIMAMENTE */}
          {upcomingLater.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  Próximamente en el calendario
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
                >
                  Ver mes <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="surface-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                {upcomingLater.map(({ event, date }) => {
                  const days = diffDays(todayISO, date);
                  return (
                    <button
                      key={`${event.id}-${date}`}
                      type="button"
                      onClick={() => onEditEvent(event)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              event.owner === 'a'
                                ? state.settings.partners.a.color
                                : event.owner === 'b'
                                ? state.settings.partners.b.color
                                : 'var(--accent-both)',
                          }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{event.title}</p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {formatRelativeDayES(date)} · {formatShortDateES(date)}
                            {event.time ? ` · ${event.time}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] tabular-nums shrink-0">
                        en {days}d
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right column: Countdowns, Pinned Notes, Recent Activity */}
        <div className="lg:col-span-5 space-y-5">
          {/* Cuentas atrás */}
          {activeCountdowns.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  Cuenta atrás
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  Gestionar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {activeCountdowns.map((cd) => {
                  const remaining = diffDays(todayISO, cd.targetDate);
                  return (
                    <div
                      key={cd.id}
                      className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-2xl bg-[var(--bg-subtle)] flex items-center justify-center text-lg shrink-0">
                          {cd.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{cd.title}</p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {formatShortDateES(cd.targetDate)}
                            {cd.note ? ` · ${cd.note}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-serif-display text-2xl leading-none tabular-nums block">
                          {remaining === 0 ? '¡Hoy!' : remaining}
                        </span>
                        {remaining > 0 && (
                          <span className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)] font-semibold">
                            {remaining === 1 ? 'día' : 'días'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Notas fijadas */}
          {pinnedNotes.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
                  <Pin className="w-3 h-3" /> Notas fijadas
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  Ver todas
                </button>
              </div>
              <div className="space-y-2">
                {pinnedNotes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => onNavigate('notes')}
                    className="surface-card rounded-2xl p-3.5 cursor-pointer hover:border-[var(--border-strong)] transition-colors"
                  >
                    <p className="text-sm font-semibold mb-1">{note.title}</p>
                    <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Actividad reciente de la pareja */}
          {recentActivity.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
                <Activity className="w-3 h-3" /> Actividad reciente
              </h2>
              <div className="surface-card rounded-2xl p-3.5 space-y-3">
                {recentActivity.map((act) => {
                  const actor = state.settings.partners[act.actor];
                  return (
                    <div key={act.id} className="flex items-start gap-2.5 text-xs">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 mt-0.5"
                        style={{ backgroundColor: actor.color }}
                      >
                        {actor.initial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[var(--ink-primary)] leading-snug">
                          <span className="font-semibold">{actor.name}</span> {act.action}{' '}
                          <span className="font-medium">“{act.target}”</span>
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                          {formatRelativeTimestamp(act.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Quick shortcut to Shopping List */}
          {state.lists[0] && (
            <button
              type="button"
              onClick={() => onNavigate('lists')}
              className="w-full surface-card rounded-2xl p-4 flex items-center justify-between hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{state.lists[0].emoji}</span>
                <div className="text-left">
                  <p className="text-sm font-semibold">{state.lists[0].title}</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {state.lists[0].items.filter((i) => !i.done).length} pendientes por comprar
                  </p>
                </div>
              </div>
              <CalendarDays className="w-4 h-4 text-[var(--ink-muted)]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
