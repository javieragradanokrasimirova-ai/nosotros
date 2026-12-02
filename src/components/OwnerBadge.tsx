import React from 'react';
import {
  Stethoscope,
  Sparkles,
  Home,
  Briefcase,
  Plane,
  Bell,
} from 'lucide-react';
import { EventCategory, EventOwner, SpaceSettings } from '../types';

export function getOwnerColor(owner: EventOwner, settings: SpaceSettings): string {
  if (owner === 'a') return settings.partners.a.color;
  if (owner === 'b') return settings.partners.b.color;
  return 'var(--accent-both)';
}

export function getOwnerLabel(owner: EventOwner, settings: SpaceSettings): string {
  if (owner === 'a') return settings.partners.a.name;
  if (owner === 'b') return settings.partners.b.name;
  return 'Los dos';
}

export const CATEGORY_META: Record<
  EventCategory,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  salud: { label: 'Salud', icon: Stethoscope },
  plan: { label: 'Plan', icon: Sparkles },
  hogar: { label: 'Hogar', icon: Home },
  trabajo: { label: 'Trabajo', icon: Briefcase },
  viaje: { label: 'Viaje', icon: Plane },
  recordatorio: { label: 'Aviso', icon: Bell },
};

export const OwnerPill: React.FC<{
  owner: EventOwner;
  settings: SpaceSettings;
  compact?: boolean;
}> = ({ owner, settings, compact }) => {
  const color = getOwnerColor(owner, settings);
  const label = getOwnerLabel(owner, settings);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${
        compact ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-0.5'
      } bg-[var(--bg-subtle)] text-[var(--ink-secondary)]`}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
};
