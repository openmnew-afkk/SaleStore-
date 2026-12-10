import React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  Flame,
  Layers,
  Lock,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { findParallaxPreset } from '../lib/constants';
import { formatShortEndBadge } from '../lib/time';
import { CountdownTimer } from './CountdownTimer';
import { ParallaxCover } from './ParallaxCover';
import type { Giveaway } from '../types';

interface GiveawayCardProps {
  giveaway: Giveaway;
  onClick?: () => void;
  variant?: 'carousel' | 'list' | 'preview';
  locked?: boolean;
  isOwner?: boolean;
}

export const GiveawayCard: React.FC<GiveawayCardProps> = ({
  giveaway,
  onClick,
  variant = 'list',
  locked = false,
  isOwner = false,
}) => {
  const isCarousel = variant === 'carousel';
  const isPreview = variant === 'preview';
  const endBadge = formatShortEndBadge(giveaway.ends_at, giveaway.status);
  const hasParallax = Boolean(findParallaxPreset(giveaway.image_url));

  return (
    <article
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`prism-card group relative overflow-hidden rounded-3xl transition-transform duration-200 ${
        onClick ? 'cursor-pointer active:scale-[0.97]' : ''
      } ${
        isCarousel ? 'w-[82vw] max-w-[330px] shrink-0 snap-center' : 'w-full'
      }`}
    >
      <div className="relative h-40 w-full overflow-hidden bg-slate-900/10">
        <ParallaxCover
          src={giveaway.image_url}
          alt={giveaway.title}
          className={`h-full w-full ${locked ? 'scale-105 blur-md' : ''}`}
          interactive={!isCarousel && !locked}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
            {endBadge}
          </span>
          {giveaway.is_featured && (
            <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-amber-100 backdrop-blur-md">
              <Flame className="h-2.5 w-2.5 text-amber-300" />
              ТОП
            </span>
          )}
          {giveaway.is_pro_only && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-600/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
              <Crown className="h-2.5 w-2.5 text-amber-200" />
              PRO
            </span>
          )}
          {hasParallax && !locked && (
            <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-amber-100 backdrop-blur-md">
              <Layers className="h-2.5 w-2.5 text-sky-300" />
              2.5D
            </span>
          )}
          {giveaway.winners_count > 1 && (
            <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-amber-100 backdrop-blur-md">
              <Trophy className="h-3 w-3 text-amber-300" />
              {giveaway.winners_count}
            </span>
          )}
        </div>

        {isOwner && !isPreview && !locked ? (
          <span className="gold-chip absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-amber-100 shadow-sm backdrop-blur-md">
            <Crown className="h-3 w-3 text-amber-300" />
            Ваш
          </span>
        ) : (
          giveaway.userJoined &&
          !isPreview &&
          !locked && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md">
              <CheckCircle2 className="h-3 w-3" />
              Вы в деле · {giveaway.userTickets}
            </span>
          )
        )}

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white/95">
          <span className="truncate font-medium">
            {giveaway.creatorUsername
              ? `@${giveaway.creatorUsername}`
              : giveaway.creatorName}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
            <Users className="h-3.5 w-3.5" />
            {giveaway.participantsCount.toLocaleString('ru-RU')}
          </span>
        </div>
      </div>

      <div className={`p-4 ${locked ? 'opacity-65' : ''}`}>
        <h3 className="line-clamp-2 text-[16px] font-bold leading-snug tracking-tight">
          {giveaway.title || 'Название вашего приза'}
        </h3>

        {!isCarousel && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {giveaway.description || 'Описание условий и деталей доставки приза.'}
          </p>
        )}

        <div className="mt-3.5 flex items-center justify-between gap-2">
          {isCarousel ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Ticket className="h-3.5 w-3.5 text-[#7C4DFF]" />
              <span>
                {giveaway.channels.length}{' '}
                {giveaway.channels.length === 1 ? 'канал' : 'канала'}
              </span>
            </div>
          ) : (
            <CountdownTimer
              endsAt={giveaway.ends_at}
              status={giveaway.status}
              variant="compact"
            />
          )}

          <span
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-transform active:scale-95 ${
              locked
                ? 'gold-chip text-[#B45309] dark:text-[#E8C4A2]'
                : giveaway.status === 'ended'
                ? 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                : 'glow-cta'
            }`}
          >
            {locked ? (
              <>
                <Lock className="h-3 w-3" />
                Открыть с PRO
              </>
            ) : giveaway.status === 'ended' ? (
              'Итоги'
            ) : giveaway.userJoined ? (
              'Открыть'
            ) : (
              'Участвовать'
            )}
            {!locked && <ChevronRight className="h-3.5 w-3.5" />}
          </span>
        </div>
      </div>

      {/* PRO Grid Lock Overlay */}
      {locked && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col items-center justify-center bg-black/45 px-4 text-center backdrop-blur-[2px]">
          <div className="glow-cta flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg">
            <Lock className="h-5 w-5 text-white" />
          </div>
          <p className="mt-2 text-xs font-extrabold text-white">
            Доступно в PRIZMA PRO
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-white/80">
            Откройте все розыгрыши за 200 ₽ / 149 ★
          </p>
        </div>
      )}
    </article>
  );
};
