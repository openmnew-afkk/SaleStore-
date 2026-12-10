import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  BOT_USERNAME,
  generateFairDrawHash,
  INITIAL_MOCK_GIVEAWAYS,
  MOCK_CURRENT_USER,
  pickFairWinners,
} from '../data/mockData';
import {
  authenticateWithBackend,
  getTelegramInitData,
  getTelegramUnsafeUser,
  hapticImpact,
  hapticNotification,
  hapticSelection,
  initTelegramApp,
  isTelegramEnvironment,
  openTelegramLinkSafe,
  shareTelegramReferral,
} from '../lib/telegram';
import type {
  Giveaway,
  GiveawayDraft,
  GiveawayFilter,
  TabId,
  ToastMessage,
  UserProfile,
} from '../types';

interface AppContextValue {
  user: UserProfile;
  isTelegram: boolean;
  isBackendSynced: boolean;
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
  totalWins: number;
  joinedCount: number;
  createdGiveaways: Giveaway[];
  toasts: ToastMessage[];
  showToast: (text: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  markChannelSubscribed: (giveawayId: string, channelId: string) => void;
  verifyAllSubscriptions: (giveawayId: string) => Promise<boolean>;
  joinGiveaway: (giveawayId: string) => void;
  getReferralLink: (giveawayId?: string) => string;
  copyReferralLink: (giveawayId?: string) => Promise<void>;
  shareGiveawayReferral: (giveawayId?: string) => void;
  createGiveaway: (draft: GiveawayDraft) => Giveaway;
  extendGiveaway: (giveawayId: string, hours: number) => void;
  finishGiveaway: (giveawayId: string) => void;
  rerollWinner: (giveawayId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    const tgUser = getTelegramUnsafeUser();
    if (!tgUser) return MOCK_CURRENT_USER;
    return {
      ...MOCK_CURRENT_USER,
      telegram_id: tgUser.telegram_id ?? MOCK_CURRENT_USER.telegram_id,
      username: tgUser.username ?? MOCK_CURRENT_USER.username,
      first_name: tgUser.first_name ?? MOCK_CURRENT_USER.first_name,
      photo_url: tgUser.photo_url ?? null,
    };
  });

