import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  authenticateWithBackend,
  createGiveawayApi,
  fetchGiveawayParticipantsApi,
  joinGiveawayApi,
  manageGiveawayApi,
  publishGiveawayPostApi,
  requestJoinChallengeApi,
  uploadCoverImageApi,
} from '../lib/api';
import {
  FREE_CREATOR_LAUNCHES,
  buildGiveawayLink,
  buildReferralLink,
} from '../lib/constants';
import {
  fetchPublicGiveawayById,
  fetchPublicGiveaways,
  fetchUserByTelegramId,
  isSupabaseConfigured,
} from '../lib/supabase';
import {
  getStartParam,
  getTelegramInitData,
  getTelegramUnsafeUser,
  hapticImpact,
  hapticNotification,
  hapticSelection,
  initTelegramApp,
  isTelegramEnvironment,
  parseStartParam,
  shareTelegramReferral,
} from '../lib/telegram';
import type {
  CreateGiveawayResult,
  Giveaway,
  GiveawayDraft,
  GiveawayFilter,
  JoinGiveawayResult,
  ParticipantsListResponse,
  ProductType,
  TabId,
  ToastMessage,
  UserProfile,
} from '../types';

interface PaymentModalState {
  open: boolean;
  productType: ProductType;
  targetGiveawayId?: string | null;
}

interface AppContextValue {
  user: UserProfile | null;
  initData: string;
  isTelegram: boolean;
  isBackendSynced: boolean;
  isAuthLoading: boolean;
  isLoadingGiveaways: boolean;
  supabaseConfigured: boolean;
  loadError: string | null;
  giveaways: Giveaway[];
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  giveawayFilter: GiveawayFilter;
  setGiveawayFilter: (filter: GiveawayFilter) => void;
  selectedGiveawayId: string | null;
  selectedGiveaway: Giveaway | null;
  openGiveaway: (id: string) => void;
  closeGiveaway: () => void;
  totalTickets: number;
  bonusTickets: number;
  isProActive: boolean;
  isAdmin: boolean;
  creatorCredits: number;
  totalWins: number;
  joinedCount: number;
  createdGiveaways: Giveaway[];
  toasts: ToastMessage[];
  showToast: (text: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  isWheelOpen: boolean;
  openWheelModal: () => void;
  closeWheelModal: () => void;
  paymentModal: PaymentModalState;
  openPaymentModal: (
    productType: ProductType,
    targetGiveawayId?: string | null
  ) => void;
  closePaymentModal: () => void;
  isAdminModalOpen: boolean;
  openAdminModal: () => void;
  closeAdminModal: () => void;
  isSupportModalOpen: boolean;
  openSupportModal: () => void;
  closeSupportModal: () => void;
  refreshUserProfile: () => Promise<void>;
  refreshGiveaways: () => Promise<void>;
  uploadCoverImage: (base64: string, mimeType: string) => Promise<string>;
  requestJoinChallenge: (giveawayId: string) => Promise<JoinGiveawayResult>;
  joinGiveaway: (
    giveawayId: string,
    challengeProof?: { token: string; answer: string }
  ) => Promise<JoinGiveawayResult>;
  getShareLink: (giveawayId: string) => string;
  getReferralLink: (giveawayId?: string) => string;
  copyLink: (url: string, successText?: string) => Promise<void>;
  copyReferralLink: (giveawayId?: string) => Promise<void>;
  shareGiveawayReferral: (giveawayId?: string) => void;
  createGiveaway: (draft: GiveawayDraft) => Promise<CreateGiveawayResult>;
  publishGiveawayToChannel: (
    giveawayId: string,
    channelTarget: string
  ) => Promise<{ messageId: number; channelTarget: string }>;
  extendGiveaway: (giveawayId: string, hours: number) => Promise<void>;
  finishGiveaway: (giveawayId: string) => Promise<void>;
  rerollWinner: (giveawayId: string) => Promise<void>;
  deleteGiveaway: (giveawayId: string) => Promise<void>;
  fetchParticipants: (giveawayId: string) => Promise<ParticipantsListResponse>;
  isOwnerOf: (giveaway: Giveaway) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [initData, setInitData] = useState<string>(() => getTelegramInitData());
  const [user, setUser] = useState<UserProfile | null>(() => {
    const unsafe = getTelegramUnsafeUser();
    if (!unsafe || !unsafe.telegram_id) return null;
    return {
      id: '',
      telegram_id: unsafe.telegram_id,
      username: unsafe.username ?? null,
      first_name: unsafe.first_name || 'Пользователь',
      photo_url: unsafe.photo_url ?? null,
      role: 'participant',
      bonus_tickets: 0,
      is_pro: false,
      pro_until: null,
      creator_credits: FREE_CREATOR_LAUNCHES,
      created_at: new Date().toISOString(),
    };
  });

  const [isTelegram, setIsTelegram] = useState<boolean>(() =>
    isTelegramEnvironment()
  );
  const [isBackendSynced, setIsBackendSynced] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isLoadingGiveaways, setIsLoadingGiveaways] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [giveaways, setGiveaways] = useState<Giveaway[]>([]);
  const [activeTab, setActiveTabState] = useState<TabId>('home');
  const [giveawayFilter, setGiveawayFilter] = useState<GiveawayFilter>('all');

  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [paymentModal, setPaymentModal] = useState<PaymentModalState>({
    open: false,
    productType: 'pro_monthly',
    targetGiveawayId: null,
  });

