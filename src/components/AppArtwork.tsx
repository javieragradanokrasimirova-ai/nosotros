import React from 'react';
import {
  ShoppingBag,
  Clapperboard,
  Home,
  Plane,
  Heart,
  Gift,
  Utensils,
  BookOpen,
  Sparkles,
  Music,
  Sun,
  Cake,
  ListChecks,
  Compass,
  Lightbulb,
  CalendarHeart,
} from 'lucide-react';

export interface IconOption {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tintBg: string;
  tintInk: string;
}

export const LIST_ICON_OPTIONS: IconOption[] = [
  {
    id: 'shopping',
    label: 'Compra',
    icon: ShoppingBag,
    tintBg: 'bg-orange-500/12 dark:bg-orange-400/15',
    tintInk: 'text-orange-600 dark:text-orange-300',
  },
  {
    id: 'film',
    label: 'Cine y series',
    icon: Clapperboard,
    tintBg: 'bg-indigo-500/12 dark:bg-indigo-400/15',
    tintInk: 'text-indigo-600 dark:text-indigo-300',
  },
  {
    id: 'home',
    label: 'Casa',
    icon: Home,
    tintBg: 'bg-teal-500/12 dark:bg-teal-400/15',
    tintInk: 'text-teal-600 dark:text-teal-300',
  },
  {
    id: 'plane',
    label: 'Viaje',
    icon: Plane,
    tintBg: 'bg-sky-500/12 dark:bg-sky-400/15',
    tintInk: 'text-sky-600 dark:text-sky-300',
  },
  {
    id: 'utensils',
    label: 'Comidas',
    icon: Utensils,
    tintBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    tintInk: 'text-amber-600 dark:text-amber-300',
  },
  {
    id: 'gift',
    label: 'Regalos',
    icon: Gift,
    tintBg: 'bg-rose-500/12 dark:bg-rose-400/15',
    tintInk: 'text-rose-600 dark:text-rose-300',
  },
  {
    id: 'book',
    label: 'Lectura',
    icon: BookOpen,
    tintBg: 'bg-violet-500/12 dark:bg-violet-400/15',
    tintInk: 'text-violet-600 dark:text-violet-300',
  },
  {
    id: 'idea',
    label: 'Ideas',
    icon: Lightbulb,
    tintBg: 'bg-yellow-500/15 dark:bg-yellow-400/15',
    tintInk: 'text-yellow-700 dark:text-yellow-300',
  },
  {
    id: 'checklist',
    label: 'Tareas',
    icon: ListChecks,
    tintBg: 'bg-slate-500/12 dark:bg-slate-400/15',
    tintInk: 'text-slate-600 dark:text-slate-300',
  },
];

export const COUNTDOWN_ICON_OPTIONS: IconOption[] = [
  {
    id: 'plane',
    label: 'Viaje',
    icon: Plane,
    tintBg: 'bg-sky-500/12 dark:bg-sky-400/15',
    tintInk: 'text-sky-600 dark:text-sky-300',
  },
  {
    id: 'heart',
    label: 'Aniversario',
    icon: Heart,
    tintBg: 'bg-rose-500/12 dark:bg-rose-400/15',
    tintInk: 'text-rose-600 dark:text-rose-300',
  },
  {
    id: 'sparkles',
    label: 'Celebración',
    icon: Sparkles,
    tintBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    tintInk: 'text-amber-600 dark:text-amber-300',
  },
  {
    id: 'sun',
    label: 'Vacaciones',
    icon: Sun,
    tintBg: 'bg-orange-500/12 dark:bg-orange-400/15',
    tintInk: 'text-orange-600 dark:text-orange-300',
  },
  {
    id: 'music',
    label: 'Concierto',
    icon: Music,
    tintBg: 'bg-violet-500/12 dark:bg-violet-400/15',
    tintInk: 'text-violet-600 dark:text-violet-300',
  },
  {
    id: 'utensils',
    label: 'Cena',
    icon: Utensils,
    tintBg: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    tintInk: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    id: 'cake',
    label: 'Cumpleaños',
    icon: Cake,
    tintBg: 'bg-pink-500/12 dark:bg-pink-400/15',
    tintInk: 'text-pink-600 dark:text-pink-300',
  },
  {
    id: 'compass',
    label: 'Escapada',
    icon: Compass,
    tintBg: 'bg-teal-500/12 dark:bg-teal-400/15',
    tintInk: 'text-teal-600 dark:text-teal-300',
  },
];

