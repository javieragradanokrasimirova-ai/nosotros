import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  Plus,
  Settings,
  StickyNote,
  Sun,
  Wifi,
  WifiOff,
  RotateCcw,
} from 'lucide-react';
import { CalendarEvent, NavTab, PartnerId } from './types';
import { useCoupleStore } from './lib/useCoupleStore';
import { PinGate } from './components/PinGate';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { EventModal } from './components/EventModal';
import { TodayView } from './views/TodayView';
import { CalendarView } from './views/CalendarView';
import { ListsView } from './views/ListsView';
import { NotesView } from './views/NotesView';
import { SettingsView } from './views/SettingsView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const UNLOCKED_SESSION_KEY = 'nosotros_unlocked_v1';

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: 'Hoy', icon: Sun },
  { id: 'calendar', label: 'Calendario', icon: CalendarDays },
  { id: 'lists', label: 'Listas', icon: CheckSquare },
  { id: 'notes', label: 'Notas', icon: StickyNote },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export default function App() {
  const store = useCoupleStore();
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [quickOpen, setQuickOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [newEventDate, setNewEventDate] = useState<string | undefined>(undefined);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [unlocked, setUnlocked] = useState<boolean>(() => {
    if (!store.state.settings.pinCode) return true;
    return localStorage.getItem(UNLOCKED_SESSION_KEY) === 'true';
  });

  // Listen for Android Chrome PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Global keyboard shortcut Ctrl+K / Cmd+K for 2-second Quick Capture
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  if (store.state.settings.pinCode && !unlocked) {
    return (
      <PinGate
        settings={store.state.settings}
        onUnlock={(partner) => {
          store.setActivePartner(partner);
          localStorage.setItem(UNLOCKED_SESSION_KEY, 'true');
          setUnlocked(true);
        }}
      />
    );
  }

  const currentPartner = store.state.settings.partners[store.activePartner];

  const openNewEvent = (date?: string) => {
    setEditingEvent(null);
    setNewEventDate(date);
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setNewEventDate(ev.date);
    setEventModalOpen(true);
  };

  const handleSaveEvent = (
    data: Omit<CalendarEvent, 'id' | 'completedDates' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      store.updateEvent(existingId, data);
    } else {
      store.addEvent(data);
    }
  };

  const syncBadge = (
    <button
      type="button"
      onClick={() => setActiveTab('settings')}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
      title="Estado de sincronización"
    >
      {store.syncStatus === 'synced' ? (
        <>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>En directo</span>
        </>
      ) : store.syncStatus === 'connecting' ? (
        <>
          <Wifi className="w-3 h-3 animate-pulse" />
          <span>Conectando</span>
        </>
      ) : store.syncStatus === 'error' ? (
        <>
          <WifiOff className="w-3 h-3 text-red-500" />
          <span>Sin red</span>
        </>
      ) : (
        <>
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span>Local</span>
        </>
      )}
    </button>
  );

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-6 justify-between">
        <div className="space-y-6">
          {/* Brand */}
          <div className="px-2 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: store.state.settings.partners.a.color }}
                >
                  {store.state.settings.partners.a.initial}
                </span>
                <span
                  className="w-6 h-6 -ml-2 rounded-full flex items-center justify-center text-white text-[10px] font-bold ring-2 ring-[var(--bg-surface)]"
                  style={{ backgroundColor: store.state.settings.partners.b.color }}
                >
                  {store.state.settings.partners.b.initial}
                </span>
              </div>
              <span className="font-serif-display text-xl tracking-tight">
                {store.state.settings.appName}
              </span>
            </div>
          </div>

          {/* Quick Add Primary CTA */}
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="w-full py-2.5 px-3.5 rounded-2xl text-sm font-semibold text-white flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
            style={{ backgroundColor: currentPartner.color }}
          >
            <Plus className="w-4 h-4" />
            Apuntar rápido
          </button>

          {/* Navigation */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer: Active Partner Switcher & Sync Status */}
        <div className="space-y-3 pt-4 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Soy
            </span>
            {syncBadge}
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--bg-subtle)]">
            {(['a', 'b'] as PartnerId[]).map((pid) => {
              const p = store.state.settings.partners[pid];
              const active = store.activePartner === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => store.setActivePartner(pid)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 md:pl-64 flex flex-col min-h-dvh">
        {/* MOBILE TOP BAR */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-canvas)]/88 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-serif-display text-xl tracking-tight">
              {store.state.settings.appName}
            </span>
            {syncBadge}
          </div>

          {/* 1-tap Partner Switcher on Mobile */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            {(['a', 'b'] as PartnerId[]).map((pid) => {
              const p = store.state.settings.partners[pid];
              const active = store.activePartner === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => store.setActivePartner(pid)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'text-white shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                  style={active ? { backgroundColor: p.color } : undefined}
                >
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 pb-28 md:pb-12">
          {activeTab === 'today' && (
            <TodayView
              state={store.state}
              activePartner={store.activePartner}
              onToggleOccurrence={store.toggleEventOccurrence}
              onEditEvent={openEditEvent}
              onOpenQuickCapture={() => setQuickOpen(true)}
              onOpenNewEvent={openNewEvent}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              state={store.state}
              onToggleOccurrence={store.toggleEventOccurrence}
              onEditEvent={openEditEvent}
              onOpenNewEvent={openNewEvent}
            />
          )}

          {activeTab === 'lists' && (
            <ListsView
              state={store.state}
              onAddList={store.addList}
              onDeleteList={store.deleteList}
              onAddItem={store.addListItem}
              onToggleItem={store.toggleListItem}
              onDeleteItem={store.deleteListItem}
              onClearCompleted={store.clearCompletedListItems}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              state={store.state}
              onAddNote={store.addNote}
              onUpdateNote={store.updateNote}
              onDeleteNote={store.deleteNote}
              onAddCountdown={store.addCountdown}
              onDeleteCountdown={store.deleteCountdown}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              state={store.state}
              supabaseConfig={store.supabaseConfig}
              syncStatus={store.syncStatus}
              syncError={store.syncError}
              onUpdateSettings={store.updateSettings}
              onUpdateSupabaseConfig={store.updateSupabaseConfig}
              onImportState={store.importStateJSON}
              onResetDemo={store.resetDemoData}
              canInstallPWA={Boolean(deferredPrompt)}
              onInstallPWA={handleInstallPWA}
            />
          )}
        </main>
      </div>

      {/* MOBILE FLOATING QUICK-ADD BUTTON */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Apuntar rápido"
        className="md:hidden fixed right-4 bottom-20 z-30 w-14 h-14 rounded-full text-white flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
        style={{
          backgroundColor: currentPartner.color,
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/92 backdrop-blur-lg border-t border-[var(--border-hairline)] pb-safe">
        <div className="grid grid-cols-5 px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform ${active ? 'scale-105 stroke-[2.25]' : ''}`}
                />
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODALS */}
      <QuickCaptureModal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        activePartner={store.activePartner}
        settings={store.state.settings}
        lists={store.state.lists}
        onCreateEvent={store.addEvent}
        onAddToList={store.addListItem}
      />

      <EventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        editingEvent={editingEvent}
        defaultDate={newEventDate}
        activePartner={store.activePartner}
        settings={store.state.settings}
        onSave={handleSaveEvent}
        onDelete={store.deleteEvent}
      />

      {/* TOAST WITH OPTIONAL UNDO */}
      {store.toast && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-up">
          <div
            className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-medium shadow-lg"
          >
            <span>{store.toast.message}</span>
            {store.toast.undo && (
              <button
                type="button"
                onClick={() => {
                  store.toast?.undo?.();
                  store.dismissToast();
                }}
                className="inline-flex items-center gap-1 font-bold underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Deshacer
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
