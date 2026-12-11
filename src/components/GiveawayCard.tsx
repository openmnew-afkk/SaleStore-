import React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Flame,
  Lock,
  Users,
} from 'lucide-react';
import { DEFAULT_COVER_URL, findParallaxPreset } from '../lib/constants';
import { formatShortEndBadge } from '../lib/time';
import {
  CrownGlassIcon,
  GiftGlassIcon,
  ParallaxBadgeIcon,
  TicketGlossIcon,
  TrophyGlossIcon,
} from './AppIcons';
import { CountdownTimer } from './CountdownTimer';
import { ParallaxCover } from './ParallaxCover';
import type { Giveaway } from '../types';

interface GiveawayCardProps {
  giveaway: Giveaway;
  onClick?: () => void;
  variant?: 'hero-carousel' | 'carousel' | 'list' | 'preview';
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
  const isHeroCarousel = variant === 'hero-carousel';
  const isCarousel = variant === 'carousel';
  const isPreview = variant === 'preview';
  const endBadge = formatShortEndBadge(giveaway.ends_at, giveaway.status);
  const useParallax = giveaway.use_parallax !== false;
  const hasParallax = useParallax && Boolean(findParallaxPreset(giveaway.image_url));

  const shortDatePill = (() => {
    if (giveaway.status === 'ended') return 'ЗАВЕРШЁН';
    const d = new Date(giveaway.ends_at);
    if (Number.isNaN(d.getTime())) return endBadge.toUpperCase();
    return d
      .toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
      .replace('.', '')
      .toUpperCase();
  })();

  if (isHeroCarousel) {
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
        className="group relative h-[238px] w-[78vw] max-w-[308px] shrink-0 snap-center cursor-pointer overflow-hidden rounded-[26px] shadow-[0_18px_38px_-14px_rgba(32,42,102,0.34)] transition-transform duration-200 active:scale-[0.97]"
      >
        {useParallax ? (
          <ParallaxCover
            src={giveaway.image_url}
            alt={giveaway.title}
            className={`h-full w-full ${locked ? 'scale-105 blur-md' : ''}`}
            interactive={false}
          />
        ) : (
          <img
            src={giveaway.image_url || DEFAULT_COVER_URL}
            alt={giveaway.title}
            className={`h-full w-full object-cover ${locked ? 'scale-105 blur-md' : ''}`}
          />
        )}

        {/* Calm Bottom Scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D1F]/88 via-[#090D1F]/22 to-black/15" />

        {/* Top Pills Row */}
        <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/92 px-3 py-1 text-[11px] font-extrabold tracking-tight text-[#181C3A] shadow-sm backdrop-blur-md">
            {shortDatePill}
          </span>

          {isOwner ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/45 bg-white/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              <CrownGlassIcon className="h-3 w-3 text-[#FDE68A]" />
              Ваш
            </span>
          ) : giveaway.is_featured ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/45 bg-white/22 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              <Flame className="h-3 w-3 text-[#FDE68A]" />
              ТОП
            </span>
          ) : giveaway.is_pro_only ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/45 bg-violet-600/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              <CrownGlassIcon className="h-3 w-3 text-[#FDE68A]" />
              PRO
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/40 bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              <GiftGlassIcon className="h-3 w-3" />
              РОЗЫГРЫШ
            </span>
          )}
        </div>

        {/* Locked PRO Center Overlay */}
        {locked && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/40 px-4 text-center backdrop-blur-[2px]">
            <div className="liquid-btn-accent flex h-11 w-11 items-center justify-center rounded-2xl">
              <Lock className="h-5 w-5 text-white" />
            </div>
            <p className="mt-2 text-xs font-extrabold text-white">
              Доступно в PRIZMA PRO
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-white/80">
              Откройте всю сетку за 200 ₽ / 149 ★
            </p>
          </div>
        )}

        {/* Bottom Title & Liquid Glass CTA */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2.5">
          <div className="min-w-0 flex-1 text-white">
            <h3 className="line-clamp-2 text-[17px] font-extrabold leading-tight tracking-tight drop-shadow-sm">
              {giveaway.title}
            </h3>
            <p className="mt-1 truncate text-[11px] font-medium text-white/80">
              {giveaway.userJoined
                ? `Вы в деле · ${giveaway.userTickets} бил.`
                : `${endBadge} · ${giveaway.participantsCount} уч.`}
            </p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-3.5 py-2 text-xs font-extrabold text-[#4B5BFF] shadow-[0_6px_16px_rgba(0,0,0,0.18)] transition-transform group-active:scale-95">
            {locked ? 'PRO' : giveaway.userJoined ? 'Открыть' : 'Участвовать'}
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </article>
    );
  }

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
      className={`prism-card group relative overflow-hidden rounded-[28px] transition-transform duration-200 ${
        onClick ? 'cursor-pointer active:scale-[0.97]' : ''
      } ${
        isCarousel ? 'w-[82vw] max-w-[330px] shrink-0 snap-center' : 'w-full'
      }`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-900/10">
        {useParallax ? (
          <ParallaxCover
            src={giveaway.image_url}
            alt={giveaway.title}
            className={`h-full w-full ${locked ? 'scale-105 blur-md' : ''}`}
            interactive={!isCarousel && !locked}
          />
        ) : (
          <img
            src={giveaway.image_url || DEFAULT_COVER_URL}
            alt={giveaway.title}
            className={`h-full w-full object-cover ${locked ? 'scale-105 blur-md' : ''}`}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#181C3A] backdrop-blur-md">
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
              <CrownGlassIcon className="h-2.5 w-2.5 text-amber-200" />
              PRO
            </span>
          )}
          {hasParallax && !locked && (
            <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-amber-100 backdrop-blur-md">
              <ParallaxBadgeIcon className="h-2.5 w-2.5 text-sky-300" />
              2.5D
            </span>
          )}
          {giveaway.winners_count > 1 && (
            <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-amber-100 backdrop-blur-md">
              <TrophyGlossIcon className="h-3 w-3 text-amber-300" />
              {giveaway.winners_count}
            </span>
          )}
        </div>

        {isOwner && !isPreview && !locked ? (
          <span className="gold-chip absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-amber-100 shadow-sm backdrop-blur-md">
            <CrownGlassIcon className="h-3 w-3 text-amber-300" />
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
              <TicketGlossIcon className="h-4 w-4 text-[#7C5DF9]" />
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
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              locked
                ? 'liquid-btn text-[#6D28D9] dark:text-[#C4B5FD]'
                : giveaway.status === 'ended'
                ? 'liquid-btn text-[var(--text-secondary)]'
                : 'liquid-btn-accent'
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

      {locked && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-44 flex-col items-center justify-center bg-black/40 px-4 text-center backdrop-blur-[2px]">
          <div className="liquid-btn-accent flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg">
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