// Graceful mapping for legacy emoji keys already stored in Supabase or localStorage
const LEGACY_EMOJI_TO_ID: Record<string, string> = {
  '🛒': 'shopping',
  '🎬': 'film',
  '🏡': 'home',
  '✈️': 'plane',
  '🎁': 'gift',
  '🍽️': 'utensils',
  '📚': 'book',
  '💡': 'idea',
  '📝': 'checklist',
  '❤️': 'heart',
  '🎉': 'sparkles',
  '🏖️': 'sun',
  '🎶': 'music',
  '🎂': 'cake',
  '✨': 'sparkles',
};

const ALL_ICONS: IconOption[] = [
  ...LIST_ICON_OPTIONS,
  ...COUNTDOWN_ICON_OPTIONS.filter((c) => !LIST_ICON_OPTIONS.some((l) => l.id === c.id)),
];

export function resolveIconOption(rawId?: string): IconOption {
  const normalized = (rawId && LEGACY_EMOJI_TO_ID[rawId]) || rawId || 'checklist';
  return (
    ALL_ICONS.find((opt) => opt.id === normalized) || {
      id: 'default',
      label: 'General',
      icon: CalendarHeart,
      tintBg: 'bg-[var(--bg-subtle)]',
      tintInk: 'text-[var(--ink-secondary)]',
    }
  );
}

export const VectorIconBadge: React.FC<{
  iconId?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ iconId, size = 'md' }) => {
  const meta = resolveIconOption(iconId);
  const Icon = meta.icon;
  const dims =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
      ? 'w-11 h-11 rounded-2xl'
      : 'w-9 h-9 rounded-xl';
  const iconDims = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span
      className={`${dims} ${meta.tintBg} ${meta.tintInk} inline-flex items-center justify-center shrink-0`}
    >
      <Icon className={iconDims} />
    </span>
  );
};

/** Custom interlocking-rings brand emblem for Nosotros */
export const BrandMark: React.FC<{
  colorA: string;
  colorB: string;
  size?: number;
}> = ({ colorA, colorB, size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="12" fill="var(--ink-primary)" />
    <circle cx="16.2" cy="20" r="7.5" stroke={colorA} strokeWidth="2.8" />
    <circle cx="23.8" cy="20" r="7.5" stroke={colorB} strokeWidth="2.8" />
    <circle cx="20" cy="20" r="1.8" fill="var(--bg-surface)" />
  </svg>
);

/** Minimal custom line-art drawing for empty day state */
export const ClearDayIllustration: React.FC<{ className?: string }> = ({ className = 'w-20 h-16' }) => (
  <svg
    viewBox="0 0 120 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="60" cy="52" r="22" fill="var(--bg-subtle)" />
    <path
      d="M60 18V25M34 29L39 34M86 29L81 34M24 55H31M89 55H96"
      stroke="var(--ink-muted)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M42 56C42 46.0589 50.0589 38 60 38C69.9411 38 78 46.0589 78 56"
      stroke="#E05A47"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M22 64H98"
      stroke="var(--border-strong)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M36 72H84"
      stroke="var(--border-hairline)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/** Minimal custom line-art drawing for empty list state */
export const EmptyChecklistIllustration: React.FC<{ className?: string }> = ({ className = 'w-20 h-16' }) => (
  <svg
    viewBox="0 0 120 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="30"
      y="14"
      width="60"
      height="68"
      rx="12"
      fill="var(--bg-subtle)"
      stroke="var(--border-strong)"
      strokeWidth="2"
    />
    <path
      d="M44 36L49 41L58 31"
      stroke="#2563EB"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M64 36H78" stroke="var(--ink-muted)" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="49" cy="52" r="4" stroke="var(--border-strong)" strokeWidth="2" />
    <path d="M60 52H78" stroke="var(--border-strong)" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="49" cy="66" r="4" stroke="var(--border-strong)" strokeWidth="2" />
    <path d="M60 66H73" stroke="var(--border-strong)" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
