import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Flame,
  Loader2,
  Search,
  Trash2,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  adminAddUserCreditsApi,
  adminCloseSupportApi,
  adminReplySupportApi,
  adminSetUserProApi,
  adminSetupWebhookApi,
  adminTestNotificationApi,
  adminToggleFeaturedApi,
  fetchAdminOverviewApi,
} from '../lib/api';
import { DEFAULT_COVER_URL } from '../lib/constants';
import { formatDateTimeRu } from '../lib/time';
import {
  AdminCrownShieldIcon,
  RefreshGlassIcon,
  SendChannelIcon,
  TrophyGlossIcon,
} from './AppIcons';
import { ParticipantsModal } from './ParticipantsModal';
import type { AdminOverviewResponse, Giveaway } from '../types';

type AdminTab = 'overview' | 'giveaways' | 'users' | 'support';

const PRODUCT_SHORT: Record<string, string> = {
  pro_monthly: 'PRIZMA PRO (30 дн.)',
  creator_standard: '+1 запуск',
  creator_pro_pack: 'Пакет (3 запуска)',
  featured_boost: 'ТОП карусели',
};

const CATEGORY_SHORT: Record<string, string> = {
  question: 'Вопрос',
  payment: 'Оплата',
  partnership: 'Реклама',
  bug: 'Ошибка',
  idea: 'Идея',
};