  const initialStartPayload = useMemo(
    () => parseStartParam(getStartParam()),
    []
  );
  const [selectedGiveawayId, setSelectedGiveawayId] = useState<string | null>(
    () => initialStartPayload?.giveawayId ?? null
  );
  const [referrerByGiveaway, setReferrerByGiveaway] = useState<
    Record<string, number>
  >(() =>
    initialStartPayload?.referrerTelegramId
      ? {
          [initialStartPayload.giveawayId]:
            initialStartPayload.referrerTelegramId,
        }
      : {}
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadGiveaways = useCallback(
    async (currentUserId?: string | null, deepLinkId?: string | null) => {
      if (!isSupabaseConfigured) {
        setIsLoadingGiveaways(false);
        setGiveaways([]);
        return;
      }

      setIsLoadingGiveaways(true);
      setLoadError(null);

      try {
        const list = await fetchPublicGiveaways(currentUserId);
        let merged = list;

        if (deepLinkId && !list.some((g) => g.id === deepLinkId)) {
          const single = await fetchPublicGiveawayById(deepLinkId, currentUserId);
          if (single) {
            merged = [single, ...list];
          }
        }

        setGiveaways(merged);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить розыгрыши из Supabase';
        setLoadError(message);
      } finally {
        setIsLoadingGiveaways(false);
      }
    },
    []
  );

  const refreshUserProfile = useCallback(async () => {
    const rawInitData = initData || getTelegramInitData();
    if (!rawInitData) return;
    const verifiedUser = await authenticateWithBackend(rawInitData);
    if (verifiedUser) {
      setUser(verifiedUser);
      setIsBackendSynced(true);
    }
  }, [initData]);

  useEffect(() => {
    initTelegramApp();
    setIsTelegram(isTelegramEnvironment());

    const rawInitData = getTelegramInitData();
    setInitData(rawInitData);

    const startPayload = parseStartParam(getStartParam());
    if (startPayload) {
      setSelectedGiveawayId(startPayload.giveawayId);
      if (startPayload.referrerTelegramId) {
        setReferrerByGiveaway((prev) => ({
          ...prev,
          [startPayload.giveawayId]: startPayload.referrerTelegramId!,
        }));
      }
    }

    let cancelled = false;

    async function bootstrap() {
      let resolvedUserId: string | null = null;
      const unsafe = getTelegramUnsafeUser();

      if (rawInitData) {
        let verifiedUser = await authenticateWithBackend(rawInitData);
        if (!verifiedUser) {
          verifiedUser = await authenticateWithBackend(rawInitData);
        }
        if (!cancelled && verifiedUser) {
          setUser(verifiedUser);
          setIsBackendSynced(true);
          resolvedUserId = verifiedUser.id;
        }
      }

      if (!resolvedUserId && unsafe?.telegram_id) {
        const dbUser = await fetchUserByTelegramId(unsafe.telegram_id);
        if (!cancelled && dbUser) {
          setUser(dbUser);
          resolvedUserId = dbUser.id;
        }
      }

      if (!cancelled) {
        if (getStartParam() === 'admin') {
          setIsAdminModalOpen(true);
        }
        setIsAuthLoading(false);
        await loadGiveaways(resolvedUserId, startPayload?.giveawayId ?? null);
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [loadGiveaways]);

  const refreshGiveaways = useCallback(async () => {
    await loadGiveaways(user?.id || null, selectedGiveawayId);
  }, [loadGiveaways, selectedGiveawayId, user?.id]);

  const setActiveTab = useCallback((tab: TabId) => {
    hapticSelection();
    setSelectedGiveawayId(null);
    setActiveTabState(tab);
  }, []);

  const openGiveaway = useCallback((id: string) => {
    hapticImpact('light');
    setSelectedGiveawayId(id);
  }, []);

  const closeGiveaway = useCallback(() => {
    hapticSelection();
    setSelectedGiveawayId(null);
  }, []);

  const openWheelModal = useCallback(() => {
    hapticImpact('light');
    setIsWheelOpen(true);
  }, []);

  const closeWheelModal = useCallback(() => {
    hapticSelection();
    setIsWheelOpen(false);
  }, []);

  const openPaymentModal = useCallback(
    (productType: ProductType, targetGiveawayId?: string | null) => {
      hapticImpact('light');
      setPaymentModal({
        open: true,
        productType,
        targetGiveawayId: targetGiveawayId ?? null,
      });
    },
    []
  );

  const closePaymentModal = useCallback(() => {
    hapticSelection();
    setPaymentModal((prev) => ({ ...prev, open: false }));
  }, []);

  const openAdminModal = useCallback(() => {
    hapticImpact('light');
    setIsAdminModalOpen(true);
  }, []);

  const closeAdminModal = useCallback(() => {
    hapticSelection();
    setIsAdminModalOpen(false);
  }, []);

  const openSupportModal = useCallback(() => {
    hapticImpact('light');
    setIsSupportModalOpen(true);
  }, []);

  const closeSupportModal = useCallback(() => {
    hapticSelection();
    setIsSupportModalOpen(false);
  }, []);

  const requireTelegramInitData = useCallback((): string => {
    const activeInitData = initData || getTelegramInitData();
    if (!activeInitData) {
      throw new Error(
        'Откройте Mini App через Telegram-бота для подтверждения профиля'
      );
    }
    return activeInitData;
  }, [initData]);

  const uploadCoverImage = useCallback(
    async (base64: string, mimeType: string): Promise<string> => {
      const activeInitData = requireTelegramInitData();
      return uploadCoverImageApi(activeInitData, base64, mimeType);
    },
    [requireTelegramInitData]
  );

  const applyChannelStatuses = useCallback(
    (giveawayId: string, statuses: JoinGiveawayResult['channelStatuses']) => {
      if (!statuses) return;
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          return {
            ...g,
            channels: g.channels.map((ch, idx) => {
              const match =
                statuses.find(
                  (s) =>
                    s.id === ch.id ||
                    s.chat_id === ch.chat_id ||
                    s.username === ch.username
                ) || statuses[idx];
              if (!match) return ch;
              return {
                ...ch,
                subscribed: match.subscribed,
                missing: !match.subscribed,
                checkError: match.error,
              };
            }),
          };
        })
      );
    },
    []
  );

  const requestJoinChallenge = useCallback(
    async (giveawayId: string): Promise<JoinGiveawayResult> => {
      const activeInitData = requireTelegramInitData();
      const result = await requestJoinChallengeApi(activeInitData, giveawayId);
      applyChannelStatuses(giveawayId, result.channelStatuses);

      if (result.joined) {
        hapticNotification('success');
        showToast('Вы уже участвуете в этом розыгрыше', 'success');
        await loadGiveaways(user?.id || null, giveawayId);
      } else if (!result.needsChallenge) {
        hapticNotification('warning');
        const missingCount = result.missingChannels?.length ?? 1;
        showToast(
          `Подпишитесь ещё на ${missingCount} канал(а) и нажмите «Проверить снова»`,
          'warning'
        );
      } else {
        hapticImpact('light');
      }

      return result;
    },
    [applyChannelStatuses, loadGiveaways, requireTelegramInitData, showToast, user?.id]
  );

  const joinGiveaway = useCallback(
    async (
      giveawayId: string,
      challengeProof?: { token: string; answer: string }
    ): Promise<JoinGiveawayResult> => {
      const activeInitData = requireTelegramInitData();
      const referrerTelegramId = referrerByGiveaway[giveawayId] ?? null;
      const result = await joinGiveawayApi(
        activeInitData,
        giveawayId,
        referrerTelegramId,
        challengeProof?.token,
        challengeProof?.answer
      );

      applyChannelStatuses(giveawayId, result.channelStatuses);

      if (result.joined) {
        hapticNotification('success');
        showToast(
          result.alreadyJoined
            ? 'Вы уже участвуете в этом розыгрыше'
            : 'Проверка пройдена! Билет начислен',
          'success'
        );
        await loadGiveaways(user?.id || null, giveawayId);
      } else if (!result.needsChallenge) {
        hapticNotification('warning');
        const missingCount = result.missingChannels?.length ?? 1;
        showToast(
          `Подпишитесь ещё на ${missingCount} канал(а) и нажмите «Проверить снова»`,
          'warning'
        );
      }

      return result;
    },
    [
      applyChannelStatuses,
      loadGiveaways,
      referrerByGiveaway,
      requireTelegramInitData,
      showToast,
      user?.id,
    ]
  );

  const getShareLink = useCallback((giveawayId: string) => {
    return buildGiveawayLink(giveawayId);
  }, []);

  const getReferralLink = useCallback(
    (giveawayId?: string) => {
      return buildReferralLink(giveawayId, user?.telegram_id);
    },
    [user?.telegram_id]
  );

  const copyLink = useCallback(
    async (url: string, successText = 'Ссылка скопирована') => {
      try {
        await navigator.clipboard.writeText(url);
        hapticNotification('success');
        showToast(successText, 'success');
      } catch {
        showToast(url, 'info');
      }
    },
    [showToast]
  );

  const copyReferralLink = useCallback(
    async (giveawayId?: string) => {
      const url = getReferralLink(giveawayId);
      await copyLink(url, 'Реферальная ссылка скопирована (+1 билет за друга)');
    },
    [copyLink, getReferralLink]
  );

  const shareGiveawayReferral = useCallback(
    (giveawayId?: string) => {
      const url = getReferralLink(giveawayId);
      const giveaway = giveawayId
        ? giveaways.find((g) => g.id === giveawayId)
        : undefined;
      const text = giveaway
        ? `Участвуй в розыгрыше «${giveaway.title}» на PRIZMA!`
        : 'Участвуй в кристально честных розыгрышах призов на PRIZMA!';
      hapticImpact('medium');
      shareTelegramReferral(url, text);
    },
    [getReferralLink, giveaways]
  );

  const createGiveaway = useCallback(
    async (draft: GiveawayDraft): Promise<CreateGiveawayResult> => {
      const activeInitData = requireTelegramInitData();
      const result = await createGiveawayApi(activeInitData, draft);
      hapticNotification('success');
      showToast('Розыгрыш опубликован в Supabase!', 'success');
      await Promise.all([
        refreshUserProfile(),
        loadGiveaways(user?.id || null, selectedGiveawayId),
      ]);
      return result;
    },
    [
      loadGiveaways,
      refreshUserProfile,
      requireTelegramInitData,
      selectedGiveawayId,
      showToast,
      user?.id,
    ]
  );

  const publishGiveawayToChannel = useCallback(
    async (giveawayId: string, channelTarget: string) => {
      const activeInitData = requireTelegramInitData();
      const res = await publishGiveawayPostApi(
        activeInitData,
        giveawayId,
        channelTarget
      );
      hapticNotification('success');
      showToast(`Пост опубликован в ${res.channelTarget}`, 'success');
      return res;
    },
    [requireTelegramInitData, showToast]
  );

  const extendGiveaway = useCallback(
    async (giveawayId: string, hours: number) => {
      const activeInitData = requireTelegramInitData();
      await manageGiveawayApi(activeInitData, giveawayId, 'extend', hours);
      hapticImpact('light');
      showToast(`Срок розыгрыша продлён на +${hours} ч`, 'success');
      await loadGiveaways(user?.id || null, selectedGiveawayId);
    },
    [loadGiveaways, requireTelegramInitData, selectedGiveawayId, showToast, user?.id]
  );

  const finishGiveaway = useCallback(
    async (giveawayId: string) => {
      const activeInitData = requireTelegramInitData();
      await manageGiveawayApi(activeInitData, giveawayId, 'finish');
      hapticNotification('success');
      showToast('Итоги подведены! Победители выбраны', 'success');
      await loadGiveaways(user?.id || null, selectedGiveawayId);
    },
    [loadGiveaways, requireTelegramInitData, selectedGiveawayId, showToast, user?.id]
  );

  const rerollWinner = useCallback(
    async (giveawayId: string) => {
      const activeInitData = requireTelegramInitData();
      await manageGiveawayApi(activeInitData, giveawayId, 'reroll');
      hapticImpact('medium');
      showToast('Победитель перевыбран', 'info');
      await loadGiveaways(user?.id || null, selectedGiveawayId);
    },
    [loadGiveaways, requireTelegramInitData, selectedGiveawayId, showToast, user?.id]
  );

  const deleteGiveaway = useCallback(
    async (giveawayId: string) => {
      const activeInitData = requireTelegramInitData();
      await manageGiveawayApi(activeInitData, giveawayId, 'delete');
      hapticNotification('success');
      setGiveaways((prev) => prev.filter((g) => g.id !== giveawayId));
      if (selectedGiveawayId === giveawayId) {
        setSelectedGiveawayId(null);
      }
      showToast('Розыгрыш удалён', 'success');
      await loadGiveaways(user?.id || null, null);
    },
    [loadGiveaways, requireTelegramInitData, selectedGiveawayId, showToast, user?.id]
  );

  const fetchParticipants = useCallback(
    async (giveawayId: string): Promise<ParticipantsListResponse> => {
      const activeInitData = requireTelegramInitData();
      return fetchGiveawayParticipantsApi(activeInitData, giveawayId);
    },
    [requireTelegramInitData]
  );

  const isOwnerOf = useCallback(
    (giveaway: Giveaway): boolean => {
      if (user?.role === 'admin') return true;
      if (user?.id && giveaway.creator_id === user.id) return true;
      if (
        user?.telegram_id &&
        giveaway.creatorTelegramId &&
        giveaway.creatorTelegramId === user.telegram_id
      ) {
        return true;
      }
      return false;
    },
    [user?.id, user?.role, user?.telegram_id]
  );

  const selectedGiveaway = useMemo(
    () => giveaways.find((g) => g.id === selectedGiveawayId) ?? null,
    [giveaways, selectedGiveawayId]
  );

  const bonusTickets = user?.bonus_tickets ?? 0;

  const isAdmin = user?.role === 'admin';

  const isProActive = useMemo(() => {
    if (isAdmin) return true;
    if (!user?.is_pro) return false;
    if (!user.pro_until) return true;
    return new Date(user.pro_until).getTime() > Date.now();
  }, [isAdmin, user?.is_pro, user?.pro_until]);

  const creatorCredits = user?.creator_credits ?? FREE_CREATOR_LAUNCHES;

  const totalTickets = useMemo(
    () =>
      giveaways.reduce((acc, g) => acc + g.userTickets, 0) + bonusTickets,
    [bonusTickets, giveaways]
  );

  const joinedCount = useMemo(
    () => giveaways.filter((g) => g.userJoined).length,
    [giveaways]
  );

  const totalWins = useMemo(() => {
    if (!user?.id) return 0;
    return giveaways.filter((g) =>
      g.winners.some((w) => w.userId === user.id)
    ).length;
  }, [giveaways, user?.id]);

  const createdGiveaways = useMemo(
    () => giveaways.filter((g) => isOwnerOf(g)),
    [giveaways, isOwnerOf]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      initData,
      isTelegram,
      isBackendSynced,
      isAuthLoading,
      isLoadingGiveaways,
      supabaseConfigured: isSupabaseConfigured,
      loadError,
      giveaways,
      activeTab,
      setActiveTab,
      giveawayFilter,
      setGiveawayFilter,
      selectedGiveawayId,
      selectedGiveaway,
      openGiveaway,
      closeGiveaway,
      totalTickets,
      bonusTickets,
      isProActive,
      isAdmin,
      creatorCredits,
      totalWins,
      joinedCount,
      createdGiveaways,
      toasts,
      showToast,
      dismissToast,
      isWheelOpen,
      openWheelModal,
      closeWheelModal,
      paymentModal,
      openPaymentModal,
      closePaymentModal,
      isAdminModalOpen,
      openAdminModal,
      closeAdminModal,
      isSupportModalOpen,
      openSupportModal,
      closeSupportModal,
      refreshUserProfile,
      refreshGiveaways,
      uploadCoverImage,
      requestJoinChallenge,
      joinGiveaway,
      getShareLink,
      getReferralLink,
      copyLink,
      copyReferralLink,
      shareGiveawayReferral,
      createGiveaway,
      publishGiveawayToChannel,
      extendGiveaway,
      finishGiveaway,
      rerollWinner,
      deleteGiveaway,
      fetchParticipants,
      isOwnerOf,
    }),
    [
      user,
      initData,
      isTelegram,
      isBackendSynced,
      isAuthLoading,
      isLoadingGiveaways,
      loadError,
      giveaways,
      activeTab,
      setActiveTab,
      giveawayFilter,
      selectedGiveawayId,
      selectedGiveaway,
      openGiveaway,
      closeGiveaway,
      totalTickets,
      bonusTickets,
      isProActive,
      isAdmin,
      creatorCredits,
      totalWins,
      joinedCount,
      createdGiveaways,
      toasts,
      showToast,
      dismissToast,
      isWheelOpen,
      openWheelModal,
      closeWheelModal,
      paymentModal,
      openPaymentModal,
      closePaymentModal,
      isAdminModalOpen,
      openAdminModal,
      closeAdminModal,
      isSupportModalOpen,
      openSupportModal,
      closeSupportModal,
      refreshUserProfile,
      refreshGiveaways,
      uploadCoverImage,
      requestJoinChallenge,
      joinGiveaway,
      getShareLink,
      getReferralLink,
      copyLink,
      copyReferralLink,
      shareGiveawayReferral,
      createGiveaway,
      publishGiveawayToChannel,
      extendGiveaway,
      finishGiveaway,
      rerollWinner,
      deleteGiveaway,
      fetchParticipants,
      isOwnerOf,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
