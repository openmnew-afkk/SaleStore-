import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Loader2,
  RefreshCw,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CrownGlassIcon,
  SendChannelIcon,
  ShieldGlassIcon,
  TicketGlossIcon,
  TrophyGlossIcon,
} from '../components/AppIcons';
import { ChannelPostPreview } from '../components/ChannelPostPreview';
import { CountdownTimer } from '../components/CountdownTimer';
import { HumanCheckModal } from '../components/HumanCheckModal';
import { ParallaxCover } from '../components/ParallaxCover';
import { ParticipantsModal } from '../components/ParticipantsModal';
import { useApp } from '../context/AppContext';
import { DEFAULT_COVER_URL } from '../lib/constants';
import { openTelegramLinkSafe, setupTelegramBackButton } from '../lib/telegram';
import { formatDateTimeRu } from '../lib/time';
import type { Giveaway, HumanChallengePayload } from '../types';

interface GiveawayDetailScreenProps {
  giveaway: Giveaway;
}

export const GiveawayDetailScreen: React.FC<GiveawayDetailScreenProps> = ({
  giveaway,
}) => {
  const {
    closeGiveaway,
    requestJoinChallenge,
    joinGiveaway,
    isProActive,
    isOwnerOf,
    extendGiveaway,
    finishGiveaway,
    deleteGiveaway,
    publishGiveawayToChannel,
    openPaymentModal,
    openWheelModal,
    getShareLink,
    getReferralLink,
    copyLink,
    copyReferralLink,
    shareGiveawayReferral,
    showToast,
  } = useApp();

  const isOwner = isOwnerOf(giveaway);

  const [isJoining, setIsJoining] = useState(false);
  const [hasMissingAttempt, setHasMissingAttempt] = useState(false);
  const [activeChallenge, setActiveChallenge] =
    useState<HumanChallengePayload | null>(null);
  const [isVerifyingHuman, setIsVerifyingHuman] = useState(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [showAntiBotInfo, setShowAntiBotInfo] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showChannelPublisher, setShowChannelPublisher] = useState(false);
  const [channelTarget, setChannelTarget] = useState(
    () =>
      giveaway.channels[0]?.chat_id ||
      (giveaway.channels[0]?.username ? `@${giveaway.channels[0].username}` : '')
  );
  const [isPublishingPost, setIsPublishingPost] = useState(false);

  useEffect(() => {
    return setupTelegramBackButton(true, closeGiveaway);
  }, [closeGiveaway]);

  useEffect(() => {
    setHasMissingAttempt(giveaway.channels.some((c) => c.missing));
  }, [giveaway.channels]);

  const referralUrl = getReferralLink(giveaway.id);
  const isActive =
    giveaway.status === 'active' &&
    new Date(giveaway.ends_at).getTime() > Date.now();

  const handleJoinClick = async () => {
    if (isJoining || giveaway.userJoined) return;
    setIsJoining(true);
    setChallengeError(null);
    try {
      const result = await requestJoinChallenge(giveaway.id);
      if (result.needsChallenge && result.challenge) {
        setActiveChallenge(result.challenge);
        setHasMissingAttempt(false);
      } else {
        setHasMissingAttempt(!result.joined);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось проверить участие',
        'warning'
      );
    } finally {
      setIsJoining(false);
    }
  };

  const handleChallengeSelect = async (optionId: string) => {
    if (!activeChallenge || isVerifyingHuman) return;
    setIsVerifyingHuman(true);
    setChallengeError(null);
    try {
      const result = await joinGiveaway(giveaway.id, {
        token: activeChallenge.challengeToken,
        answer: optionId,
      });
      if (result.joined) {
        setActiveChallenge(null);
        setHasMissingAttempt(false);
      } else if (result.needsChallenge && result.challenge) {
        setActiveChallenge(result.challenge);
      } else {
        setActiveChallenge(null);
        setHasMissingAttempt(true);
      }
    } catch (err) {
      setChallengeError(
        err instanceof Error
          ? err.message
          : 'Не удалось подтвердить проверку. Попробуйте снова.'
      );
    } finally {
      setIsVerifyingHuman(false);
    }
  };

  const handleRefreshChallenge = async () => {
    setChallengeError(null);
    setIsVerifyingHuman(true);
    try {
      const res = await requestJoinChallenge(giveaway.id);
      if (res.needsChallenge && res.challenge) {
        setActiveChallenge(res.challenge);
      }
    } catch (err) {
      setChallengeError(
        err instanceof Error ? err.message : 'Не удалось обновить задание'
      );
    } finally {
      setIsVerifyingHuman(false);
    }
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={closeGiveaway}
          className="glass-card inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold active:scale-95 transition-transform dark:border-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>

        <span className="glass-card max-w-[55%] truncate rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] dark:border-white/10">
          {giveaway.creatorUsername
            ? `@${giveaway.creatorUsername}`
            : giveaway.creatorName}
        </span>
      </div>

      {/* Hero Photo & Meta */}
      <div className="prism-card overflow-hidden rounded-3xl">
        <div className="relative h-60 w-full">
          {giveaway.use_parallax !== false ? (
            <ParallaxCover
              src={giveaway.image_url}
              alt={giveaway.title}
              className="h-full w-full"
              showBadge
              interactive
            />
          ) : (
            <img
              src={giveaway.image_url || DEFAULT_COVER_URL}
              alt={giveaway.title}
              className="h-full w-full object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 font-semibold backdrop-blur-md">
              <Users className="h-3.5 w-3.5" />
              {giveaway.participantsCount.toLocaleString('ru-RU')} участников
            </span>
            <span className="gold-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold text-amber-100 backdrop-blur-md">
              <TrophyGlossIcon className="h-3.5 w-3.5 text-amber-300" />
              {giveaway.winners_count}{' '}
              {giveaway.winners_count === 1 ? 'победитель' : 'победителей'}
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {giveaway.is_featured && (
              <span className="gold-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
                <Flame className="h-3 w-3 text-amber-400" />
                ТОП карусели
              </span>
            )}
            {giveaway.is_pro_only && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-600/20 px-2.5 py-0.5 text-[10px] font-bold text-violet-400">
                <CrownGlassIcon className="h-3 w-3" />
                Только для PRIZMA PRO
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold leading-snug tracking-tight">
            {giveaway.title}
          </h1>
          {giveaway.description && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {giveaway.description}
            </p>
          )}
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

      {/* Owner Control Panel directly on Detail Page */}
      {isOwner && (
        <section className="prism-card space-y-3 rounded-3xl border border-amber-500/30 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="gold-chip flex h-8 w-8 items-center justify-center rounded-xl text-amber-500">
                <CrownGlassIcon className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-xs font-extrabold tracking-tight">
                  Ваш розыгрыш · Управление
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Список людей, досрочный финал и удаление
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowParticipants(true)}
              className="accent-pill flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold active:scale-95 transition-transform"
            >
              <Users className="h-3.5 w-3.5" />
              Участники ({giveaway.participantsCount})
            </button>

            <button
              type="button"
              onClick={() =>
                void extendGiveaway(giveaway.id, 24).catch((err) =>
                  showToast(
                    err instanceof Error ? err.message : 'Ошибка',
                    'warning'
                  )
                )
              }
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-input)] py-2.5 text-xs font-bold active:scale-95 transition-transform"
            >
              <Clock3 className="h-3.5 w-3.5 text-[#7C4DFF]" />
              Продлить +24ч
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {isActive && (
              <button
                type="button"
                onClick={() =>
                  void finishGiveaway(giveaway.id).catch((err) =>
                    showToast(
                      err instanceof Error ? err.message : 'Ошибка',
                      'warning'
                    )
                  )
                }
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-500 active:scale-95 transition-transform"
              >
                <TrophyGlossIcon className="h-3.5 w-3.5" />
                Подвести итоги
              </button>
            )}

            {confirmDelete ? (
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  try {
                    await deleteGiveaway(giveaway.id);
                  } catch (err) {
                    showToast(
                      err instanceof Error ? err.message : 'Ошибка удаления',
                      'warning'
                    );
                  } finally {
                    setIsDeleting(false);
                    setConfirmDelete(false);
                  }
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl bg-rose-500 py-2.5 text-xs font-bold text-white active:scale-95 ${
                  !isActive ? 'col-span-2' : ''
                }`}
              >
                {isDeleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Точно удалить?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl bg-rose-500/15 py-2.5 text-xs font-bold text-rose-500 active:scale-95 transition-transform ${
                  !isActive ? 'col-span-2' : ''
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Удалить
              </button>
            )}
          </div>

          {/* Inline Channel Publisher Drawer */}
          <div className="space-y-2 rounded-2xl bg-[var(--bg-input)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">Пост в Telegram-канал</span>
              <button
                type="button"
                onClick={() => setShowChannelPublisher((prev) => !prev)}
                className="liquid-btn inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
              >
                <Eye className="h-3 w-3 text-[#7C5DF9]" />
                {showChannelPublisher ? 'Скрыть вид' : 'Посмотреть пост'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="text"
                value={channelTarget}
                onChange={(e) => setChannelTarget(e.target.value)}
                placeholder="@your_channel"
                className="glass-input w-full rounded-xl px-3 py-2 text-xs font-medium"
              />
              <button
                type="button"
                disabled={isPublishingPost}
                onClick={async () => {
                  const target = channelTarget.trim();
                  if (!target) {
                    showToast('Укажите @username или ID канала', 'warning');
                    return;
                  }
                  setIsPublishingPost(true);
                  try {
                    await publishGiveawayToChannel(giveaway.id, target);
                  } catch (err) {
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'Не удалось отправить пост в канал',
                      'warning'
                    );
                  } finally {
                    setIsPublishingPost(false);
                  }
                }}
                className="liquid-btn-accent flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold disabled:opacity-60"
              >
                {isPublishingPost ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SendChannelIcon className="h-3.5 w-3.5" />
                )}
                Отправить пост в канал
              </button>
            </div>

            {showChannelPublisher && (
              <div className="pt-1">
                <ChannelPostPreview
                  title={giveaway.title}
                  description={giveaway.description}
                  imageUrl={giveaway.image_url}
                  channels={giveaway.channels}
                  winnersCount={giveaway.winners_count}
                  endsAt={giveaway.ends_at}
                  allowReferrals={giveaway.allow_referrals}
                  useParallax={giveaway.use_parallax !== false}
                  channelHandle={channelTarget}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Winners Podium if Ended */}
      {giveaway.status === 'ended' && giveaway.winners.length > 0 && (
        <section className="prism-card space-y-3 rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
              <TrophyGlossIcon className="h-4 w-4 text-amber-500" />
              Победители розыгрыша
            </h2>
            <span className="gold-chip rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
              Честный выбор
            </span>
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
                  <TicketGlossIcon className="h-3.5 w-3.5" />
                  {winner.tickets}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Sponsor Channels Checklist via Telegram getChatMember */}
      <section className="prism-card space-y-3 rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-tight">Условия участия</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Подпишитесь на каналы и нажмите кнопку проверки
            </p>
          </div>
          {hasMissingAttempt && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-500">
              <AlertTriangle className="h-3 w-3" />
              Нужна подписка
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {giveaway.channels.map((channel) => {
            const isMissing = Boolean(channel.missing);
            const isSubscribed = Boolean(channel.subscribed);

            return (
              <div
                key={channel.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors ${
                  isMissing
                    ? 'border-rose-500/45 bg-rose-500/10'
                    : isSubscribed
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-transparent bg-[var(--bg-input)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isMissing
                        ? 'bg-rose-500/20 text-rose-500'
                        : isSubscribed
                        ? 'bg-emerald-500/20 text-emerald-500'
                        : 'bg-[#7C4DFF]/15 text-[#7C4DFF]'
                    }`}
                  >
                    {isSubscribed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : isMissing ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <ExternalLink className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {channel.title}
                    </p>
                    <p
                      className={`truncate text-xs ${
                        isMissing
                          ? 'font-medium text-rose-500'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {isMissing
                        ? channel.checkError || 'Не подписан — подпишитесь'
                        : channel.username
                        ? `@${channel.username}`
                        : channel.chat_id}
                    </p>
                  </div>
                </div>

                {isSubscribed ? (
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-500">
                    Подписан
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openTelegramLinkSafe(channel.url)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm active:scale-95 transition-transform ${
                      isMissing
                        ? 'bg-rose-500 text-white'
                        : 'accent-pill text-white'
                    }`}
                  >
                    Подписаться
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {isActive && giveaway.is_pro_only && !isProActive && !giveaway.userJoined ? (
          <button
            type="button"
            onClick={() => openPaymentModal('pro_monthly')}
            className="glow-cta mt-2 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold active:scale-95 transition-transform"
          >
            <CrownGlassIcon className="h-5 w-5 text-amber-200" />
            Открыть доступ с PRIZMA PRO
          </button>
        ) : (
          isActive && (
            <button
              type="button"
              onClick={() => void handleJoinClick()}
              disabled={isJoining || giveaway.userJoined}
              className={`mt-2 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-all active:scale-95 ${
                giveaway.userJoined
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'glow-cta disabled:opacity-70'
              }`}
            >
              {isJoining ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Проверяем подписки...
                </>
              ) : giveaway.userJoined ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Вы участвуете · Билетов: {giveaway.userTickets}
                </>
              ) : hasMissingAttempt ? (
                <>
                  <RefreshCw className="h-5 w-5" />
                  Проверить снова
                </>
              ) : (
                <>
                  <TicketGlossIcon className="h-5 w-5" />
                  Участвовать
                </>
              )}
            </button>
          )
        )}
      </section>

      {/* Anti-Bot Verification Shield Info */}
      <section className="prism-card overflow-hidden rounded-3xl p-4">
        <button
          type="button"
          onClick={() => setShowAntiBotInfo((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <ShieldGlassIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-tight">
                Защита от ботов PRIZMA
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                4 уровня проверки перед выдачей билета
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform ${
              showAntiBotInfo ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAntiBotInfo && (
          <ul className="mt-3 space-y-1.5 rounded-2xl bg-[var(--bg-input)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            <li>
              1. <strong>Подпись Telegram HMAC-SHA256</strong> + автоматический
              отсев аккаунтов с флагом <code className="px-1">is_bot</code>.
            </li>
            <li>
              2. <strong>Живая проверка подписок</strong> через{' '}
              <code className="px-1">getChatMember</code> на сервере перед записью.
            </li>
            <li>
              3. <strong>Проверка на человека</strong> (HMAC-капча с контролем
              времени реакции от автокликеров).
            </li>
            <li>
              4. <strong>Честный реферальный учёт:</strong> 1 подтверждённый друг =
              +1 билет и +1 спин в Рулетке удачи.
            </li>
          </ul>
        )}
      </section>

      {/* Referral Block */}
      {giveaway.allow_referrals && (
        <section className="prism-card space-y-3 rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Пригласить друга (+1 билет и +1 спин)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Друг подписывается на каналы и подтверждает участие — вам сразу
                начисляется билет и открывается Рулетка удачи
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#7C4DFF]/15 px-2.5 py-1 text-xs font-bold text-[#7C4DFF]">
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
              className="rounded-xl bg-[#7C4DFF]/15 p-2 text-[#7C4DFF] active:scale-95 transition-transform"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => shareGiveawayReferral(giveaway.id)}
              className="liquid-btn-accent flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold"
            >
              <UserPlus className="h-4 w-4" />
              Отправить другу
              <Share2 className="h-3.5 w-3.5 opacity-80" />
            </button>

            <button
              type="button"
              onClick={openWheelModal}
              className="liquid-btn flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold"
            >
              <span>🎡 Рулетка</span>
            </button>
          </div>
        </section>
      )}

      {/* Quick Share Direct Link for Everyone (when referrals off) */}
      {!giveaway.allow_referrals && (
        <section className="prism-card flex items-center justify-between gap-2.5 p-4">
          <div className="min-w-0">
            <p className="text-xs font-bold">Поделиться розыгрышем</p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Отправьте карточку с 2.5D-обложкой друзьям
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyLink(getShareLink(giveaway.id), 'Ссылка скопирована')}
            className="liquid-btn shrink-0 rounded-full px-3.5 py-2 text-xs font-bold"
          >
            Скопировать
          </button>
        </section>
      )}
      <HumanCheckModal
        challenge={activeChallenge}
        isSubmitting={isVerifyingHuman}
        error={challengeError}
        onSelect={(optionId) => void handleChallengeSelect(optionId)}
        onRefresh={() => void handleRefreshChallenge()}
        onClose={() => {
          setActiveChallenge(null);
          setChallengeError(null);
        }}
      />

      <ParticipantsModal
        giveaway={showParticipants ? giveaway : null}
        onClose={() => setShowParticipants(false)}
      />
    </div>
  );
};
