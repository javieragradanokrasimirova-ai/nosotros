import React, { useEffect, useState } from 'react';
import {
  Pin,
  Plus,
  Trash2,
  CalendarHeart,
  StickyNote,
  Pencil,
  X,
} from 'lucide-react';
import { AppState, CountdownItem, NoteTone, QuickNote } from '../types';
import { diffDays, formatShortDateES, getTodayISO } from '../lib/dateUtils';
import {
  COUNTDOWN_ICON_OPTIONS,
  resolveIconOption,
  VectorIconBadge,
} from '../components/AppArtwork';

interface NotesViewProps {
  state: AppState;
  onAddNote: (note: Omit<QuickNote, 'id' | 'author' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, patch: Partial<QuickNote>) => void;
  onDeleteNote: (id: string) => void;
  onAddCountdown: (item: Omit<CountdownItem, 'id' | 'createdBy' | 'createdAt'>) => void;
  onUpdateCountdown: (id: string, patch: Partial<CountdownItem>) => void;
  onDeleteCountdown: (id: string) => void;
}

const NOTE_TONE_CLASSES: Record<NoteTone, string> = {
  paper: 'bg-[var(--bg-surface)] border-[var(--border-hairline)]',
  sand: 'bg-[#FEF9EC] dark:bg-[#242016] border-[#F0E1BE] dark:border-[#3A3220]',
  terracotta: 'bg-[#FEF2F0] dark:bg-[#291B19] border-[#F6D3CC] dark:border-[#422824]',
  sage: 'bg-[#EFF8F5] dark:bg-[#152420] border-[#CBE6DC] dark:border-[#233B34]',
  sky: 'bg-[#EFF5FE] dark:bg-[#161F2E] border-[#CCE0F8] dark:border-[#24344D]',
};

const TONE_SWATCHES: { id: NoteTone; dot: string; label: string }[] = [
  { id: 'paper', dot: '#FFFFFF', label: 'Blanco' },
  { id: 'sand', dot: '#F7E1AC', label: 'Arena' },
  { id: 'terracotta', dot: '#F4B9AE', label: 'Coral' },
  { id: 'sage', dot: '#AEDCC9', label: 'Menta' },
  { id: 'sky', dot: '#B1CFF8', label: 'Cielo' },
];

