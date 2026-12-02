import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityEntry,
  AppState,
  CalendarEvent,
  CountdownItem,
  PartnerId,
  QuickNote,
  SharedList,
  SpaceSettings,
  SupabaseConfig,
  SyncStatus,
} from '../types';
import { createInitialState } from './defaultState';
import {
  createSupabaseClient,
  hasSupabaseCredentials,
  loadSupabaseConfig,
  saveSupabaseConfig,
} from './supabase';
import { checkDueReminders, vibrateLight } from './notifications';

const STATE_STORAGE_KEY = 'nosotros_state_v1';
const ACTIVE_PARTNER_KEY = 'nosotros_active_partner_v1';
const BROADCAST_CHANNEL_NAME = 'nosotros_realtime_channel_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.settings && Array.isArray(parsed.events)) {
        return parsed;
      }
    }
  } catch {
    // fallback to initial
  }
  return createInitialState();
}

export function useCoupleStore() {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [activePartner, setActivePartnerState] = useState<PartnerId>(() => {
    const saved = localStorage.getItem(ACTIVE_PARTNER_KEY);
    return saved === 'b' ? 'b' : 'a';
  });
  const [supabaseConfig, setSupabaseConfigState] = useState<SupabaseConfig>(() => loadSupabaseConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    hasSupabaseCredentials(loadSupabaseConfig()) ? 'connecting' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);

  const clientIdRef = useRef(uid('client'));
  const channelRef = useRef<BroadcastChannel | null>(null);
  const supabaseRef = useRef(createSupabaseClient(supabaseConfig));
  const toastTimerRef = useRef<number | null>(null);
  const isRemoteApplyingRef = useRef(false);

  const showToast = useCallback((message: string, undo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undo ? 5000 : 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const setActivePartner = useCallback((partner: PartnerId) => {
    setActivePartnerState(partner);
    localStorage.setItem(ACTIVE_PARTNER_KEY, partner);
    vibrateLight();
  }, []);

  // Push state to Supabase
  const pushToSupabase = useCallback(
    async (nextState: AppState, config: SupabaseConfig) => {
      const client = supabaseRef.current;
      if (!client || !hasSupabaseCredentials(config)) return;
      try {
        const { error } = await client.from('couple_spaces').upsert(
          {
            space_key: config.spaceKey.trim(),
            data: nextState,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'space_key' }
        );
        if (error) {
          setSyncStatus('error');
          setSyncError(error.message);
        } else {
          setSyncStatus('synced');
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Error de red');
      }
    },
    []
  );

  // Unified state mutator with optimistic local save + BroadcastChannel + Supabase push
  const mutateState = useCallback(
    (
      updater: (prev: AppState) => AppState,
      activityInfo?: Omit<ActivityEntry, 'id' | 'actor' | 'createdAt'>
    ) => {
      setState((prev) => {
        let next = updater(prev);
        if (activityInfo) {
          const entry: ActivityEntry = {
            id: uid('act'),
            actor: activePartner,
            createdAt: new Date().toISOString(),
            ...activityInfo,
          };
          next = {
            ...next,
            activity: [entry, ...next.activity].slice(0, 40),
          };
        }

        try {
          localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }

        if (!isRemoteApplyingRef.current) {
          channelRef.current?.postMessage({
            sender: clientIdRef.current,
            state: next,
          });
          if (hasSupabaseCredentials(supabaseConfig)) {
            void pushToSupabase(next, supabaseConfig);
          }
        }

        return next;
      });
    },
    [activePartner, pushToSupabase, supabaseConfig]
  );

  // Cross-tab realtime sync via BroadcastChannel & storage event
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        const payload = ev.data as { sender?: string; state?: AppState } | undefined;
        if (payload?.state && payload.sender !== clientIdRef.current) {
          isRemoteApplyingRef.current = true;
          setState(payload.state);
          setLastSyncedAt(new Date().toISOString());
          window.setTimeout(() => {
            isRemoteApplyingRef.current = false;
          }, 50);
        }
      };
      return () => {
        ch.close();
        channelRef.current = null;
      };
    }
    return undefined;
  }, []);

  // Supabase Realtime connection & initial hydration
  useEffect(() => {
    supabaseRef.current = createSupabaseClient(supabaseConfig);
    const client = supabaseRef.current;

    if (!client || !hasSupabaseCredentials(supabaseConfig)) {
      setSyncStatus('local');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    setSyncStatus('connecting');
    setSyncError(null);

    const spaceKey = supabaseConfig.spaceKey.trim();

    (async () => {
      try {
        const { data, error } = await client
          .from('couple_spaces')
          .select('data, updated_at')
          .eq('space_key', spaceKey)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          setSyncStatus('error');
          setSyncError(error.message);
          return;
        }

        if (data?.data) {
          const remoteState = data.data as AppState;
          isRemoteApplyingRef.current = true;
          setState(remoteState);
          localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(remoteState));
          setLastSyncedAt(data.updated_at || new Date().toISOString());
          setSyncStatus('synced');
          window.setTimeout(() => {
            isRemoteApplyingRef.current = false;
          }, 50);
        } else {
          // Seed cloud with current local state
          const currentLocal = loadLocalState();
          await pushToSupabase(currentLocal, supabaseConfig);
        }
      } catch (err) {
        if (!cancelled) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'No se pudo conectar');
        }
      }
    })();

    const realtimeChannel = client
      .channel(`space:${spaceKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'couple_spaces',
          filter: `space_key=eq.${spaceKey}`,
        },
        (payload) => {
          const row = payload.new as { data?: AppState; updated_at?: string } | null;
          if (row?.data) {
            isRemoteApplyingRef.current = true;
            setState(row.data);
            localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(row.data));
            setLastSyncedAt(row.updated_at || new Date().toISOString());
            setSyncStatus('synced');
            window.setTimeout(() => {
              isRemoteApplyingRef.current = false;
            }, 50);
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(realtimeChannel);
    };
  }, [supabaseConfig, pushToSupabase]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark');
  }, [state.settings.theme]);

  // Poll due reminders every 30 seconds
  useEffect(() => {
    if (!state.settings.notificationsEnabled) return;
    checkDueReminders(state.events, state.settings.appName);
    const id = window.setInterval(() => {
      checkDueReminders(state.events, state.settings.appName);
    }, 30000);
    return () => window.clearInterval(id);
  }, [state.events, state.settings.notificationsEnabled, state.settings.appName]);

  // --- Domain actions ---

  const addEvent = useCallback(
    (input: Omit<CalendarEvent, 'id' | 'completedDates' | 'createdBy' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newEvent: CalendarEvent = {
        ...input,
        id: uid('ev'),
        completedDates: [],
        createdBy: activePartner,
        createdAt: now,
        updatedAt: now,
      };
      mutateState(
        (prev) => ({ ...prev, events: [...prev.events, newEvent] }),
        { action: 'añadió el evento', target: newEvent.title, kind: 'event' }
      );
      vibrateLight();
      showToast(`Apuntado: ${newEvent.title}`);
      return newEvent;
    },
    [activePartner, mutateState, showToast]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      mutateState(
        (prev) => ({
          ...prev,
          events: prev.events.map((ev) =>
            ev.id === id ? { ...ev, ...patch, updatedAt: new Date().toISOString() } : ev
          ),
        }),
        patch.title ? { action: 'actualizó', target: patch.title, kind: 'event' } : undefined
      );
      showToast('Evento actualizado');
    },
    [mutateState, showToast]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      const existing = state.events.find((e) => e.id === id);
      if (!existing) return;
      mutateState(
        (prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }),
        { action: 'eliminó', target: existing.title, kind: 'event' }
      );
      showToast(`Eliminado: ${existing.title}`, () => {
        mutateState((prev) => ({ ...prev, events: [...prev.events, existing] }));
      });
    },
    [mutateState, showToast, state.events]
  );

  const toggleEventOccurrence = useCallback(
    (eventId: string, occurrenceDate: string) => {
      const targetEv = state.events.find((e) => e.id === eventId);
      const wasDone = targetEv?.completedDates.includes(occurrenceDate) ?? false;
      vibrateLight();
      mutateState(
        (prev) => ({
          ...prev,
          events: prev.events.map((ev) => {
            if (ev.id !== eventId) return ev;
            const exists = ev.completedDates.includes(occurrenceDate);
            const completedDates = exists
              ? ev.completedDates.filter((d) => d !== occurrenceDate)
              : [...ev.completedDates, occurrenceDate];
            return { ...ev, completedDates, updatedAt: new Date().toISOString() };
          }),
        }),
        targetEv
          ? {
              action: wasDone ? 'reabrió' : 'completó',
              target: targetEv.title,
              kind: 'event',
            }
          : undefined
      );
    },
    [mutateState, state.events]
  );

  // Lists
  const addList = useCallback(
    (title: string, emoji: string) => {
      const list: SharedList = {
        id: uid('list'),
        title: title.trim(),
        emoji: emoji || 'checklist',
        items: [],
        updatedAt: new Date().toISOString(),
      };
      mutateState(
        (prev) => ({ ...prev, lists: [...prev.lists, list] }),
        { action: 'creó la lista', target: list.title, kind: 'list' }
      );
      showToast(`Lista creada: ${list.title}`);
      return list;
    },
    [mutateState, showToast]
  );

  const deleteList = useCallback(
    (listId: string) => {
      const existing = state.lists.find((l) => l.id === listId);
      if (!existing) return;
      mutateState(
        (prev) => ({ ...prev, lists: prev.lists.filter((l) => l.id !== listId) }),
        { action: 'eliminó la lista', target: existing.title, kind: 'list' }
      );
      showToast(`Lista eliminada`, () => {
        mutateState((prev) => ({ ...prev, lists: [...prev.lists, existing] }));
      });
    },
    [mutateState, showToast, state.lists]
  );

  const addListItem = useCallback(
    (listId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const listName = state.lists.find((l) => l.id === listId)?.title || 'la lista';
      vibrateLight();
      mutateState(
        (prev) => ({
          ...prev,
          lists: prev.lists.map((l) =>
            l.id === listId
              ? {
                  ...l,
                  updatedAt: new Date().toISOString(),
                  items: [
                    {
                      id: uid('li'),
                      text: clean,
                      done: false,
                      addedBy: activePartner,
                      createdAt: new Date().toISOString(),
                    },
                    ...l.items,
                  ],
                }
              : l
          ),
        }),
        { action: `añadió a ${listName}`, target: clean, kind: 'list' }
      );
    },
    [activePartner, mutateState, state.lists]
  );

  const toggleListItem = useCallback(
    (listId: string, itemId: string) => {
      vibrateLight();
      const targetList = state.lists.find((l) => l.id === listId);
      const targetItem = targetList?.items.find((i) => i.id === itemId);
      mutateState(
        (prev) => ({
          ...prev,
          lists: prev.lists.map((l) =>
            l.id === listId
              ? {
                  ...l,
                  updatedAt: new Date().toISOString(),
                  items: l.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
                }
              : l
          ),
        }),
        targetItem && !targetItem.done
          ? { action: 'tachó', target: targetItem.text, kind: 'list' }
          : undefined
      );
    },
    [mutateState, state.lists]
  );

  const deleteListItem = useCallback(
    (listId: string, itemId: string) => {
      mutateState((prev) => ({
        ...prev,
        lists: prev.lists.map((l) =>
          l.id === listId
            ? { ...l, items: l.items.filter((it) => it.id !== itemId), updatedAt: new Date().toISOString() }
            : l
        ),
      }));
    },
    [mutateState]
  );

  const clearCompletedListItems = useCallback(
    (listId: string) => {
      mutateState((prev) => ({
        ...prev,
        lists: prev.lists.map((l) =>
          l.id === listId
            ? { ...l, items: l.items.filter((it) => !it.done), updatedAt: new Date().toISOString() }
            : l
        ),
      }));
      showToast('Completados limpiados');
    },
    [mutateState, showToast]
  );

  // Notes
  const addNote = useCallback(
    (input: Omit<QuickNote, 'id' | 'author' | 'updatedAt'>) => {
      const note: QuickNote = {
        ...input,
        id: uid('note'),
        author: activePartner,
        updatedAt: new Date().toISOString(),
      };
      mutateState(
        (prev) => ({ ...prev, notes: [note, ...prev.notes] }),
        { action: 'dejó una nota', target: note.title || 'Sin título', kind: 'note' }
      );
      showToast('Nota guardada');
      return note;
    },
    [activePartner, mutateState, showToast]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<QuickNote>) => {
      mutateState(
        (prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
          ),
        }),
        patch.title !== undefined
          ? { action: 'editó la nota', target: patch.title || 'Nota', kind: 'note' }
          : undefined
      );
      if (patch.title !== undefined || patch.content !== undefined) {
        showToast('Nota actualizada');
      }
    },
    [mutateState, showToast]
  );

  const deleteNote = useCallback(
    (id: string) => {
      const existing = state.notes.find((n) => n.id === id);
      if (!existing) return;
      mutateState(
        (prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }),
        { action: 'borró la nota', target: existing.title || 'Nota', kind: 'note' }
      );
      showToast('Nota eliminada', () => {
        mutateState((prev) => ({ ...prev, notes: [existing, ...prev.notes] }));
      });
    },
    [mutateState, showToast, state.notes]
  );

  // Countdowns
  const addCountdown = useCallback(
    (input: Omit<CountdownItem, 'id' | 'createdBy' | 'createdAt'>) => {
      const item: CountdownItem = {
        ...input,
        id: uid('cd'),
        createdBy: activePartner,
        createdAt: new Date().toISOString(),
      };
      mutateState(
        (prev) => ({ ...prev, countdowns: [...prev.countdowns, item] }),
        { action: 'añadió cuenta atrás', target: item.title, kind: 'countdown' }
      );
      showToast(`Cuenta atrás creada: ${item.title}`);
    },
    [activePartner, mutateState, showToast]
  );

  const updateCountdown = useCallback(
    (id: string, patch: Partial<CountdownItem>) => {
      mutateState(
        (prev) => ({
          ...prev,
          countdowns: prev.countdowns.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }),
        patch.title ? { action: 'actualizó cuenta atrás', target: patch.title, kind: 'countdown' } : undefined
      );
      showToast('Cuenta atrás actualizada');
    },
    [mutateState, showToast]
  );

  const deleteCountdown = useCallback(
    (id: string) => {
      const existing = state.countdowns.find((c) => c.id === id);
      if (!existing) return;
      mutateState(
        (prev) => ({ ...prev, countdowns: prev.countdowns.filter((c) => c.id !== id) }),
        { action: 'eliminó cuenta atrás', target: existing.title, kind: 'countdown' }
      );
      showToast('Cuenta atrás eliminada', () => {
        mutateState((prev) => ({ ...prev, countdowns: [...prev.countdowns, existing] }));
      });
    },
    [mutateState, showToast, state.countdowns]
  );

  // Settings & Supabase Config
  const updateSettings = useCallback(
    (patch: Partial<SpaceSettings>) => {
      mutateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [mutateState]
  );

  const updateSupabaseConfig = useCallback(
    (config: SupabaseConfig) => {
      saveSupabaseConfig(config);
      setSupabaseConfigState(config);
      showToast(
        hasSupabaseCredentials(config)
          ? 'Conectando con Supabase en tiempo real...'
          : 'Modo local activado'
      );
    },
    [showToast]
  );

  const importStateJSON = useCallback(
    (imported: AppState) => {
      mutateState(() => imported);
      showToast('Copia de seguridad restaurada');
    },
    [mutateState, showToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    mutateState(() => fresh);
    showToast('Datos de ejemplo restaurados');
  }, [mutateState, showToast]);

  return {
    state,
    activePartner,
    setActivePartner,
    supabaseConfig,
    updateSupabaseConfig,
    syncStatus,
    syncError,
    lastSyncedAt,
    toast,
    showToast,
    dismissToast,
    addEvent,
    updateEvent,
    deleteEvent,
    toggleEventOccurrence,
    addList,
    deleteList,
    addListItem,
    toggleListItem,
    deleteListItem,
    clearCompletedListItems,
    addNote,
    updateNote,
    deleteNote,
    addCountdown,
    updateCountdown,
    deleteCountdown,
    updateSettings,
    importStateJSON,
    resetDemoData,
  };
}
