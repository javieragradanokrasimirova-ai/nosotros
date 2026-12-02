import React, { useState } from 'react';
import { Check, Plus, Trash2, Sparkles } from 'lucide-react';
import { AppState } from '../types';

interface ListsViewProps {
  state: AppState;
  onAddList: (title: string, emoji: string) => void;
  onDeleteList: (listId: string) => void;
  onAddItem: (listId: string, text: string) => void;
  onToggleItem: (listId: string, itemId: string) => void;
  onDeleteItem: (listId: string, itemId: string) => void;
  onClearCompleted: (listId: string) => void;
}

const EMOJI_CHOICES = ['🛒', '🎬', '🏡', '✈️', '🎁', '🍽️', '📚', '💡'];

export const ListsView: React.FC<ListsViewProps> = ({
  state,
  onAddList,
  onDeleteList,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onClearCompleted,
}) => {
  const [selectedListId, setSelectedListId] = useState<string>(state.lists[0]?.id || '');
  const [newItemText, setNewItemText] = useState('');
  const [creatingList, setCreatingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [newListEmoji, setNewListEmoji] = useState('📝');

  const activeList =
    state.lists.find((l) => l.id === selectedListId) || state.lists[0] || null;

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList || !newItemText.trim()) return;
    onAddItem(activeList.id, newItemText);
    setNewItemText('');
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    onAddList(newListTitle.trim(), newListEmoji);
    setNewListTitle('');
    setCreatingList(false);
  };

  const pendingItems = activeList ? activeList.items.filter((i) => !i.done) : [];
  const completedItems = activeList ? activeList.items.filter((i) => i.done) : [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Sincronizado al instante
          </p>
          <h1 className="font-serif-display text-3xl tracking-tight mt-0.5">
            Listas compartidas
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCreatingList((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nueva lista
        </button>
      </div>

      {/* Create new list inline card */}
      {creatingList && (
        <form
          onSubmit={handleCreateList}
          className="surface-card rounded-2xl p-4 space-y-3 animate-fade-up"
        >
          <div className="flex items-center gap-2 flex-wrap">
            {EMOJI_CHOICES.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setNewListEmoji(em)}
                className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-all ${
                  newListEmoji === em
                    ? 'bg-[var(--ink-primary)] scale-105'
                    : 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="Nombre de la lista (ej. Restaurantes, Maleta...)"
              autoFocus
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
            >
              Crear
            </button>
          </div>
        </form>
      )}

      {/* Horizontal scrollable list selector pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {state.lists.map((list) => {
          const isSelected = activeList?.id === list.id;
          const pendingCount = list.items.filter((i) => !i.done).length;
          return (
            <button
              key={list.id}
              type="button"
              onClick={() => setSelectedListId(list.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] border-transparent shadow-sm'
                  : 'surface-card text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span>{list.emoji}</span>
              <span>{list.title}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                  isSelected
                    ? 'bg-white/20 text-white dark:bg-black/20 dark:text-black'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {pendingCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active List Card */}
      {activeList ? (
        <div className="surface-card rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{activeList.emoji}</span>
              <div>
                <h2 className="font-serif-display text-2xl leading-tight">{activeList.title}</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  {pendingItems.length} pendiente{pendingItems.length === 1 ? '' : 's'}
                  {completedItems.length > 0 ? ` · ${completedItems.length} completados` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {completedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => onClearCompleted(activeList.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
                >
                  Limpiar tachados
                </button>
              )}
              {state.lists.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteList(activeList.id)}
                  aria-label="Eliminar lista"
                  className="p-2 rounded-xl text-[var(--ink-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Instant add input */}
          <form onSubmit={handleAddItem} className="flex gap-2">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder={`Añadir a ${activeList.title.toLowerCase()}...`}
              className="flex-1 px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] text-sm font-medium outline-none border border-transparent focus:border-[var(--border-strong)]"
            />
            <button
              type="submit"
              disabled={!newItemText.trim()}
              className="px-4 py-3 rounded-2xl text-sm font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] disabled:opacity-35 transition-transform active:scale-95 cursor-pointer"
            >
              Añadir
            </button>
          </form>

          {/* Items */}
          <div className="space-y-1.5 pt-1">
            {pendingItems.length === 0 && completedItems.length === 0 && (
              <div className="py-8 text-center space-y-1 text-[var(--ink-muted)]">
                <Sparkles className="w-6 h-6 mx-auto opacity-60" />
                <p className="text-sm">Lista vacía. Añade lo primero arriba.</p>
              </div>
            )}

            {pendingItems.map((item) => {
              const adder = state.settings.partners[item.addedBy];
              return (
                <div
                  key={item.id}
                  className="group flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleItem(activeList.id, item.id)}
                    className="w-6 h-6 rounded-full border-2 border-[var(--border-strong)] hover:border-[var(--ink-primary)] flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer"
                  />
                  <span
                    onClick={() => onToggleItem(activeList.id, item.id)}
                    className="flex-1 text-[15px] font-medium cursor-pointer"
                  >
                    {item.text}
                  </span>
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: adder.color }}
                    title={`Añadido por ${adder.name}`}
                  >
                    {adder.initial}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(activeList.id, item.id)}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-500 transition-opacity cursor-pointer"
                    aria-label="Eliminar elemento"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {completedItems.length > 0 && (
              <div className="pt-3 mt-3 border-t border-[var(--border-hairline)] space-y-1">
                {completedItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-center gap-3 px-3 py-2 rounded-2xl opacity-60 hover:opacity-85 transition-opacity"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleItem(activeList.id, item.id)}
                      className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    </button>
                    <span
                      onClick={() => onToggleItem(activeList.id, item.id)}
                      className="flex-1 text-sm line-through text-[var(--ink-secondary)] cursor-pointer"
                    >
                      {item.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(activeList.id, item.id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