export const AdminPanelModal: React.FC = () => {
  const {
    isAdmin,
    isAdminModalOpen,
    closeAdminModal,
    initData,
    giveaways: publicGiveaways,
    finishGiveaway,
    rerollWinner,
    deleteGiveaway,
    refreshGiveaways,
    refreshUserProfile,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [gwQuery, setGwQuery] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [participantsTarget, setParticipantsTarget] = useState<Giveaway | null>(
    null
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    if (!initData || !isAdmin) return;
    setLoading(true);
    try {
      const data = await fetchAdminOverviewApi(initData);
      setOverview(data);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось загрузить админку',
        'warning'
      );
    } finally {
      setLoading(false);
    }
  }, [initData, isAdmin, showToast]);

  useEffect(() => {
    if (isAdmin && isAdminModalOpen) {
      void loadOverview();
    }
  }, [isAdmin, isAdminModalOpen, loadOverview]);

  const filteredGiveaways = useMemo(() => {
    const list = overview?.giveaways ?? [];
    const q = gwQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.creatorName.toLowerCase().includes(q) ||
        (g.creatorUsername || '').toLowerCase().includes(q)
    );
  }, [gwQuery, overview?.giveaways]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users ?? [];
    const q = userQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.first_name.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        String(u.telegram_id).includes(q)
    );
  }, [overview?.users, userQuery]);

  if (!isAdmin || !isAdminModalOpen) return null;

  const webhookActive = Boolean(
    overview?.webhook.ok &&
      overview?.webhook.url &&
      overview.webhook.url === overview.expectedWebhookUrl
  );

  const handleSetupWebhook = async () => {
    setBusyKey('webhook');
    try {
      const res = await adminSetupWebhookApi(initData);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              webhook: res.webhook,
              expectedWebhookUrl: res.expectedWebhookUrl,
            }
          : prev
      );
      showToast('Webhook Telegram Stars успешно подключён!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Ошибка настройки Webhook',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleTestNotification = async () => {
    setBusyKey('test_notif');
    try {
      const res = await adminTestNotificationApi(initData);
      if (res.delivered) {
        showToast('Тестовое уведомление отправлено вам в Telegram!', 'success');
      } else {
        showToast(
          res.error || 'Нажмите /start в @SpoonRadomiserbot, чтобы бот мог писать вам',
          'warning'
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось отправить тест',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleFeatured = async (id: string, current: boolean) => {
    setBusyKey(`feat-${id}`);
    try {
      await adminToggleFeaturedApi(initData, id, !current);
      await Promise.all([loadOverview(), refreshGiveaways()]);
      showToast(!current ? 'Закреплено в ТОП' : 'Убрано из ТОП', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Ошибка обновления ТОП',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenParticipants = (id: string, title: string) => {
    const existing = publicGiveaways.find((g) => g.id === id);
    if (existing) {
      setParticipantsTarget(existing);
      return;
    }
    setParticipantsTarget({
      id,
      creator_id: '',
      creatorTelegramId: null,
      creatorName: 'Организатор',
      creatorUsername: null,
      title,
      description: '',
      image_url: DEFAULT_COVER_URL,
      channels: [],
      ends_at: new Date().toISOString(),
      winners_count: 1,
      allow_referrals: true,
      is_featured: false,
      is_pro_only: false,
      use_parallax: true,
      status: 'active',
      created_at: new Date().toISOString(),
      participantsCount: 0,
      totalTickets: 0,
      userJoined: false,
      userTickets: 0,
      userReferrals: 0,
      winners: [],
    });
  };

  const handleSetPro = async (
    userId: string,
    mode: 'lifetime' | '30d' | 'revoke'
  ) => {
    setBusyKey(`pro-${userId}`);
    try {
      await adminSetUserProApi(initData, userId, mode);
      await Promise.all([loadOverview(), refreshUserProfile()]);
      showToast(
        mode === 'revoke'
          ? 'PRIZMA PRO снят'
          : mode === 'lifetime'
          ? 'Выдан вечный PRIZMA PRO'
          : 'Выдан PRIZMA PRO на 30 дней',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось изменить PRO статус',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddCredits = async (
    userId: string,
    deltaCredits: number,
    deltaTickets: number
  ) => {
    setBusyKey(`cred-${userId}`);
    try {
      await adminAddUserCreditsApi(initData, userId, deltaCredits, deltaTickets);
      await Promise.all([loadOverview(), refreshUserProfile()]);
      showToast('Баланс пользователя обновлён', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось начислить баланс',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleReplySupport = async (messageId: string) => {
    const text = (replyDrafts[messageId] || '').trim();
    if (!text) {
      showToast('Введите текст ответа', 'warning');
      return;
    }
    setBusyKey(`reply-${messageId}`);
    try {
      const res = await adminReplySupportApi(initData, messageId, text);
      setReplyDrafts((prev) => ({ ...prev, [messageId]: '' }));
      await loadOverview();
      showToast(
        res.deliveredToTelegram
          ? 'Ответ сохранён и отправлен пользователю в Telegram!'
          : 'Ответ сохранён (бот не смог написать в ЛС пользователю)',
        res.deliveredToTelegram ? 'success' : 'info'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось отправить ответ',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleCloseSupport = async (messageId: string) => {
    setBusyKey(`close-${messageId}`);
    try {
      await adminCloseSupportApi(initData, messageId);
      await loadOverview();
      showToast('Обращение закрыто', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось закрыть обращение',
        'warning'
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Админ-панель PRIZMA"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-2.5 backdrop-blur-md sm:items-center"
    >
      <div className="prism-card flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-[30px] p-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="liquid-btn-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl">
              <AdminCrownShieldIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-black tracking-tight">
                Админ-панель PRIZMA
              </h2>
              <p className="truncate text-[11px] font-semibold text-[var(--text-secondary)]">
                @MikySauce · Полный контроль
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadOverview()}
              aria-label="Обновить данные"
              className="liquid-btn rounded-full p-2 text-[var(--text-secondary)]"
            >
              <RefreshGlassIcon
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={closeAdminModal}
              aria-label="Закрыть админ-панель"
              className="liquid-btn rounded-full p-2 text-[var(--text-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[var(--bg-input)] p-1">
          {[
            { id: 'overview' as const, label: 'Обзор' },
            {
              id: 'giveaways' as const,
              label: `Призы (${overview?.stats.totalGiveaways ?? 0})`,
            },
            {
              id: 'users' as const,
              label: `Люди (${overview?.stats.totalUsers ?? 0})`,
            },
            {
              id: 'support' as const,
              label: `Чат (${overview?.stats.openSupport ?? 0})`,
            },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`truncate rounded-xl py-2 text-[11px] font-extrabold transition-all ${
                  active
                    ? 'liquid-btn-accent'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="mt-3.5 flex-1 space-y-3 overflow-y-auto pr-0.5 no-scrollbar">
          {loading && !overview ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#7C5DF9]" />
              <p className="mt-2 text-xs font-semibold text-[var(--text-secondary)]">
                Загружаем данные платформы...
              </p>
            </div>
          ) : tab === 'overview' && overview ? (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Пользователи / PRO
                  </p>
                  <p className="mt-0.5 text-lg font-black tabular-nums">
                    {overview.stats.totalUsers}{' '}
                    <span className="text-xs font-bold text-[#7C5DF9]">
                      / {overview.stats.proUsers} PRO
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Розыгрыши / Участия
                  </p>
                  <p className="mt-0.5 text-lg font-black tabular-nums">
                    {overview.stats.activeGiveaways} акт.{' '}
                    <span className="text-xs font-bold text-emerald-500">
                      · {overview.stats.totalEntries} уч.
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Выручка Stars
                  </p>
                  <p className="mt-0.5 text-lg font-black text-amber-500 tabular-nums">
                    {overview.stats.totalStarsRevenue} ★
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Выручка СБП + Обращения
                  </p>
                  <p className="mt-0.5 text-lg font-black tabular-nums">
                    {overview.stats.totalRubRevenue} ₽{' '}
                    <span className="text-xs font-bold text-rose-500">
                      · {overview.stats.openSupport} откр.
                    </span>
                  </p>
                </div>
              </div>

              {/* Telegram Payments Webhook Card */}
              <div className="space-y-2.5 rounded-2xl bg-[var(--bg-input)] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Webhook className="h-4 w-4 text-[#7C5DF9]" />
                    <span className="text-xs font-extrabold">
                      Telegram Stars Webhook
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      webhookActive
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {webhookActive ? 'Активен' : 'Нужна привязка'}
                  </span>
                </div>

                <p className="break-all rounded-xl bg-[var(--bg-card)] px-2.5 py-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
                  {overview.webhook.url || 'Webhook не установлен'}
                </p>

                {overview.webhook.lastErrorMessage && (
                  <p className="text-[10px] font-medium text-rose-500">
                    Последняя ошибка: {overview.webhook.lastErrorMessage}
                  </p>
                )}

                <button
                  type="button"
                  disabled={busyKey === 'webhook'}
                  onClick={() => void handleSetupWebhook()}
                  className="liquid-btn-accent flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold disabled:opacity-60"
                >
                  {busyKey === 'webhook' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {webhookActive
                    ? 'Перепроверить Webhook (Stars)'
                    : 'Подключить Webhook (Stars)'}
                </button>
              </div>

              {/* Admin Telegram Notifications Card */}
              <div className="space-y-2 rounded-2xl bg-[var(--bg-input)] p-3.5">
                <div className="flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-[#7C5DF9]" />
                  <span className="text-xs font-extrabold">
                    Уведомления для @MikySauce
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                  Оплаты Stars/СБП, новые розыгрыши и сообщения из поддержки
                  приходят вам в ЛС от <strong>@SpoonRadomiserbot</strong>{' '}
                  (нажмите /start в боте один раз, чтобы ЛС были открыты).
                </p>
                <button
                  type="button"
                  disabled={busyKey === 'test_notif'}
                  onClick={() => void handleTestNotification()}
                  className="liquid-btn flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
                >
                  {busyKey === 'test_notif' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <SendChannelIcon className="h-3.5 w-3.5 text-[#7C5DF9]" />
                  )}
                  Отправить тест в Telegram
                </button>
              </div>

              {/* Recent Payments Log */}
              <div className="space-y-2">
                <h3 className="px-1 text-xs font-extrabold text-[var(--text-secondary)]">
                  Последние платежи ({overview.payments.length})
                </h3>
                {overview.payments.length === 0 ? (
                  <p className="rounded-2xl bg-[var(--bg-input)] p-4 text-center text-xs text-[var(--text-secondary)]">
                    Платежей пока нет
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {overview.payments.map((pay) => (
                      <div
                        key={pay.id}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">
                            {pay.buyerName}{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                              {pay.buyerUsername
                                ? `@${pay.buyerUsername}`
                                : ''}
                            </span>
                          </p>
                          <p className="truncate text-[10px] text-[var(--text-secondary)]">
                            {PRODUCT_SHORT[pay.productType] || pay.productType} ·{' '}
                            {formatDateTimeRu(pay.createdAt)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-xs font-black tabular-nums">
                            {pay.amount} {pay.currency === 'XTR' ? '★' : '₽'}
                          </p>
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold ${
                              pay.status === 'paid'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {pay.status === 'paid' ? 'Зачислено' : pay.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : tab === 'giveaways' ? (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="search"
                  value={gwQuery}
                  onChange={(e) => setGwQuery(e.target.value)}
                  placeholder="Поиск по призу или автору..."
                  className="glass-input w-full rounded-2xl py-2.5 pl-9 pr-3 text-xs font-medium"
                />
              </div>

              {filteredGiveaways.length === 0 ? (
                <p className="rounded-2xl bg-[var(--bg-input)] p-6 text-center text-xs text-[var(--text-secondary)]">
                  Розыгрышей не найдено
                </p>
              ) : (
                filteredGiveaways.map((gw) => (
                  <div
                    key={gw.id}
                    className="space-y-2.5 rounded-2xl bg-[var(--bg-input)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                              gw.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-slate-500/20 text-[var(--text-secondary)]'
                            }`}
                          >
                            {gw.status === 'active' ? 'Активен' : 'Завершён'}
                          </span>
                          {gw.isFeatured && (
                            <span className="gold-chip rounded-full px-2 py-0.5 text-[9px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
                              ТОП
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs font-extrabold">
                          {gw.title}
                        </p>
                        <p className="truncate text-[10px] text-[var(--text-secondary)]">
                          {gw.creatorUsername
                            ? `@${gw.creatorUsername}`
                            : gw.creatorName}{' '}
                          · {gw.participantsCount} уч. · до{' '}
                          {formatDateTimeRu(gw.endsAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={busyKey === `feat-${gw.id}`}
                        onClick={() =>
                          void handleToggleFeatured(gw.id, gw.isFeatured)
                        }
                        className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition-all active:scale-95 ${
                          gw.isFeatured
                            ? 'liquid-btn-accent'
                            : 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                        }`}
                      >
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                        {gw.isFeatured ? 'Убрать ТОП' : 'В ТОП'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenParticipants(gw.id, gw.title)}
                        className="flex items-center justify-center gap-1 rounded-xl bg-[var(--bg-card)] py-2 text-[11px] font-bold active:scale-95"
                      >
                        <Users className="h-3.5 w-3.5 text-[#7C5DF9]" />
                        Люди ({gw.participantsCount})
                      </button>

                      {gw.status === 'active' ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await finishGiveaway(gw.id);
                            await loadOverview();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl bg-emerald-500/15 py-2 text-[11px] font-bold text-emerald-500 active:scale-95"
                        >
                          <TrophyGlossIcon className="h-3.5 w-3.5" />
                          Итоги
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await rerollWinner(gw.id);
                            await loadOverview();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl bg-[#7C5DF9]/15 py-2 text-[11px] font-bold text-[#7C5DF9] active:scale-95"
                        >
                          <RefreshGlassIcon className="h-3.5 w-3.5" />
                          Перевыбор
                        </button>
                      )}

                      {confirmDeleteId === gw.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteGiveaway(gw.id);
                            setConfirmDeleteId(null);
                            await loadOverview();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl bg-rose-500 py-2 text-[11px] font-bold text-white active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Точно?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(gw.id)}
                          className="flex items-center justify-center gap-1 rounded-xl bg-rose-500/15 py-2 text-[11px] font-bold text-rose-500 active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Удалить
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </>
          ) : tab === 'users' ? (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="search"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Имя, @username или Telegram ID..."
                  className="glass-input w-full rounded-2xl py-2.5 pl-9 pr-3 text-xs font-medium"
                />
              </div>

              {filteredUsers.map((u) => {
                const isLifetime = u.is_pro && !u.pro_until;
                const hasPro =
                  u.role === 'admin' ||
                  (u.is_pro &&
                    (!u.pro_until ||
                      new Date(u.pro_until).getTime() > Date.now()));

                return (
                  <div
                    key={u.id}
                    className="space-y-2.5 rounded-2xl bg-[var(--bg-input)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-extrabold">
                            {u.first_name}
                          </p>
                          {u.role === 'admin' && (
                            <span className="liquid-btn-accent rounded-full px-1.5 py-0.5 text-[9px] font-black">
                              ADMIN
                            </span>
                          )}
                          {hasPro && (
                            <span className="gold-chip rounded-full px-1.5 py-0.5 text-[9px] font-black text-[#B45309] dark:text-[#E8C4A2]">
                              {isLifetime || u.role === 'admin'
                                ? 'PRO ∞'
                                : 'PRO'}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[10px] text-[var(--text-secondary)]">
                          {u.username ? `@${u.username}` : 'Без username'} · ID{' '}
                          {u.telegram_id}
                        </p>
                      </div>
                      <div className="shrink-0 text-right text-[10px] font-bold">
                        <p>Запусков: {u.creator_credits}</p>
                        <p className="text-[var(--text-secondary)]">
                          Билетов: +{u.bonus_tickets}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={busyKey === `pro-${u.id}`}
                        onClick={() => void handleSetPro(u.id, '30d')}
                        className="rounded-xl bg-[var(--bg-card)] py-1.5 text-[10px] font-bold active:scale-95"
                      >
                        PRO 30д
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `pro-${u.id}`}
                        onClick={() => void handleSetPro(u.id, 'lifetime')}
                        className="rounded-xl bg-[#7C5DF9]/15 py-1.5 text-[10px] font-bold text-[#7C5DF9] active:scale-95"
                      >
                        PRO ∞
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `pro-${u.id}` || u.role === 'admin'}
                        onClick={() => void handleSetPro(u.id, 'revoke')}
                        className="rounded-xl bg-rose-500/12 py-1.5 text-[10px] font-bold text-rose-500 active:scale-95 disabled:opacity-40"
                      >
                        Снять PRO
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `cred-${u.id}`}
                        onClick={() => void handleAddCredits(u.id, 1, 0)}
                        className="rounded-xl bg-[var(--bg-card)] py-1.5 text-[10px] font-bold active:scale-95"
                      >
                        +1 запуск
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `cred-${u.id}`}
                        onClick={() => void handleAddCredits(u.id, 3, 0)}
                        className="rounded-xl bg-[var(--bg-card)] py-1.5 text-[10px] font-bold active:scale-95"
                      >
                        +3 запуска
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `cred-${u.id}`}
                        onClick={() => void handleAddCredits(u.id, 0, 5)}
                        className="rounded-xl bg-emerald-500/15 py-1.5 text-[10px] font-bold text-emerald-500 active:scale-95"
                      >
                        +5 билетов
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            /* Support Inbox */
            <>
              {(overview?.supportMessages ?? []).length === 0 ? (
                <p className="rounded-2xl bg-[var(--bg-input)] p-6 text-center text-xs text-[var(--text-secondary)]">
                  Обращений от пользователей пока нет
                </p>
              ) : (
                (overview?.supportMessages ?? []).map((msg) => (
                  <div
                    key={msg.id}
                    className="space-y-2 rounded-2xl bg-[var(--bg-input)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">
                          {msg.first_name}{' '}
                          <span className="font-normal text-[var(--text-secondary)]">
                            {msg.username
                              ? `@${msg.username}`
                              : `ID ${msg.telegram_id}`}
                          </span>
                        </p>
                        <p className="text-[10px] text-[var(--text-secondary)]">
                          {CATEGORY_SHORT[msg.category] || msg.category} ·{' '}
                          {formatDateTimeRu(msg.created_at)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                          msg.status === 'open'
                            ? 'bg-rose-500/15 text-rose-500'
                            : msg.status === 'replied'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-slate-500/20 text-[var(--text-secondary)]'
                        }`}
                      >
                        {msg.status === 'open'
                          ? 'Новое'
                          : msg.status === 'replied'
                          ? 'Отвечено'
                          : 'Закрыто'}
                      </span>
                    </div>

                    <p className="whitespace-pre-line rounded-xl bg-[var(--bg-card)] p-2.5 text-xs leading-relaxed">
                      {msg.message}
                    </p>

                    {msg.admin_reply && (
                      <p className="rounded-xl bg-emerald-500/10 p-2 text-[11px] text-emerald-600 dark:text-emerald-300">
                        <strong>Ваш ответ:</strong> {msg.admin_reply}
                      </p>
                    )}

                    {msg.status !== 'closed' && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={replyDrafts[msg.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [msg.id]: e.target.value,
                            }))
                          }
                          placeholder="Ответить пользователю в Telegram..."
                          className="glass-input min-w-0 flex-1 rounded-xl px-2.5 py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyKey === `reply-${msg.id}`}
                          onClick={() => void handleReplySupport(msg.id)}
                          aria-label="Отправить ответ"
                          className="liquid-btn-accent shrink-0 rounded-xl px-3 py-2 text-xs font-bold"
                        >
                          {busyKey === `reply-${msg.id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'Ответить'
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `close-${msg.id}`}
                          onClick={() => void handleCloseSupport(msg.id)}
                          className="liquid-btn shrink-0 rounded-xl px-2.5 py-2 text-[11px] font-bold text-[var(--text-secondary)]"
                        >
                          Закрыть
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>

      <ParticipantsModal
        giveaway={participantsTarget}
        onClose={() => setParticipantsTarget(null)}
      />
    </div>
  );
};
