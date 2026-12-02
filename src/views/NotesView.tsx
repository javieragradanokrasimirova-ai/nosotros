import React, { useState } from 'react';
import { Pin, Plus, Trash2, CalendarHeart, StickyNote } from 'lucide-react';
import { AppState, CountdownItem, NoteTone, QuickNote } from '../types';
import { diffDays, formatShortDateES, getTodayISO } from '../lib/dateUtils';

interface NotesViewProps {
  state: AppState;
  onAddNote: (note: Omit<QuickNote, 'id' | 'author' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, patch: Partial<QuickNote>) => void;
  onDeleteNote: (id: string) => void;
  onAddCountdown: (item: Omit<CountdownItem, 'id' | 'createdBy' | 'createdAt'>) => void;
  onDeleteCountdown: (id: string) => void;
}

const NOTE_TONE_CLASSES: Record<NoteTone, string> = {
  paper: 'bg-[var(--bg-surface)] border-[var(--border-hairline)]',
  sand: 'bg-[#FAF3E3] dark:bg-[#2A241A] border-[#EBDDC0] dark:border-[#3D3425]',
  terracotta: 'bg-[#FDF0EA] dark:bg-[#2C1E19] border-[#F4D3C4] dark:border-[#442C24]',
  sage: 'bg-[#EDF5F0] dark:bg-[#19261F] border-[#CFE3D6] dark:border-[#263B30]',
  sky: 'bg-[#EDF3FA] dark:bg-[#19222E] border-[#CFDFEF] dark:border-[#27364A]',
};

const TONE_SWATCHES: { id: NoteTone; dot: string }[] = [
  { id: 'paper', dot: '#FFFFFF' },
  { id: 'sand', dot: '#F4DFB0' },
  { id: 'terracotta', dot: '#F0BBA5' },
  { id: 'sage', dot: '#B6D9C3' },
  { id: 'sky', dot: '#B7D1EC' },
];

const COUNTDOWN_EMOJIS = ['✈️', '❤️', '🎉', '🏖️', '🎶', '🍽️', '🎂', '✨'];

export const NotesView: React.FC<NotesViewProps> = ({
  state,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddCountdown,
  onDeleteCountdown,
}) => {
  const todayISO = getTodayISO();

  // New note form
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTone, setNoteTone] = useState<NoteTone>('sand');
  const [notePinned, setNotePinned] = useState(true);

  // New countdown form
  const [showCdForm, setShowCdForm] = useState(false);
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('');
  const [cdEmoji, setCdEmoji] = useState('✈️');
  const [cdNote, setCdNote] = useState('');

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteContent.trim()) return;
    onAddNote({
      title: noteTitle.trim() || 'Nota rápida',
      content: noteContent.trim(),
      tone: noteTone,
      pinned: notePinned,
    });
    setNoteTitle('');
    setNoteContent('');
    setShowNoteForm(false);
  };

  const handleSaveCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdTitle.trim() || !cdDate) return;
    onAddCountdown({
      title: cdTitle.trim(),
      targetDate: cdDate,
      emoji: cdEmoji,
      accent: 'both',
      note: cdNote.trim() || undefined,
    });
    setCdTitle('');
    setCdDate('');
    setCdNote('');
    setShowCdForm(false);
  };

  const sortedNotes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const sortedCountdowns = [...state.countdowns].sort((a, b) =>
    a.targetDate.localeCompare(b.targetDate)
  );

  return (
    <div className="space-y-8 animate-fade-up">
      {/* SECTION 1: COUNTDOWNS */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)] flex items-center gap-1.5">
              <CalendarHeart className="w-3.5 h-3.5" /> Fechas especiales
            </p>
            <h1 className="font-serif-display text-3xl tracking-tight mt-0.5">
              Cuentas atrás
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCdForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva fecha
          </button>
        </div>

        {showCdForm && (
          <form
            onSubmit={handleSaveCountdown}
            className="surface-card rounded-2xl p-4 space-y-3 animate-fade-up"
          >
            <div className="flex flex-wrap gap-1.5">
              {COUNTDOWN_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setCdEmoji(em)}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center cursor-pointer ${
                    cdEmoji === em ? 'bg-[var(--ink-primary)] scale-105' : 'bg-[var(--bg-subtle)]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={cdTitle}
                onChange={(e) => setCdTitle(e.target.value)}
                placeholder="Ej: Viaje a Roma, Aniversario..."
                className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              />
              <input
                type="date"
                required
                value={cdDate}
                onChange={(e) => setCdDate(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={cdNote}
                onChange={(e) => setCdNote(e.target.value)}
                placeholder="Detalle opcional (ej: vuelos reservados)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sortedCountdowns.map((cd) => {
            const days = diffDays(todayISO, cd.targetDate);
            const passed = days < 0;
            return (
              <div
                key={cd.id}
                className="group surface-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-11 h-11 rounded-2xl bg-[var(--bg-subtle)] flex items-center justify-center text-xl shrink-0">
                    {cd.emoji}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold truncate">{cd.title}</h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {formatShortDateES(cd.targetDate)}
                      {cd.note ? ` · ${cd.note}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="font-serif-display text-3xl leading-none tabular-nums block">
                      {passed ? 'Pasó' : days === 0 ? '¡Hoy!' : days}
                    </span>
                    {!passed && days > 0 && (
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--ink-muted)]">
                        {days === 1 ? 'día' : 'días'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCountdown(cd.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-500 transition-opacity cursor-pointer"
                    aria-label="Eliminar cuenta atrás"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: QUICK NOTES BOARD */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)] flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5" /> Tablón compartido
            </p>
            <h2 className="font-serif-display text-3xl tracking-tight mt-0.5">
              Notas rápidas
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowNoteForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva nota
          </button>
        </div>

        {showNoteForm && (
          <form
            onSubmit={handleSaveNote}
            className="surface-card rounded-2xl p-4 space-y-3 animate-fade-up"
          >
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Título de la nota"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm font-semibold outline-none"
            />
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Escribe algo que queráis tener siempre a mano..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {TONE_SWATCHES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setNoteTone(s.id)}
                    className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                      noteTone === s.id
                        ? 'scale-115 ring-2 ring-[var(--ink-primary)] border-transparent'
                        : 'border-[var(--border-strong)]'
                    }`}
                    style={{ backgroundColor: s.dot }}
                    aria-label={`Color ${s.id}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setNotePinned((p) => !p)}
                  className={`ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
                    notePinned
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <Pin className="w-3 h-3" />
                  Fijar en Hoy
                </button>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
              >
                Guardar nota
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {sortedNotes.map((note) => {
            const author = state.settings.partners[note.author];
            return (
              <div
                key={note.id}
                className={`group rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${NOTE_TONE_CLASSES[note.tone]}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="text-[15px] font-semibold leading-snug">{note.title}</h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                        title={note.pinned ? 'Quitar de Hoy' : 'Fijar en Hoy'}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          note.pinned
                            ? 'text-[var(--ink-primary)] bg-black/5 dark:bg-white/10'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-500 transition-colors cursor-pointer"
                        aria-label="Eliminar nota"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: author.color }}
                    >
                      {author.initial}
                    </span>
                    {author.name}
                  </span>
                  {note.pinned && <span className="font-medium">Fijada en Hoy</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
