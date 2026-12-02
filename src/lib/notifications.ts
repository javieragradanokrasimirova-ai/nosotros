import { CalendarEvent } from '../types';
import { eventOccursOnDate, getTodayISO } from './dateUtils';

const NOTIFIED_KEY = 'nosotros_notified_occurrences_v1';

export function vibrateLight(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(12);
    } catch {
      // ignore on unsupported devices
    }
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return 'denied';
  if (Notification.permission === 'granted') return 'granted';
  return await Notification.requestPermission();
}

export function sendLocalNotification(title: string, body: string, tag?: string): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready
      .then((reg) => {
        reg.showNotification(title, {
          body,
          icon: './icon.svg',
          badge: './icon.svg',
          tag: tag || 'nosotros-reminder',
        });
      })
      .catch(() => {
        new Notification(title, { body, icon: './icon.svg', tag });
      });
  } else {
    new Notification(title, { body, icon: './icon.svg', tag });
  }
}

function getNotifiedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function markNotified(key: string): void {
  const set = getNotifiedSet();
  set.add(key);
  // Keep only last 100 keys
  const arr = Array.from(set).slice(-100);
  localStorage.setItem(NOTIFIED_KEY, JSON.stringify(arr));
}

/**
 * Checks today's events and fires a notification if any event's reminder window has arrived.
 */
export function checkDueReminders(events: CalendarEvent[], appName: string): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  const now = new Date();
  const todayISO = getTodayISO();
  const notified = getNotifiedSet();

  for (const ev of events) {
    if (ev.reminderMinutes === null) continue;
    if (!eventOccursOnDate(ev, todayISO)) continue;
    if (ev.completedDates.includes(todayISO)) continue;
    if (!ev.time) continue;

    const [hh, mm] = ev.time.split(':').map(Number);
    const eventTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
    const triggerTime = new Date(eventTime.getTime() - ev.reminderMinutes * 60000);
    const diffMs = now.getTime() - triggerTime.getTime();

    // Fire if within [0, 5 minutes] after trigger time
    if (diffMs >= 0 && diffMs <= 5 * 60 * 1000) {
      const key = `${ev.id}_${todayISO}_${ev.reminderMinutes}`;
      if (!notified.has(key)) {
        markNotified(key);
        const subtitle = ev.reminderMinutes === 0
          ? `Es ahora (${ev.time})`
          : `Hoy a las ${ev.time}${ev.location ? ` · ${ev.location}` : ''}`;
        sendLocalNotification(`${appName}: ${ev.title}`, subtitle, key);
      }
    }
  }
}
