import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Download,
  MapPin,
  Trash2,
  X,
  Repeat,
  Bell,
} from 'lucide-react';
import {
  CalendarEvent,
  EventCategory,
  EventOwner,
  PartnerId,
  RecurrenceType,
  SpaceSettings,
} from '../types';
import { buildGoogleCalendarUrl, downloadICS, getTodayISO } from '../lib/dateUtils';
import { CATEGORY_META, getOwnerColor, getOwnerLabel } from './OwnerBadge';

interface EventModalProps {
  open: boolean;
  onClose: () => void;
  editingEvent: CalendarEvent | null;
  defaultDate?: string;
  activePartner: PartnerId;
  settings: SpaceSettings;
  onSave: (
    data: Omit<CalendarEvent, 'id' | 'completedDates' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDelete?: (id: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  open,
  onClose,
  editingEvent,
  defaultDate,
  activePartner,
  settings,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [time, setTime] = useState('');
  const [owner, setOwner] = useState<EventOwner>(activePartner);
  const [category, setCategory] = useState<EventCategory>('recordatorio');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(60);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDate(editingEvent.date);
      setTime(editingEvent.time || '');
      setOwner(editingEvent.owner);
      setCategory(editingEvent.category);
      setRecurrence(editingEvent.recurrence);
      setReminderMinutes(editingEvent.reminderMinutes);
      setLocation(editingEvent.location || '');
      setNotes(editingEvent.notes || '');
    } else {
      setTitle('');
      setDate(defaultDate || getTodayISO());
      setTime('');
      setOwner(activePartner);
      setCategory('recordatorio');
      setRecurrence('none');
      setReminderMinutes(60);
      setLocation('');
      setNotes('');
    }
  }, [open, editingEvent, defaultDate, activePartner]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        title: title.trim(),
        date,
        time: time || undefined,
        owner,
        category,
        recurrence,
        reminderMinutes,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      },
      editingEvent?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto surface-card rounded-t-3xl sm:rounded-3xl p-5 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-display text-2xl tracking-tight">
            {editingEvent ? 'Editar evento' : 'Nuevo evento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Cita con el médico, Cena, Recoger paquete..."
              autoFocus
              className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] text-base font-medium outline-none border border-transparent focus:border-[var(--border-strong)]"
            />
          </div>

          {/* Owner selector */}
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
              ¿Para quién es?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['a', 'b', 'both'] as EventOwner[]).map((ow) => {
                const active = owner === ow;
                return (
                  <button
                    key={ow}
                    type="button"
                    onClick={() => setOwner(ow)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      active
                        ? 'text-white border-transparent shadow-xs'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-transparent hover:border-[var(--border-strong)]'
                    }`}
                    style={active ? { backgroundColor: getOwnerColor(ow, settings) } : undefined}
                  >
                    {getOwnerLabel(ow, settings)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Fecha
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none border border-transparent focus:border-[var(--border-strong)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Hora (opcional)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none border border-transparent focus:border-[var(--border-strong)]"
              />
            </div>
          </div>

          {/* Recurrence & Reminder */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] mb-1">
                <Repeat className="w-3 h-3" /> Repetir
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              >
                <option value="none">Una sola vez</option>
                <option value="daily">Cada día</option>
                <option value="weekly">Cada semana</option>
                <option value="monthly">Cada mes</option>
                <option value="yearly">Cada año</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] mb-1">
                <Bell className="w-3 h-3" /> Recordatorio
              </label>
              <select
                value={reminderMinutes === null ? 'none' : String(reminderMinutes)}
                onChange={(e) =>
                  setReminderMinutes(e.target.value === 'none' ? null : Number(e.target.value))
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              >
                <option value="0">A la hora exacta</option>
                <option value="15">15 min antes</option>
                <option value="60">1 hora antes</option>
                <option value="1440">1 día antes</option>
                <option value="none">Sin aviso</option>
              </select>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
              Categoría
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_META) as EventCategory[]).map((cat) => {
                const Icon = CATEGORY_META[cat].icon;
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {CATEGORY_META[cat].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & Notes */}
          <div className="space-y-2.5">
            <div className="relative">
              <MapPin className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Lugar (opcional)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none border border-transparent focus:border-[var(--border-strong)]"
              />
            </div>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas útiles (ej: llevar DNI, tarjeta sanitaria...)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none resize-none border border-transparent focus:border-[var(--border-strong)]"
            />
          </div>

          {/* 1-tap external calendar integration when editing */}
          {editingEvent && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <a
                href={buildGoogleCalendarUrl(editingEvent)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--ink-primary)] transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Añadir a Google Calendar
              </a>
              <button
                type="button"
                onClick={() => downloadICS(editingEvent)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--ink-secondary)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                .ics
              </button>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            {editingEvent && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingEvent.id);
                  onClose();
                }}
                className="p-3 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                aria-label="Eliminar evento"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3 rounded-2xl text-sm font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: getOwnerColor(owner, settings) }}
            >
              {editingEvent ? 'Guardar cambios' : 'Guardar evento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
