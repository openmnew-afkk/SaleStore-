import React, { useEffect, useState } from 'react';
import { Loader2, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { hapticImpact } from '../lib/telegram';
import type { HumanChallengePayload } from '../types';

interface HumanCheckModalProps {
  challenge: HumanChallengePayload | null;
  isSubmitting: boolean;
  error: string | null;
  onSelect: (optionId: string) => void;
  onRefresh: () => void;
  onClose: () => void;
}

export const HumanCheckModal: React.FC<HumanCheckModalProps> = ({
  challenge,
  isSubmitting,
  error,
  onSelect,
  onRefresh,
  onClose,
}) => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!challenge) return;
    setReady(false);
    const delay = Math.max(550, challenge.minHoldMs || 650);
    const timer = window.setTimeout(() => setReady(true), delay);
    return () => window.clearTimeout(timer);
  }, [challenge]);

  if (!challenge) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Проверка на человека"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="prism-card w-full max-w-[400px] overflow-hidden rounded-3xl p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="gold-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-emerald-500">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                Проверка на человека
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Антибот PRIZMA · защита от автокликеров
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть проверку"
            className="rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Target Symbol Prompt */}
        <div className="mt-4 rounded-2xl bg-[var(--bg-input)] p-4 text-center">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Нажмите на символ, указанный ниже:
          </p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-2xl border border-[#7C4DFF]/30 bg-[#7C4DFF]/10 px-4 py-2">
            <span className="text-2xl leading-none">{challenge.targetEmoji}</span>
            <span className="text-sm font-extrabold tracking-tight">
              {challenge.targetLabel}
            </span>
          </div>

          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className={`accent-pill h-full rounded-full transition-all duration-700 ${
                  ready ? 'w-full' : 'w-1/4'
                }`}
              />
            </div>
            <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
              {ready
                ? 'Подтвердите действие нажатием'
                : 'Инициализация антибот-токена...'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            <span className="font-medium">{error}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold active:scale-95"
            >
              <RefreshCw className="h-3 w-3" />
              Новое
            </button>
          </div>
        )}

        {/* 2x2 Tactile Emoji Options */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {challenge.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={!ready || isSubmitting}
              onClick={() => {
                hapticImpact('light');
                onSelect(opt.id);
              }}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-3.5 transition-all hover:border-[#7C4DFF]/60 active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#7C4DFF]" />
              ) : (
                <span className="text-3xl leading-none">{opt.emoji}</span>
              )}
              <span className="text-xs font-bold">{opt.label}</span>
            </button>
          ))}
        </div>

        <p className="mt-3 flex items-center justify-center gap-1 text-[10px] text-[var(--text-secondary)]">
          <Sparkles className="h-3 w-3 text-[#7C4DFF]" />
          Подпись HMAC-SHA256 + контроль тайминга нажатия
        </p>
      </div>
    </div>
  );
};