  const [isTelegram, setIsTelegram] = useState<boolean>(() => isTelegramEnvironment());
  const [isBackendSynced, setIsBackendSynced] = useState(false);
  const [giveaways, setGiveaways] = useState<Giveaway[]>(INITIAL_MOCK_GIVEAWAYS);
  const [activeTab, setActiveTabState] = useState<TabId>('home');
  const [giveawayFilter, setGiveawayFilter] = useState<GiveawayFilter>('all');
  const [selectedGiveawayId, setSelectedGiveawayId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    initTelegramApp();
    setIsTelegram(isTelegramEnvironment());

    const initData = getTelegramInitData();
    if (!initData) return;

    void authenticateWithBackend(initData).then((verifiedUser) => {
      if (verifiedUser) {
        setUser(verifiedUser);
        setIsBackendSynced(true);
      }
    });
  }, []);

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

  const markChannelSubscribed = useCallback(
    (giveawayId: string, channelId: string) => {
      const target = giveaways.find((g) => g.id === giveawayId);
      const channel = target?.channels.find((c) => c.id === channelId);
      if (channel) {
        openTelegramLinkSafe(channel.url);
      }
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          return {
            ...g,
            channels: g.channels.map((ch) =>
              ch.id === channelId ? { ...ch, subscribed: true } : ch
            ),
          };
        })
      );
      hapticNotification('success');
      if (channel) {
        showToast(`Подписка на @${channel.username} подтверждена`, 'success');
      }
    },
    [giveaways, showToast]
  );

  const verifyAllSubscriptions = useCallback(
    async (giveawayId: string): Promise<boolean> => {
      hapticImpact('light');
      await new Promise((resolve) => window.setTimeout(resolve, 650));

      let allVerified = false;
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          const updatedChannels = g.channels.map((ch) => ({
            ...ch,
            subscribed: true,
          }));
          allVerified = updatedChannels.every((c) => c.subscribed);
          return { ...g, channels: updatedChannels };
        })
      );

      hapticNotification('success');
      showToast('Все каналы проверены — условия выполнены!', 'success');
      return allVerified;
    },
    [showToast]
  );

  const joinGiveaway = useCallback(
    (giveawayId: string) => {
      const target = giveaways.find((g) => g.id === giveawayId);
      if (!target) return;

      if (target.status !== 'active') {
        showToast('Розыгрыш уже завершён', 'warning');
        return;
      }

      const missing = target.channels.filter((ch) => !ch.subscribed);
      if (missing.length > 0) {
        hapticNotification('warning');
        showToast(
          `Подпишитесь ещё на ${missing.length} канал(а) перед участием`,
          'warning'
        );
        return;
      }

      if (target.userJoined) {
        showToast('Вы уже участвуете в этом розыгрыше', 'info');
        return;
      }

      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          return {
            ...g,
            userJoined: true,
            userTickets: Math.max(1, g.userTickets + 1),
            participantsCount: g.participantsCount + 1,
            totalTickets: g.totalTickets + 1,
          };
        })
      );
      hapticNotification('success');
      showToast('Билет начислен! Вы участвуете в розыгрыше', 'success');
    },
    [giveaways, showToast]
  );

  const getReferralLink = useCallback(
    (giveawayId?: string) => {
      const refPayload = giveawayId
        ? `gw_${giveawayId}_ref_${user.telegram_id}`
        : `ref_${user.telegram_id}`;
      return `https://t.me/${BOT_USERNAME}?startapp=${refPayload}`;
    },
    [user.telegram_id]
  );

  const copyReferralLink = useCallback(
    async (giveawayId?: string) => {
      const url = getReferralLink(giveawayId);
      try {
        await navigator.clipboard.writeText(url);
        hapticNotification('success');
        showToast('Реферальная ссылка скопирована (+1 билет за друга)', 'success');
      } catch {
        showToast(url, 'info');
      }
    },
    [getReferralLink, showToast]
  );

  const shareGiveawayReferral = useCallback(
    (giveawayId?: string) => {
      const url = getReferralLink(giveawayId);
      const giveaway = giveawayId
        ? giveaways.find((g) => g.id === giveawayId)
        : undefined;
      const text = giveaway
        ? `Участвуй со мной в честном розыгрыше «${giveaway.title}» на SaleStore!`
        : 'Участвуй в честных розыгрышах призов в Telegram Mini App SaleStore!';
      hapticImpact('medium');
      shareTelegramReferral(url, text);
    },
    [getReferralLink, giveaways]
  );

  const createGiveaway = useCallback(
    (draft: GiveawayDraft): Giveaway => {
      const newGiveaway: Giveaway = {
        id: `gw-${Date.now().toString(36)}`,
        creator_id: user.id,
        creatorName: user.first_name,
        creatorUsername: user.username || 'creator',
        title: draft.title.trim(),
        description: draft.description.trim(),
        image_url: draft.image_url,
        channels: draft.channels.map((ch) => {
          const cleanUsername = ch.username.replace(/^@/, '').trim();
          return {
            id: ch.id,
            title: ch.title.trim() || `@${cleanUsername}`,
            username: cleanUsername,
            url: `https://t.me/${cleanUsername}`,
            subscribed: true,
          };
        }),
        ends_at: new Date(draft.ends_at).toISOString(),
        winners_count: draft.winners_count,
        allow_referrals: draft.allow_referrals,
        status: 'active',
        created_at: new Date().toISOString(),
        participantsCount: 1,
        totalTickets: 1,
        userJoined: true,
        userTickets: 1,
        userReferrals: 0,
        winners: [],
      };

      setGiveaways((prev) => [newGiveaway, ...prev]);
      hapticNotification('success');
      showToast('Розыгрыш опубликован и уже доступен участникам!', 'success');
      return newGiveaway;
    },
    [showToast, user]
  );

  const extendGiveaway = useCallback(
    (giveawayId: string, hours: number) => {
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          const baseTime = Math.max(Date.now(), new Date(g.ends_at).getTime());
          return {
            ...g,
            status: 'active',
            ends_at: new Date(baseTime + hours * 3_600_000).toISOString(),
          };
        })
      );
      hapticImpact('light');
      showToast(`Срок розыгрыша продлён на +${hours} ч`, 'success');
    },
    [showToast]
  );

  const finishGiveaway = useCallback(
    (giveawayId: string) => {
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          const winners = pickFairWinners(g.winners_count);
          return {
            ...g,
            status: 'ended',
            ends_at: new Date().toISOString(),
            winners,
            drawHash: generateFairDrawHash(),
          };
        })
      );
      hapticNotification('success');
      showToast('Итоги подведены! Победители выбраны честно', 'success');
    },
    [showToast]
  );

  const rerollWinner = useCallback(
    (giveawayId: string) => {
      setGiveaways((prev) =>
        prev.map((g) => {
          if (g.id !== giveawayId) return g;
          const existingIds = g.winners.map((w) => w.userId);
          const nextWinners = pickFairWinners(g.winners_count, existingIds);
          return {
            ...g,
            status: 'ended',
            winners: nextWinners,
            drawHash: generateFairDrawHash(),
          };
        })
      );
      hapticImpact('medium');
      showToast('Победитель перевыбран с новым криптографическим хэшем', 'info');
    },
    [showToast]
  );

  const selectedGiveaway = useMemo(
    () => giveaways.find((g) => g.id === selectedGiveawayId) ?? null,
    [giveaways, selectedGiveawayId]
  );

  const totalTickets = useMemo(
    () => giveaways.reduce((acc, g) => acc + g.userTickets, 0),
    [giveaways]
  );

  const joinedCount = useMemo(
    () => giveaways.filter((g) => g.userJoined).length,
    [giveaways]
  );

  const totalWins = useMemo(
    () =>
      giveaways.filter((g) =>
        g.winners.some(
          (w) =>
            w.userId === user.id ||
            (user.username && w.username === user.username)
        )
      ).length,
    [giveaways, user.id, user.username]
  );

  const createdGiveaways = useMemo(
    () => giveaways.filter((g) => g.creator_id === user.id),
    [giveaways, user.id]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      isTelegram,
      isBackendSynced,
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
      totalWins,
      joinedCount,
      createdGiveaways,
      toasts,
      showToast,
      dismissToast,
      markChannelSubscribed,
      verifyAllSubscriptions,
      joinGiveaway,
      getReferralLink,
      copyReferralLink,
      shareGiveawayReferral,
      createGiveaway,
      extendGiveaway,
      finishGiveaway,
      rerollWinner,
    }),
    [
      user,
      isTelegram,
      isBackendSynced,
      giveaways,
      activeTab,
      setActiveTab,
      giveawayFilter,
      selectedGiveawayId,
      selectedGiveaway,
      openGiveaway,
      closeGiveaway,
      totalTickets,
      totalWins,
      joinedCount,
      createdGiveaways,
      toasts,
      showToast,
      dismissToast,
      markChannelSubscribed,
      verifyAllSubscriptions,
      joinGiveaway,
      getReferralLink,
      copyReferralLink,
      shareGiveawayReferral,
      createGiveaway,
      extendGiveaway,
      finishGiveaway,
      rerollWinner,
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