export const NotesView: React.FC<NotesViewProps> = ({
  state,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddCountdown,
  onUpdateCountdown,
  onDeleteCountdown,
}) => {
  const todayISO = getTodayISO();

  // Note editor modal (for both creating AND editing existing notes!)
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTone, setNoteTone] = useState<NoteTone>('paper');
  const [notePinned, setNotePinned] = useState(true);

  // Countdown editor modal (for both creating AND editing existing countdowns!)
  const [cdModalOpen, setCdModalOpen] = useState(false);
  const [editingCdId, setEditingCdId] = useState<string | null>(null);
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('');
  const [cdIcon, setCdIcon] = useState('plane');
  const [cdNote, setCdNote] = useState('');

  useEffect(() => {
    if (!noteModalOpen && !cdModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNoteModalOpen(false);
        setCdModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [noteModalOpen, cdModalOpen]);

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteTone('paper');
    setNotePinned(true);
    setNoteModalOpen(true);
  };

  const openEditNote = (note: QuickNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteTone(note.tone);
    setNotePinned(note.pinned);
    setNoteModalOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteContent.trim()) return;
    const payload = {
      title: noteTitle.trim() || 'Nota rápida',
      content: noteContent.trim(),
      tone: noteTone,
      pinned: notePinned,
    };
    if (editingNoteId) {
      onUpdateNote(editingNoteId, payload);
    } else {
      onAddNote(payload);
    }
    setNoteModalOpen(false);
  };

  const openNewCountdown = () => {
    setEditingCdId(null);
    setCdTitle('');
    setCdDate('');
    setCdIcon('plane');
    setCdNote('');
    setCdModalOpen(true);
  };

  const openEditCountdown = (cd: CountdownItem) => {
    setEditingCdId(cd.id);
    setCdTitle(cd.title);
    setCdDate(cd.targetDate);
    setCdIcon(resolveIconOption(cd.emoji).id);
    setCdNote(cd.note || '');
    setCdModalOpen(true);
  };

  const handleSaveCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdTitle.trim() || !cdDate) return;
    const payload = {
      title: cdTitle.trim(),
      targetDate: cdDate,
      emoji: cdIcon,
      accent: 'both' as const,
      note: cdNote.trim() || undefined,
    };
    if (editingCdId) {
      onUpdateCountdown(editingCdId, payload);
    } else {
      onAddCountdown(payload);
    }
    setCdModalOpen(false);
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
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
              <CalendarHeart className="w-3.5 h-3.5" /> Fechas especiales
            </p>
            <h1 className="font-display font-bold text-3xl mt-0.5">
              Cuentas atrás
            </h1>
          </div>
          <button
            type="button"
            onClick={openNewCountdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva fecha
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sortedCountdowns.map((cd) => {
            const days = diffDays(todayISO, cd.targetDate);
            const passed = days < 0;
            return (
              <div
                key={cd.id}
                onClick={() => openEditCountdown(cd)}
                className="group surface-card rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-[var(--border-strong)] transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <VectorIconBadge iconId={cd.emoji} size="lg" />
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold truncate">{cd.title}</h3>
                    <p className="text-xs text-[var(--ink-muted)] truncate">
                      {formatShortDateES(cd.targetDate)}
                      {cd.note ? ` · ${cd.note}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="font-display font-bold text-3xl leading-none font-mono-num block">
                      {passed ? 'Pasó' : days === 0 ? 'Hoy' : days}
                    </span>
                    {!passed && days > 0 && (
                      <span className="font-mono-num text-[10px] uppercase tracking-wider font-semibold text-[var(--ink-muted)]">
                        {days === 1 ? 'día' : 'días'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditCountdown(cd);
                    }}
                    className="opacity-70 sm:opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-opacity cursor-pointer"
                    aria-label="Editar cuenta atrás"
                  >
                    <Pencil className="w-3.5 h-3.5" />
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
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5" /> Tablón compartido · Toca una nota para editarla
            </p>
            <h2 className="font-display font-bold text-3xl mt-0.5">
              Notas rápidas
            </h2>
          </div>
          <button
            type="button"
            onClick={openNewNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva nota
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {sortedNotes.map((note) => {
            const author = state.settings.partners[note.author];
            return (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                onClick={() => openEditNote(note)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openEditNote(note);
                  }
                }}
                className={`group rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer hover:shadow-md ${NOTE_TONE_CLASSES[note.tone]}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="text-[15px] font-semibold leading-snug">{note.title}</h3>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditNote(note)}
                        title="Editar nota"
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                        title={note.pinned ? 'Quitar de Hoy' : 'Fijar en Hoy'}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          note.pinned
                            ? 'text-[var(--ink-primary)] bg-black/6 dark:bg-white/10'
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

                <div className="flex items-center justify-between pt-2.5 border-t border-black/5 dark:border-white/5 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: author.color }}
                    >
                      {author.initial}
                    </span>
                    {author.name}
                  </span>
                  <span className="font-medium">
                    {note.pinned ? 'Fijada en Hoy' : 'Tocar para editar'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* NOTE CREATE / EDIT MODAL */}
      {noteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setNoteModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg surface-card rounded-t-3xl sm:rounded-3xl p-5 pb-safe animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-2xl">
                {editingNoteId ? 'Editar nota' : 'Nueva nota'}
              </h2>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-3.5">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Título de la nota"
                autoFocus
                className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] text-sm font-semibold outline-none border border-transparent focus:border-[var(--border-strong)]"
              />
              <textarea
                rows={5}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Escribe lo que queráis tener siempre a mano..."
                className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] text-sm outline-none resize-none leading-relaxed border border-transparent focus:border-[var(--border-strong)]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  {TONE_SWATCHES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setNoteTone(s.id)}
                      title={s.label}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        noteTone === s.id
                          ? 'scale-115 ring-2 ring-[var(--ink-primary)] border-transparent'
                          : 'border-[var(--border-strong)]'
                      }`}
                      style={{ backgroundColor: s.dot }}
                      aria-label={`Color ${s.label}`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setNotePinned((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    notePinned
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  {notePinned ? 'Fijada en Hoy' : 'Fijar en Hoy'}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2">
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteNote(editingNoteId);
                      setNoteModalOpen(false);
                    }}
                    className="p-3 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                    aria-label="Eliminar nota"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] transition-transform active:scale-[0.98] cursor-pointer"
                >
                  {editingNoteId ? 'Guardar cambios' : 'Guardar nota'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COUNTDOWN CREATE / EDIT MODAL */}
      {cdModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setCdModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg surface-card rounded-t-3xl sm:rounded-3xl p-5 pb-safe animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-2xl">
                {editingCdId ? 'Editar fecha especial' : 'Nueva fecha especial'}
              </h2>
              <button
                type="button"
                onClick={() => setCdModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCountdown} className="space-y-3.5">
              <div className="flex flex-wrap gap-1.5">
                {COUNTDOWN_ICON_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = cdIcon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCdIcon(opt.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                        active
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={cdTitle}
                  onChange={(e) => setCdTitle(e.target.value)}
                  placeholder="Ej: Viaje a Roma, Aniversario..."
                  autoFocus
                  className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm font-medium outline-none"
                />
                <input
                  type="date"
                  required
                  value={cdDate}
                  onChange={(e) => setCdDate(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
                />
              </div>

              <input
                type="text"
                value={cdNote}
                onChange={(e) => setCdNote(e.target.value)}
                placeholder="Detalle opcional (ej: vuelos reservados)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
              />

              <div className="flex items-center gap-2 pt-2">
                {editingCdId && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCountdown(editingCdId);
                      setCdModalOpen(false);
                    }}
                    className="p-3 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                    aria-label="Eliminar cuenta atrás"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] transition-transform active:scale-[0.98] cursor-pointer"
                >
                  {editingCdId ? 'Guardar cambios' : 'Guardar fecha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
