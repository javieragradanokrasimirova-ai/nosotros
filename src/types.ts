export type PartnerId = 'a' | 'b';
export type EventOwner = 'a' | 'b' | 'both';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type EventCategory = 'salud' | 'plan' | 'hogar' | 'trabajo' | 'viaje' | 'recordatorio';
export type NoteTone = 'paper' | 'sand' | 'terracotta' | 'sage' | 'sky';

export interface PartnerProfile {
  id: PartnerId;
  name: string;
  initial: string;
  color: string;
  softBg: string;
}

export interface SpaceSettings {
  appName: string;
  tagline: string;
  pinCode: string; // Optional 4-6 digit private PIN (empty = no lock)
  theme: 'light' | 'dark';
  notificationsEnabled: boolean;
  partners: {
    a: PartnerProfile;
    b: PartnerProfile;
  };
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD (start date)
  time?: string; // HH:mm
  endTime?: string; // HH:mm
  owner: EventOwner;
  category: EventCategory;
  recurrence: RecurrenceType;
  reminderMinutes: number | null; // null, 0, 15, 60, 1440
  location?: string;
  notes?: string;
  /** Dates (YYYY-MM-DD) on which this occurrence was marked completed */
  completedDates: string[];
  createdBy: PartnerId;
  createdAt: string;
  updatedAt: string;
}

export interface EventOccurrence {
  event: CalendarEvent;
  occurrenceDate: string; // YYYY-MM-DD
  isCompleted: boolean;
}

export interface ListItem {
  id: string;
  text: string;
  done: boolean;
  addedBy: PartnerId;
  createdAt: string;
}

export interface SharedList {
  id: string;
  title: string;
  emoji: string;
  items: ListItem[];
  updatedAt: string;
}

export interface QuickNote {
  id: string;
  title: string;
  content: string;
  tone: NoteTone;
  pinned: boolean;
  author: PartnerId;
  updatedAt: string;
}

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  emoji: string;
  accent: EventOwner;
  note?: string;
  createdBy: PartnerId;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  actor: PartnerId;
  action: string;
  target: string;
  kind: 'event' | 'list' | 'note' | 'countdown' | 'settings';
  createdAt: string;
}

export interface AppState {
  settings: SpaceSettings;
  events: CalendarEvent[];
  lists: SharedList[];
  notes: QuickNote[];
  countdowns: CountdownItem[];
  activity: ActivityEntry[];
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  spaceKey: string; // Unique private room slug for the couple
}

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'error';

export type NavTab = 'today' | 'calendar' | 'lists' | 'notes' | 'settings';
