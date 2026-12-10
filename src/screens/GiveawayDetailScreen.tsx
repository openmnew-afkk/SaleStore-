import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Share2,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { CountdownTimer } from '../components/CountdownTimer';
import { useApp } from '../context/AppContext';
import { setupTelegramBackButton } from '../lib/telegram';
import { formatDateTimeRu } from '../lib/time';
import type { Giveaway } from '../types';

interface GiveawayDetailScreenProps {
  giveaway: Giveaway;
}

export const GiveawayDetailScreen: React.FC<GiveawayDetailScreenProps> = ({
  giveaway,
}) => {
  const {
    closeGiveaway,
    markChannelSubscribed,
    verifyAllSubscriptions,
    joinGiveaway,
    getReferralLink,
    copyReferralLink,
    shareGiveawayReferral,
  } = useApp();

  const [checkingAll, setCheckingAll] = useState(false);

  useEffect(() => {
    return setupTelegramBackButton(true, closeGiveaway);
  }, [closeGiveaway]);

  const allSubscribed = giveaway.channels.every((ch) => ch.subscribed);
  const referralUrl = getReferralLink(giveaway.id);
  const isActive = giveaway.status === 'active';

  const handleVerifyAll = async () => {
    setCheckingAll(true);
    await verifyAllSubscriptions(giveaway.id);
    setCheckingAll(false);
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={closeGiveaway}
          className="glass-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>

        <span className="glass-card rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          @{giveaway.creatorUsername}
        </span>
      </div>

      {/* Hero Photo & Meta */}
      <div className="glass-card overflow-hidden">
        <div className="relative h-56 w-full">
          <img
            src={giveaway.image_url}
            alt={giveaway.title}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 font-semibold backdrop-blur-md">
              <Users className="h-3.5 w-3.5" />
              {giveaway.participantsCount.toLocaleString('ru-RU')} участников
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 font-semibold backdrop-blur-md">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              {giveaway.winners_count}{' '}
              {giveaway.winners_count === 1 ? 'победитель' : 'победителей'}
            </span>
          </div>
        </div>

        <div className="p-5">
          <h1 className="text-xl font-extrabold leading-snug tracking-tight">
            {giveaway.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {giveaway.description}
          </p>
          <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
            Итоги: {formatDateTimeRu(giveaway.ends_at)}
          </p>
        </div>
      </div>

      {/* Live Countdown */}
      <CountdownTimer
        endsAt={giveaway.ends_at}
        status={giveaway.status}
        variant="full"
      />

      {/* Winners Podium if Ended */}
      {giveaway.status === 'ended' && giveaway.winners.length > 0 && (
        <section className="glass-card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Trophy className="h-4 w-4 text-amber-500" />
              Победители розыгрыша
            </h2>
            {giveaway.drawHash && (
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                Fair Hash
              </span>
            )}
          </div>

          <div className="space-y-2">
            {giveaway.winners.map((winner, index) => (
              <div
                key={`${winner.userId}-${index}`}
                className="flex items-center justify-between rounded-2xl bg-[var(--bg-input)] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="accent-pill flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold">
                    #{index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold">{winner.firstName}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {winner.username ? `@${winner.username}` : 'Участник'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C4DFF]">
                  <Ticket className="h-3.5 w-3.5" />
                  {winner.tickets}
                </span>
              </div>
            ))}
          </div>

          {giveaway.drawHash && (
            <p className="flex items-center gap-1.5 break-all rounded-xl bg-[var(--bg-input)] px-3 py-2 font-mono text-[10px] text-[var(--text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              Протокол: {giveaway.drawHash}
            </p>
          )}
        </section>
      )}

      {/* Live Sponsor Channels Checklist */}
      <section className="glass-card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold">Условия участия</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Подпишитесь на каналы-спонсоры
            </p>
          </div>
          {!allSubscribed && isActive && (
            <button
              type="button"
              disabled={checkingAll}
              onClick={() => void handleVerifyAll()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7C4DFF]/15 px-3 py-1.5 text-xs font-semibold text-[#7C4DFF] transition-colors hover:bg-[#7C4DFF]/25 disabled:opacity-60"
            >
              {checkingAll && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Проверить
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {giveaway.channels.map((channel) => (
            <div
              key={channel.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    channel.subscribed
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-[#7C4DFF]/15 text-[#7C4DFF]'
                  }`}
                >
                  {channel.subscribed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{channel.title}</p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    @{channel.username}
                  </p>
                </div>
              </div>

              {channel.subscribed ? (
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-500">
                  Подписан
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => markChannelSubscribed(giveaway.id, channel.id)}
                  className="accent-pill shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm active:scale-95"
                >
                  Перейти
                </button>
              )}
            </div>
          ))}
        </div>

        {isActive && (
          <button
            type="button"
            onClick={() => joinGiveaway(giveaway.id)}
            disabled={giveaway.userJoined}
            className={`mt-2 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-all ${
              giveaway.userJoined
                ? 'bg-emerald-500/15 text-emerald-500'
                : allSubscribed
                ? 'accent-pill shadow-lg active:scale-[0.98]'
                : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
            }`}
          >
            {giveaway.userJoined ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                Вы участвуете · Билетов: {giveaway.userTickets}
              </>
            ) : (
              <>
                <Ticket className="h-5 w-5" />
                {allSubscribed ? 'Участвовать' : 'Выполните подписки, чтобы участвовать'}
              </>
            )}
          </button>
        )}
      </section>

      {/* Referral Block */}
      {giveaway.allow_referrals && (
        <section className="glass-card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">Приглашайте друзей</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                +1 дополнительный билет за каждого приглашённого друга
              </p>
            </div>
            <span className="rounded-full bg-[#7C4DFF]/15 px-2.5 py-1 text-xs font-bold text-[#7C4DFF]">
              +{giveaway.userReferrals} реф.
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2.5">
            <span className="flex-1 truncate font-mono text-xs text-[var(--text-secondary)]">
              {referralUrl}
            </span>
            <button
              type="button"
              onClick={() => void copyReferralLink(giveaway.id)}
              aria-label="Скопировать реферальную ссылку"
              className="rounded-xl bg-[#7C4DFF]/15 p-2 text-[#7C4DFF] active:scale-95"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => shareGiveawayReferral(giveaway.id)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] py-3 text-xs font-bold transition-colors hover:bg-[var(--bg-input)] active:scale-[0.98]"
          >
            <Share2 className="h-4 w-4 text-[#7C4DFF]" />
            Поделиться в Telegram
          </button>
        </section>
      )}
    </div>
  );
};
