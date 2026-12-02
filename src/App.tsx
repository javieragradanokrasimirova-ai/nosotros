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
import { BrandMark } from './components/AppArtwork';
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

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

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

  const partnerSwitcher = (
    <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
      {(['a', 'b'] as PartnerId[]).map((pid) => {
        const p = store.state.settings.partners[pid];
        const active = store.activePartner === pid;
        return (
          <button
            key={pid}
            type="button"
            onClick={() => store.setActivePartner(pid)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              active ? 'text-white shadow-xs' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
            style={active ? { backgroundColor: p.color } : undefined}
          >
            <span className="max-w-[72px] truncate">{p.name}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* TOP NAVIGATION SHELL — Centered floating pill nav on desktop, crisp header on mobile */}
      <header className="sticky top-0 z-30 glass-bar border-b border-[var(--border-hairline)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Custom BrandMark + Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <BrandMark
                colorA={store.state.settings.partners.a.color}
                colorB={store.state.settings.partners.b.color}
                size={32}
              />
              <span className="font-display font-bold text-lg tracking-tight truncate">
                {store.state.settings.appName}
              </span>
            </button>
            <span className="hidden sm:inline-flex">{syncBadge}</span>
          </div>

          {/* Center: Floating Segmented Navigation Pill (Desktop / Tablet md+) */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-0.5 p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Partner Switcher + Quick Add */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="sm:hidden">{syncBadge}</span>
            {partnerSwitcher}
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 pl-3 pr-3.5 py-1.5 rounded-full text-xs font-semibold text-white shadow-xs transition-transform active:scale-95 cursor-pointer"
              style={{ backgroundColor: currentPartner.color }}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Apuntar</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 md:pb-14 min-w-0">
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
            onUpdateCountdown={store.updateCountdown}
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

      {/* MOBILE FLOATING QUICK-ADD BUTTON */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Apuntar rápido"
        className="md:hidden fixed right-4 bottom-24 z-30 w-13 h-13 rounded-2xl text-white flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
        style={{
          backgroundColor: currentPartner.color,
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* MOBILE FLOATING GLASS DOCK */}
      <nav className="md:hidden fixed bottom-3 inset-x-3 z-30 pb-safe pointer-events-none">
        <div
          className="pointer-events-auto glass-bar border border-[var(--border-hairline)] rounded-3xl px-2 py-1.5 grid grid-cols-5"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${active ? 'stroke-[2.25]' : ''}`} />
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
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-medium shadow-lg">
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
