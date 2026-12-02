import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Pin,
  Plus,
  Sparkles,
  Activity,
} from 'lucide-react';
import { AppState, CalendarEvent, EventOwner, NavTab, PartnerId } from '../types';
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
import { ClearDayIllustration, VectorIconBadge } from '../components/AppArtwork';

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
  const [ownerFilter, setOwnerFilter] = useState<'all' | EventOwner>('all');

  const filteredEvents = useMemo(() => {
    if (ownerFilter === 'all') return state.events;
    return state.events.filter(
      (e) => e.owner === ownerFilter || (ownerFilter !== 'both' && e.owner === 'both')
    );
  }, [state.events, ownerFilter]);

  const todayOccurrences = useMemo(
    () => getOccurrencesForDate(filteredEvents, todayISO),
    [filteredEvents, todayISO]
  );

  const tomorrowOccurrences = useMemo(
    () => getOccurrencesForDate(filteredEvents, tomorrowISO),
    [filteredEvents, tomorrowISO]
  );

  const upcomingLater = useMemo(() => {
    const items: { event: CalendarEvent; date: string }[] = [];
    for (let i = 2; i <= 30; i++) {
      const d = addDays(todayISO, i);
      const occs = getOccurrencesForDate(filteredEvents, d);
      for (const o of occs) {
        if (o.event.recurrence === 'daily') continue;
        items.push({ event: o.event, date: d });
      }
      if (items.length >= 4) break;
    }
    return items.slice(0, 4);
  }, [filteredEvents, todayISO]);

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

  const totalToday = todayOccurrences.length;
  const doneToday = todayOccurrences.filter((o) => o.isCompleted).length;
  const pendingTodayCount = totalToday - doneToday;
  const progressPct = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 100;
  const recentActivity = state.activity.slice(0, 4);

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Studio Greeting Header + Quick Filter */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              {formatLongDateES(todayISO)}
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl mt-1">
              {getGreeting()}, {partner.name}
            </h1>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-xs font-medium">
              {(['all', 'a', 'b'] as const).map((f) => {
                const label =
                  f === 'all'
                    ? 'Todo'
                    : f === 'a'
                    ? state.settings.partners.a.name
                    : state.settings.partners.b.name;
                const active = ownerFilter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOwnerFilter(f)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => onOpenNewEvent(todayISO)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo evento
            </button>
          </div>
        </div>

        {/* Frictionless 2-second Quick Capture Bar */}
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
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 font-mono-num text-[11px] font-medium text-[var(--ink-muted)] bg-[var(--bg-subtle)] rounded-lg">
            Ctrl K
          </kbd>
        </button>
      </header>

      {/* Main 2-column Bento-style grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Today, Tomorrow & Upcoming */}
        <div className="lg:col-span-7 space-y-6">
          {/* HOY */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display font-bold text-2xl">Hoy</h2>
                <span className="font-mono-num text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                  {pendingTodayCount === 0
                    ? 'Al día'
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

            {/* Subtle daily completion bar */}
            {totalToday > 0 && (
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%`, backgroundColor: partner.color }}
                  />
                </div>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {doneToday}/{totalToday}
                </span>
              </div>
            )}

            {todayOccurrences.length === 0 ? (
              <div className="surface-card rounded-3xl p-7 text-center flex flex-col items-center gap-2">
                <ClearDayIllustration className="w-24 h-20" />
                <p className="font-display font-semibold text-base">Día despejado</p>
                <p className="text-xs text-[var(--ink-secondary)] max-w-xs">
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
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display font-bold text-2xl">Mañana</h2>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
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
                <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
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
                      <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] shrink-0">
                        en {days}d
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right column: Countdowns, Pinned Notes, Recent Activity & Shopping Summary */}
        <div className="lg:col-span-5 space-y-5">
          {activeCountdowns.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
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
                      onClick={() => onNavigate('notes')}
                      className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-[var(--border-strong)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <VectorIconBadge iconId={cd.emoji} size="lg" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{cd.title}</p>
                          <p className="text-xs text-[var(--ink-muted)] truncate">
                            {formatShortDateES(cd.targetDate)}
                            {cd.note ? ` · ${cd.note}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-display font-bold text-2xl leading-none font-mono-num block">
                          {remaining === 0 ? 'Hoy' : remaining}
                        </span>
                        {remaining > 0 && (
                          <span className="font-mono-num text-[10px] uppercase tracking-wider text-[var(--ink-muted)] font-semibold">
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

          {pinnedNotes.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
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

          {recentActivity.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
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

          {state.lists[0] && (
            <button
              type="button"
              onClick={() => onNavigate('lists')}
              className="w-full surface-card rounded-2xl p-4 flex items-center justify-between hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <VectorIconBadge iconId={state.lists[0].emoji} size="md" />
                <div className="text-left">
                  <p className="text-sm font-semibold">{state.lists[0].title}</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {state.lists[0].items.filter((i) => !i.done).length} pendientes por tachar
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--ink-muted)]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
