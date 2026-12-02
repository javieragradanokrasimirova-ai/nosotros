import React, { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import { PartnerId, SpaceSettings } from '../types';

interface PinGateProps {
  settings: SpaceSettings;
  onUnlock: (partner: PartnerId) => void;
}

export const PinGate: React.FC<PinGateProps> = ({ settings, onUnlock }) => {
  const [selectedPartner, setSelectedPartner] = useState<PartnerId>('a');
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.pinCode || pin.trim() === settings.pinCode.trim()) {
      setError(false);
      onUnlock(selectedPartner);
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-5 bg-[var(--bg-canvas)]">
      <div className="w-full max-w-sm surface-card rounded-3xl p-7 animate-sheet-up">
        <div className="flex items-center justify-center mb-5">
          <div className="relative flex items-center">
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-base shadow-sm"
              style={{ backgroundColor: settings.partners.a.color }}
            >
              {settings.partners.a.initial}
            </span>
            <span
              className="w-11 h-11 -ml-3 rounded-full flex items-center justify-center text-white font-semibold text-base shadow-sm ring-2 ring-[var(--bg-surface)]"
              style={{ backgroundColor: settings.partners.b.color }}
            >
              {settings.partners.b.initial}
            </span>
          </div>
        </div>

        <h1 className="font-serif-display text-3xl text-center tracking-tight mb-1">
          {settings.appName}
        </h1>
        <p className="text-sm text-center text-[var(--ink-secondary)] mb-6">
          Espacio privado · Elige quién eres para entrar
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {(['a', 'b'] as PartnerId[]).map((pid) => {
              const p = settings.partners[pid];
              const active = selectedPartner === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setSelectedPartner(pid)}
                  className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-transparent ring-2 shadow-sm bg-[var(--bg-subtle)]'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-hover)]'
                  }`}
                  style={active ? { ['--tw-ring-color' as string]: p.color } : undefined}
                >
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.initial}
                  </span>
                  <span className="font-medium text-sm truncate">{p.name}</span>
                </button>
              );
            })}
          </div>

          {settings.pinCode && (
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Código secreto
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError(false);
                  }}
                  placeholder="Introduce vuestro PIN"
                  autoFocus
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[var(--bg-subtle)] border text-sm outline-none transition-colors ${
                    error
                      ? 'border-red-500 text-red-600'
                      : 'border-transparent focus:border-[var(--border-strong)]'
                  }`}
                />
              </div>
              {error && (
                <p className="text-xs text-red-500 mt-1.5">PIN incorrecto. Inténtalo de nuevo.</p>
              )}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
            style={{ backgroundColor: settings.partners[selectedPartner].color }}
          >
            <span>Entrar como {settings.partners[selectedPartner].name}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
