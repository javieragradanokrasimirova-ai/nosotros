import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Repeat,
  ShoppingBag,
  Sparkles,
  X,
  ArrowUp,
  User,
} from 'lucide-react';
import { CalendarEvent, EventOwner, PartnerId, SharedList, SpaceSettings } from '../types';
import { parseSpanishQuickInput } from '../lib/quickParser';
import { formatRelativeDayES, formatShortDateES, recurrenceLabel } from '../lib/dateUtils';
import { getOwnerColor, getOwnerLabel } from './OwnerBadge';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  activePartner: PartnerId;
  settings: SpaceSettings;
  lists: SharedList[];
  onCreateEvent: (
    ev: Omit<CalendarEvent, 'id' | 'completedDates' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => void;
  onAddToList: (listId: string, text: string) => void;
}

const PRESETS = [
  { label: 'Médico', template: 'Médico mañana 10:30' },
  { label: 'Pastilla diaria', template: 'Cada día pastilla 09:00' },
  { label: 'Cena juntos', template: 'Viernes cena 21:00 los dos' },
  { label: 'Comprar', template: 'Comprar ' },
];

export const QuickCaptureModal: React.FC<QuickCaptureModalProps> = ({
  open,
  onClose,
  activePartner,
  settings,
  lists,
  onCreateEvent,
  onAddToList,
}) => {
  const [text, setText] = useState('');
  const [ownerOverride, setOwnerOverride] = useState<EventOwner | null>(null);
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(60);

  const parsed = useMemo(
    () =>
      parseSpanishQuickInput(text, activePartner, {
        a: settings.partners.a.name,
        b: settings.partners.b.name,
      }),
    [text, activePartner, settings.partners.a.name, settings.partners.b.name]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const effectiveOwner = ownerOverride ?? parsed.owner;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    if (parsed.intent === 'list' && lists.length > 0) {
      onAddToList(lists[0].id, parsed.title);
    } else {
      onCreateEvent({
        title: parsed.title,
        date: parsed.date,
        time: parsed.time,
        owner: effectiveOwner,
        category: parsed.category,
        recurrence: parsed.recurrence,
        reminderMinutes: parsed.time ? reminderMinutes : null,
      });
    }

    setText('');
    setOwnerOverride(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg surface-card rounded-t-3xl sm:rounded-3xl p-5 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: getOwnerColor(effectiveOwner, settings) }}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Apuntar en 2 segundos</h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Escribe normal: “Médico 24 dic 10:30” o “Comprar leche”
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="relative">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ej: Dentista mañana 18h, Cada día vitaminas 9:00..."
              autoFocus
              className="w-full px-4 py-3.5 pr-12 rounded-2xl bg-[var(--bg-subtle)] text-[15px] font-medium outline-none border border-transparent focus:border-[var(--border-strong)] transition-colors"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-white disabled:opacity-35 transition-all active:scale-95 cursor-pointer"
              style={{ backgroundColor: getOwnerColor(effectiveOwner, settings) }}
              aria-label="Guardar"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>

          {/* Live smart interpretation pills */}
          {text.trim() ? (
            <div className="mt-3 p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {parsed.intent === 'list' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Añadir a {lists[0]?.title || 'Lista'}
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-medium">
                      <Calendar className="w-3 h-3 text-[var(--ink-secondary)]" />
                      {formatRelativeDayES(parsed.date)} ({formatShortDateES(parsed.date)})
                    </span>
                    {parsed.time && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-medium tabular-nums">
                        <Clock className="w-3 h-3 text-[var(--ink-secondary)]" />
                        {parsed.time}
                      </span>
                    )}
                    {parsed.recurrence !== 'none' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium">
                        <Repeat className="w-3 h-3" />
                        {recurrenceLabel(parsed.recurrence)}
                      </span>
                    )}
                  </>
                )}
              </div>

              {parsed.intent === 'event' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-[var(--ink-muted)] mr-1" />
                    {(['a', 'b', 'both'] as EventOwner[]).map((ow) => {
                      const active = effectiveOwner === ow;
                      return (
                        <button
                          key={ow}
                          type="button"
                          onClick={() => setOwnerOverride(ow)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                            active
                              ? 'text-white shadow-xs'
                              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                          }`}
                          style={active ? { backgroundColor: getOwnerColor(ow, settings) } : undefined}
                        >
                          {getOwnerLabel(ow, settings)}
                        </button>
                      );
                    })}
                  </div>

                  {parsed.time && (
                    <select
                      value={reminderMinutes === null ? 'none' : String(reminderMinutes)}
                      onChange={(e) =>
                        setReminderMinutes(e.target.value === 'none' ? null : Number(e.target.value))
                      }
                      className="text-[11px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-full px-2.5 py-1 text-[var(--ink-secondary)] outline-none"
                    >
                      <option value="0">Aviso a la hora</option>
                      <option value="15">15 min antes</option>
                      <option value="60">1 hora antes</option>
                      <option value="1440">1 día antes</option>
                      <option value="none">Sin aviso</option>
                    </select>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setText(p.template)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
