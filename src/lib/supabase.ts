import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfig } from '../types';

const CONFIG_STORAGE_KEY = 'nosotros_supabase_config_v1';

export function loadSupabaseConfig(): SupabaseConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const envSpace = (import.meta.env.VITE_SPACE_KEY as string | undefined) || 'nuestro-espacio';

  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      return {
        url: parsed.url || envUrl || '',
        anonKey: parsed.anonKey || envKey || '',
        spaceKey: parsed.spaceKey || envSpace,
      };
    }
  } catch {
    // ignore corrupted localStorage
  }

  return {
    url: envUrl || '',
    anonKey: envKey || '',
    spaceKey: envSpace,
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function hasSupabaseCredentials(config: SupabaseConfig): boolean {
  return Boolean(config.url.trim() && config.anonKey.trim() && config.spaceKey.trim());
}

export function createSupabaseClient(config: SupabaseConfig): SupabaseClient | null {
  if (!hasSupabaseCredentials(config)) return null;
  try {
    return createClient(config.url.trim(), config.anonKey.trim(), {
      realtime: {
        params: {
          eventsPerSecond: 5,
        },
      },
    });
  } catch {
    return null;
  }
}
