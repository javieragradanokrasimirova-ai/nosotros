import React from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  MapPin,
  Repeat,
} from 'lucide-react';
import { CalendarEvent, SpaceSettings } from '../types';
import { buildGoogleCalendarUrl, recurrenceLabel } from '../lib/dateUtils';
import { CATEGORY_META, getOwnerColor, OwnerPill } from './OwnerBadge';

interface EventRowProps {
  event: CalendarEvent;
  occurrenceDate: string;
  isCompleted: boolean;
  settings: SpaceSettings;
  onToggle: () => void;
  onEdit: () => void;
}

export const EventRow: React.FC<EventRowProps> = ({
  event,
  occurrenceDate,
  isCompleted,
  settings,
  onToggle,
  onEdit,
}) => {
  const accentColor = getOwnerColor(event.owner, settings);
  const CategoryIcon = CATEGORY_META[event.category].icon;

  return (
    <div
      className={`group relative flex items-start gap-3 p-3.5 rounded-2xl border transition-all ${
        isCompleted
          ? 'bg-[var(--bg-subtle)]/55 border-transparent opacity-65'
          : 'surface-card hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Left accent hairline */}
      <span
        className="absolute left-0 top-3.5 bottom-3.5 w-[3px] rounded-r-full transition-opacity"
        style={{ backgroundColor: accentColor, opacity: isCompleted ? 0.35 : 0.9 }}
      />

      {/* 1-tap completion checkbox */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={isCompleted ? 'Marcar como pendiente' : 'Marcar como hecho'}
        className={`mt-0.5 ml-1 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer ${
          isCompleted ? 'border-transparent text-white' : 'border-[var(--border-strong)] hover:border-[var(--ink-secondary)]'
        }`}
        style={isCompleted ? { backgroundColor: accentColor } : undefined}
      >
        {isCompleted && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
      </button>

      {/* Main clickable body */}
      <div
        role="button"
        tabIndex={0}
        onClick={onEdit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEdit();
          }
        }}
        className="flex-1 min-w-0 cursor-pointer"
      >
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`text-[15px] font-semibold leading-snug ${
              isCompleted ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {event.title}
          </h3>
          {event.time && (
            <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-[var(--ink-secondary)] shrink-0 mt-0.5">
              <Clock className="w-3 h-3 text-[var(--ink-muted)]" />
              {event.time}
            </span>
          )}
        </div>

        {(event.location || event.notes) && (
          <p className="mt-1 text-xs text-[var(--ink-secondary)] line-clamp-1 flex items-center gap-1.5">
            {event.location && (
              <span className="inline-flex items-center gap-0.5 shrink-0">
                <MapPin className="w-3 h-3 text-[var(--ink-muted)]" />
                {event.location}
              </span>
            )}
            {event.location && event.notes && <span className="text-[var(--ink-muted)]">·</span>}
            {event.notes && <span className="truncate">{event.notes}</span>}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <OwnerPill owner={event.owner} settings={settings} compact />
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
            <CategoryIcon className="w-3 h-3" />
            {CATEGORY_META[event.category].label}
          </span>
          {event.recurrence !== 'none' && (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <Repeat className="w-2.5 h-2.5" />
              {recurrenceLabel(event.recurrence)}
            </span>
          )}
        </div>
      </div>

      {/* 1-tap Google Calendar button */}
      <a
        href={buildGoogleCalendarUrl(event, occurrenceDate)}
        target="_blank"
        rel="noopener noreferrer"
        title="Añadir a Google Calendar"
        aria-label="Añadir a Google Calendar"
        onClick={(e) => e.stopPropagation()}
        className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
      >
        <CalendarPlus className="w-4 h-4" />
      </a>
    </div>
  );
};
