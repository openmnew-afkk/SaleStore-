import React, { useEffect, useMemo, useState } from 'react';
import {
  Crown,
  Loader2,
  Search,
  ShieldCheck,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Giveaway, GiveawayParticipant, ParticipantsListResponse } from '../types';

interface ParticipantsModalProps {
  giveaway: Giveaway | null;
  onClose: () => void;
}

type SortKey = 'tickets' | 'newest' | 'winners';

export const ParticipantsModal: React.FC<ParticipantsModalProps> = ({
  giveaway,
  onClose,
}) => {
  const { fetchParticipants, showToast } = useApp();
  const [data, setData] = useState<ParticipantsListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('tickets');

  useEffect(() => {
    if (!giveaway) return;
    setData(null);
    setError(null);
    setLoading(true);
    void fetchParticipants(giveaway.id)
      .then((res) => setData(res))
      .catch((err) => {
        const msg =
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить участников';
        setError(msg);
        showToast(msg, 'warning');
      })
      .finally(() => setLoading(false));
  }, [fetchParticipants, giveaway, showToast]);

  const filtered = useMemo<GiveawayParticipant[]>(() => {
    const list = data?.participants ?? [];
    const q = query.trim().toLowerCase();
    const matched = q
      ? list.filter(
          (p) =>
            p.firstName.toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q) ||
            String(p.telegramId).includes(q)
        )
      : [...list];

    matched.sort((a, b) => {
      if (sortBy === 'winners') {
        if (a.isWinner !== b.isWinner) return a.isWinner ? -1 : 1;
        return b.ticketsCount - a.ticketsCount;
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return b.ticketsCount - a.ticketsCount;
    });
    return matched;
  }, [data?.participants, query, sortBy]);

  if (!giveaway) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Участники розыгрыша"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="prism-card flex max-h-[88dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight">
              Участники розыгрыша
            </h2>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">
              {giveaway.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть список"
            className="shrink-0 rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* KPI Strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
            <p className="text-[10px] text-[var(--text-secondary)]">Людей</p>
            <p className="mt-0.5 text-sm font-extrabold tabular-nums">
              {data?.totalParticipants ?? giveaway.participantsCount}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
            <p className="text-[10px] text-[var(--text-secondary)]">Билетов</p>
            <p className="mt-0.5 text-sm font-extrabold tabular-nums">
              {data?.totalTickets ?? giveaway.totalTickets}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-500/10 p-2.5 text-center">
            <p className="text-[10px] text-emerald-500">Антибот</p>
            <p className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-500">
              {data
                ? data.totalParticipants > 0
                  ? `${Math.round(
                      (data.verifiedCount / data.totalParticipants) * 100
                    )}%`
                  : '100%'
                : '100%'}
            </p>
          </div>
        </div>

        {/* Search & Sort */}
        <div className="mt-3 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по имени или @username..."
              className="glass-input w-full rounded-xl py-2 pl-9 pr-3 text-xs font-medium"
            />
          </div>

          <div className="flex gap-1.5">
            {(
              [
                { id: 'tickets', label: 'По билетам' },
                { id: 'newest', label: 'Новые' },
                { id: 'winners', label: 'Победители' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`flex-1 rounded-xl py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  sortBy === opt.id
                    ? 'glow-cta'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Participant Rows */}
        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-0.5 no-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-xs text-[var(--text-secondary)]">
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#7C4DFF]" />
              Загружаем проверенных участников...
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-rose-500/10 p-4 text-center text-xs font-medium text-rose-500">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-input)] p-7 text-center">
              <Users className="mb-2 h-7 w-7 text-[#7C4DFF]" />
              <p className="text-xs font-bold">Участников пока нет</p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Опубликуйте пост с кнопкой в канал или поделитесь ссылкой, чтобы
                собрать первых участников.
              </p>
            </div>
          ) : (
            filtered.map((p, index) => {
              const initials = p.firstName
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() ?? '')
                .join('');
              const rankColor =
                index === 0
                  ? 'bg-amber-400/20 text-amber-500 border-amber-400/40'
                  : index === 1
                  ? 'bg-slate-400/20 text-slate-400 border-slate-400/40'
                  : index === 2
                  ? 'bg-orange-400/20 text-orange-400 border-orange-400/40'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-transparent';

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border p-2.5 ${
                    p.isWinner
                      ? 'border-amber-400/45 bg-amber-400/10'
                      : 'border-transparent bg-[var(--bg-input)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[10px] font-extrabold tabular-nums ${rankColor}`}
                    >
                      {index + 1}
                    </span>

                    {p.photoUrl ? (
                      <img
                        src={p.photoUrl}
                        alt={p.firstName}
                        className="h-9 w-9 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="glow-cta flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white">
                        {initials || 'U'}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-xs font-bold">
                          {p.firstName}
                        </p>
                        {p.isWinner && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                        {p.username ? (
                          <a
                            href={`https://t.me/${p.username}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[#7C4DFF] hover:underline"
                          >
                            @{p.username}
                          </a>
                        ) : (
                          <span>ID {p.telegramId}</span>
                        )}
                        {p.isHumanVerified && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-500 font-semibold">
                            <ShieldCheck className="h-2.5 w-2.5" />
                            {p.trustScore}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7C4DFF]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#7C4DFF] tabular-nums">
                      <Ticket className="h-3 w-3" />
                      {p.ticketsCount}
                    </span>
                    {p.referralsBrought > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-400">
                        <UserPlus className="h-2.5 w-2.5" />+{p.referralsBrought}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
