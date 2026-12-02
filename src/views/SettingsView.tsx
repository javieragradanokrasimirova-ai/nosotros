import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  Lock,
  Moon,
  RefreshCw,
  Sun,
  Upload,
  CheckCircle2,
  AlertCircle,
  Smartphone,
} from 'lucide-react';
import { AppState, SpaceSettings, SupabaseConfig, SyncStatus } from '../types';
import {
  isNotificationSupported,
  requestNotificationPermission,
  sendLocalNotification,
} from '../lib/notifications';

interface SettingsViewProps {
  state: AppState;
  supabaseConfig: SupabaseConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  onUpdateSettings: (patch: Partial<SpaceSettings>) => void;
  onUpdateSupabaseConfig: (config: SupabaseConfig) => void;
  onImportState: (imported: AppState) => void;
  onResetDemo: () => void;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
}

const COLOR_PRESETS = ['#E05A47', '#2563EB', '#0D9488', '#7C3AED', '#D97706', '#DB2777'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  supabaseConfig,
  syncStatus,
  syncError,
  onUpdateSettings,
  onUpdateSupabaseConfig,
  onImportState,
  onResetDemo,
  canInstallPWA,
  onInstallPWA,
}) => {
  const [sbUrl, setSbUrl] = useState(supabaseConfig.url);
  const [sbKey, setSbKey] = useState(supabaseConfig.anonKey);
  const [sbSpace, setSbSpace] = useState(supabaseConfig.spaceKey || 'nuestro-espacio');
  const [notifStatus, setNotifStatus] = useState<string>(
    isNotificationSupported() ? Notification.permission : 'unsupported'
  );

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSupabaseConfig({
      url: sbUrl.trim(),
      anonKey: sbKey.trim(),
      spaceKey: sbSpace.trim() || 'nuestro-espacio',
    });
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      onUpdateSettings({ notificationsEnabled: true });
      sendLocalNotification(
        `${state.settings.appName} — Avisos activados`,
        'Recibiréis recordatorios antes de vuestros eventos.'
      );
    }
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nosotros-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.settings && Array.isArray(parsed.events)) {
          onImportState(parsed);
        }
      } catch {
        // ignore invalid file
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-2xl">
      <div>
        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          Personalización y sincronización
        </p>
        <h1 className="font-display font-bold text-3xl mt-0.5">Ajustes</h1>
      </div>

      {/* Android PWA Install Banner */}
      {canInstallPWA && (
        <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4 border-emerald-500/30">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Instalar como aplicación en Android</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Ábrela desde tu pantalla de inicio sin barras del navegador.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onInstallPWA}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-700 text-white shrink-0 cursor-pointer"
          >
            Instalar
          </button>
        </div>
      )}

      {/* 1. Personalización de pareja */}
      <section className="surface-card rounded-3xl p-5 space-y-4">
        <h2 className="font-display font-bold text-xl">Vuestro espacio</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Nombre de la app
            </label>
            <input
              type="text"
              value={state.settings.appName}
              onChange={(e) => onUpdateSettings({ appName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm font-medium outline-none"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] mb-1">
              <Lock className="w-3 h-3" /> PIN privado (opcional)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={state.settings.pinCode}
              onChange={(e) => onUpdateSettings({ pinCode: e.target.value })}
              placeholder="Vacío = entrada directa"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
            />
          </div>
        </div>

        {/* Partner A & B */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-hairline)]">
          {(['a', 'b'] as const).map((pid) => {
            const p = state.settings.partners[pid];
            return (
              <div key={pid} className="space-y-2.5">
                <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                  Perfil {pid === 'a' ? '1' : '2'}
                </label>
                <input
                  type="text"
                  value={p.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    onUpdateSettings({
                      partners: {
                        ...state.settings.partners,
                        [pid]: {
                          ...p,
                          name,
                          initial: (name.trim()[0] || (pid === 'a' ? 'A' : 'B')).toUpperCase(),
                        },
                      },
                    });
                  }}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-subtle)] text-sm font-medium outline-none"
                />
                <div className="flex items-center gap-1.5">
                  {COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          partners: {
                            ...state.settings.partners,
                            [pid]: { ...p, color: hex },
                          },
                        })
                      }
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        p.color === hex ? 'scale-115 ring-2 ring-offset-2 ring-[var(--ink-primary)]' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Theme & Notifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                theme: state.settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              {state.settings.theme === 'dark' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
              Aspecto: {state.settings.theme === 'dark' ? 'Oscuro' : 'Claro'}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">Cambiar</span>
          </button>

          <button
            type="button"
            onClick={handleEnableNotifications}
            className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <Bell className="w-4 h-4" />
              Notificaciones
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {notifStatus === 'granted' ? 'Activas' : 'Activar'}
            </span>
          </button>
        </div>
      </section>

      {/* 2. Supabase Realtime Sync */}
      <section className="surface-card rounded-3xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[var(--ink-secondary)]" />
              Sincronización en tiempo real (Supabase)
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Sin esto, la app funciona en modo local (y se sincroniza entre pestañas de este navegador).
              Conecta tu proyecto gratis de Supabase para ver los cambios al instante entre ambos móviles.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
              syncStatus === 'synced'
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : syncStatus === 'error'
                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            {syncStatus === 'synced' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {syncStatus === 'error' && <AlertCircle className="w-3.5 h-3.5" />}
            {syncStatus === 'synced'
              ? 'Conectado'
              : syncStatus === 'connecting'
              ? 'Conectando...'
              : syncStatus === 'error'
              ? 'Error'
              : 'Modo local'}
          </span>
        </div>

        {syncError && (
          <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3 py-2">
            {syncError}
          </p>
        )}

        <form onSubmit={handleSaveSupabase} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="https://tu-proyecto.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Supabase Anon / Public Key
            </label>
            <input
              type="password"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Nombre secreto de vuestro espacio (el mismo en ambos móviles)
            </label>
            <input
              type="text"
              value={sbSpace}
              onChange={(e) => setSbSpace(e.target.value)}
              placeholder="ej: javi-y-ana-2026"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] cursor-pointer"
          >
            Guardar y conectar
          </button>
        </form>
      </section>

      {/* 3. Copias de seguridad */}
      <section className="surface-card rounded-3xl p-5 space-y-3">
        <h2 className="font-display font-bold text-xl">Datos y copia de seguridad</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Importar JSON
            <input
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restaurar ejemplos
          </button>
        </div>
      </section>
    </div>
  );
};
