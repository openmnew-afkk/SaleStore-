import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  authenticateGameBackend,
  buyCoinShopItemOnBackend,
  claimStarsPurchaseOnBackend,
  completeLevelOnBackend,
  createDefaultGuestEnvelope,
  createStarsInvoiceOnBackend,
  loadFromTelegramCloud,
  renovateSlotOnBackend,
  startLevelOnBackend,
  syncGameWithBackend,
  useBoosterOnBackend,
  writeToTelegramCloud,
} from '../lib/saveManager';
import type { InGameBoosterType } from '../data/levels';
import { getShopItemById } from '../data/shop';
import {
  getTelegramInitData,
  getTelegramUnsafeUser,
  hapticImpact,
  hapticNotification,
  hapticSelection,
  initTelegramGameApp,
  isTelegramEnvironment,
  openTelegramInvoice,
} from '../lib/telegram';
import type {
  CloudSaveEnvelope,
  CloudStorageSource,
  GameProfile,
  GameSettings,
  PlayerUser,
  RoomStateRecord,
  SyncStatus,
} from '../types/game';

const MAX_LIVES = 5;
const LIFE_REGEN_MS = 20 * 60 * 1000;

interface GameContextValue {
  user: PlayerUser | null;
  profile: GameProfile;
  rooms: RoomStateRecord[];
  isTelegram: boolean;
  isLoading: boolean;
  syncStatus: SyncStatus;
  cloudSource: CloudStorageSource;
  dbSchemaPending: boolean;
  lastSavedAt: string | null;
  nextLifeCountdown: string | null;
  initData: string;
  updateSettings: (patch: Partial<GameSettings>) => Promise<void>;
  selectActiveRoom: (roomId: string) => Promise<void>;
  syncNow: () => Promise<void>;
  startLevel: (levelNumber: number) => Promise<{ ok: boolean; error?: string }>;
  completeLevel: (payload: {
    levelNumber: number;
    won: boolean;
    movesLeft: number;
    score: number;
  }) => Promise<{ starsEarned: number; coinsEarned: number }>;
  consumeBooster: (booster: InGameBoosterType) => Promise<boolean>;
  renovateSlot: (payload: {
    roomId: string;
    slotId: string;
    styleId: string;
    costStars: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  buyShopItem: (itemId: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  grantReward: (reward: {
    coins?: number;
    stars?: number;
    refillLives?: boolean;
    hammer?: number;
    glove?: number;
    shuffle?: number;
  }) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [initData, setInitData] = useState<string>(() => getTelegramInitData());
  const [isTelegram, setIsTelegram] = useState<boolean>(() =>
    isTelegramEnvironment()
  );

  const [user, setUser] = useState<PlayerUser | null>(() => {
    const unsafe = getTelegramUnsafeUser();
    if (!unsafe?.telegram_id) return null;
    return {
      id: '',
      telegram_id: unsafe.telegram_id,
      username: unsafe.username ?? null,
      first_name: unsafe.first_name || 'Игрок',
      photo_url: unsafe.photo_url ?? null,
      role: 'participant',
      created_at: new Date().toISOString(),
    };
  });

  const initialEnvelope = useMemo(
    () => createDefaultGuestEnvelope(getTelegramUnsafeUser()),
    []
  );
  const [profile, setProfile] = useState<GameProfile>(initialEnvelope.profile);
  const [rooms, setRooms] = useState<RoomStateRecord[]>(initialEnvelope.rooms);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('initializing');
  const [cloudSource, setCloudSource] = useState<CloudStorageSource>(
    isTelegramEnvironment() ? 'telegram_cloud' : 'local_fallback'
  );
  const [dbSchemaPending, setDbSchemaPending] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [tickNow, setTickNow] = useState(() => Date.now());

  useEffect(() => {
    initTelegramGameApp();
    setIsTelegram(isTelegramEnvironment());
    const rawInit = getTelegramInitData();
    setInitData(rawInit);

    let cancelled = false;

    async function bootstrap() {
      // 1. Instant load from Telegram.WebApp.CloudStorage (or localStorage fallback)
      const cloudRes = await loadFromTelegramCloud();
      if (!cancelled) {
        setCloudSource(cloudRes.source);
        if (cloudRes.envelope) {
          setProfile(cloudRes.envelope.profile);
          setRooms(cloudRes.envelope.rooms);
          setLastSavedAt(cloudRes.envelope.savedAt);
        }
      }

      // 2. Authenticate & reconcile with Supabase via Vercel /api/auth
      if (rawInit) {
        try {
          const authRes = await authenticateGameBackend(rawInit);
          if (!cancelled && authRes.ok) {
            setUser(authRes.user);
            setDbSchemaPending(Boolean(authRes.dbSchemaPending));

            // Pick freshest settings if local CloudStorage has newer save_version while schema pending
            const useCloudOverrides =
              Boolean(authRes.dbSchemaPending) &&
              Boolean(cloudRes.envelope) &&
              cloudRes.envelope!.profile.save_version >
                authRes.profile.save_version;

            const resolvedProfile = useCloudOverrides
              ? {
                  ...authRes.profile,
                  settings_json: cloudRes.envelope!.profile.settings_json,
                  active_room_id: cloudRes.envelope!.profile.active_room_id,
                  save_version: cloudRes.envelope!.profile.save_version,
                }
              : authRes.profile;
            const resolvedRooms = useCloudOverrides
              ? cloudRes.envelope!.rooms
              : authRes.rooms;

            setProfile(resolvedProfile);
            setRooms(resolvedRooms);

            const nowIso = new Date().toISOString();
            const envelope: CloudSaveEnvelope = {
              version: resolvedProfile.save_version,
              savedAt: nowIso,
              telegramId: authRes.user.telegram_id,
              profile: resolvedProfile,
              rooms: resolvedRooms,
            };
            const writtenSource = await writeToTelegramCloud(envelope);
            if (!cancelled) {
              setCloudSource(writtenSource);
              setLastSavedAt(nowIso);
              setSyncStatus(
                authRes.dbSchemaPending ? 'cloud_only' : 'synced'
              );
            }
          }
        } catch {
          if (!cancelled) {
            setSyncStatus('cloud_only');
          }
        }
      } else {
        if (!cancelled) {
          setSyncStatus('cloud_only');
        }
      }

      if (!cancelled) {
        setIsLoading(false);
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTickNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const nextLifeCountdown = useMemo(() => {
    if (profile.lives >= MAX_LIVES) return null;
    const updatedMs = new Date(profile.lives_updated_at).getTime();
    if (!Number.isFinite(updatedMs)) return null;
    const elapsed = Math.max(0, tickNow - updatedMs);
    const remaining = LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS);
    return formatCountdown(remaining);
  }, [profile.lives, profile.lives_updated_at, tickNow]);

  const persistEnvelope = useCallback(
    async (nextProfile: GameProfile, nextRooms: RoomStateRecord[]) => {
      const nowIso = new Date().toISOString();
      const envelope: CloudSaveEnvelope = {
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: user?.telegram_id ?? null,
        profile: nextProfile,
        rooms: nextRooms,
      };

      setSyncStatus('syncing');
      const writtenSource = await writeToTelegramCloud(envelope);
      setCloudSource(writtenSource);
      setLastSavedAt(nowIso);

      const activeInit = initData || getTelegramInitData();
      if (!activeInit) {
        setSyncStatus('cloud_only');
        return;
      }

      try {
        const res = await syncGameWithBackend(activeInit, 'save', envelope);
        setUser(res.user);
        setProfile(res.profile);
        setRooms(res.rooms);
        setDbSchemaPending(Boolean(res.dbSchemaPending));

        await writeToTelegramCloud({
          version: res.profile.save_version,
          savedAt: new Date().toISOString(),
          telegramId: res.user.telegram_id,
          profile: res.profile,
          rooms: res.rooms,
        });

        setSyncStatus(res.dbSchemaPending ? 'cloud_only' : 'synced');
      } catch {
        setSyncStatus('cloud_only');
      }
    },
    [initData, user?.telegram_id]
  );

  const updateSettings = useCallback(
    async (patch: Partial<GameSettings>) => {
      const nextSettings: GameSettings = {
        ...profile.settings_json,
        ...patch,
      };
      hapticSelection(nextSettings.haptics);

      const nextProfile: GameProfile = {
        ...profile,
        settings_json: nextSettings,
        save_version: profile.save_version + 1,
        updated_at: new Date().toISOString(),
      };
      setProfile(nextProfile);
      await persistEnvelope(nextProfile, rooms);
    },
    [persistEnvelope, profile, rooms]
  );

  const selectActiveRoom = useCallback(
    async (roomId: string) => {
      const target = rooms.find((r) => r.room_id === roomId);
      if (!target?.unlocked) {
        hapticNotification('warning', profile.settings_json.haptics);
        return;
      }
      hapticImpact('light', profile.settings_json.haptics);
      const nextProfile: GameProfile = {
        ...profile,
        active_room_id: roomId,
        save_version: profile.save_version + 1,
        updated_at: new Date().toISOString(),
      };
      setProfile(nextProfile);
      await persistEnvelope(nextProfile, rooms);
    },
    [persistEnvelope, profile, rooms]
  );

  const syncNow = useCallback(async () => {
    hapticImpact('light', profile.settings_json.haptics);
    await persistEnvelope(
      {
        ...profile,
        save_version: profile.save_version + 1,
        updated_at: new Date().toISOString(),
      },
      rooms
    );
    hapticNotification('success', profile.settings_json.haptics);
  }, [persistEnvelope, profile, rooms]);

  const applyServerLevelResult = useCallback(
    async (
      nextUser: PlayerUser,
      nextProfile: GameProfile,
      nextRooms: RoomStateRecord[],
      schemaPending?: boolean
    ) => {
      setUser(nextUser);
      setProfile(nextProfile);
      setRooms(nextRooms);
      setDbSchemaPending(Boolean(schemaPending));
      const nowIso = new Date().toISOString();
      const source = await writeToTelegramCloud({
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: nextUser.telegram_id,
        profile: nextProfile,
        rooms: nextRooms,
      });
      setCloudSource(source);
      setLastSavedAt(nowIso);
      setSyncStatus(schemaPending ? 'cloud_only' : 'synced');
    },
    []
  );

  const startLevel = useCallback(
    async (levelNumber: number): Promise<{ ok: boolean; error?: string }> => {
      const isAdmin = user?.role === 'admin';
      const activeInit = initData || getTelegramInitData();

      if (activeInit) {
        try {
          setSyncStatus('syncing');
          const res = await startLevelOnBackend(activeInit, levelNumber);
          await applyServerLevelResult(
            res.user,
            res.profile,
            res.rooms,
            res.dbSchemaPending
          );
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'Не удалось запустить уровень';
          setSyncStatus('cloud_only');
          if (msg.includes('Недостаточно жизней')) {
            hapticNotification('warning', profile.settings_json.haptics);
            return { ok: false, error: msg };
          }
        }
      }

      if (profile.lives <= 0 && !isAdmin) {
        hapticNotification('warning', profile.settings_json.haptics);
        return {
          ok: false,
          error: 'Жизни закончились! Подождите восстановления.',
        };
      }

      return { ok: true };
    },
    [
      applyServerLevelResult,
      initData,
      profile.lives,
      profile.settings_json.haptics,
      user?.role,
    ]
  );

  const completeLevel = useCallback(
    async (payload: {
      levelNumber: number;
      won: boolean;
      movesLeft: number;
      score: number;
    }): Promise<{ starsEarned: number; coinsEarned: number }> => {
      const activeInit = initData || getTelegramInitData();

      if (activeInit) {
        try {
          setSyncStatus('syncing');
          const res = await completeLevelOnBackend(activeInit, payload);
          await applyServerLevelResult(
            res.user,
            res.profile,
            res.rooms,
            res.dbSchemaPending
          );
          return {
            starsEarned: res.reward?.stars ?? 0,
            coinsEarned: res.reward?.coins ?? 0,
          };
        } catch {
          setSyncStatus('cloud_only');
        }
      }

      // Offline / browser preview fallback
      const nowIso = new Date().toISOString();
      const isAdmin = user?.role === 'admin';
      let starsEarned = 0;
      let coinsEarned = 0;
      let nextProfile: GameProfile;

      if (payload.won) {
        const safeLevel = Math.max(1, Math.trunc(payload.levelNumber));
        const safeMovesLeft = Math.max(0, Math.min(30, Math.trunc(payload.movesLeft)));
        const isSuperBoss = safeLevel >= 40 && safeLevel % 10 === 0;
        const isHard =
          (safeLevel % 10 === 0 && safeLevel < 40) ||
          (safeLevel >= 35 && safeLevel % 10 === 5);
        starsEarned = isSuperBoss ? 3 : isHard ? 2 : 1;
        coinsEarned = isSuperBoss
          ? Math.min(340, 160 + Math.min(15, safeMovesLeft) * 8)
          : isHard
          ? Math.min(240, 95 + Math.min(15, safeMovesLeft) * 7)
          : Math.min(160, 45 + Math.min(15, safeMovesLeft) * 5);
        const nextLevel =
          payload.levelNumber === profile.current_level
            ? profile.current_level + 1
            : profile.current_level;
        nextProfile = {
          ...profile,
          current_level: nextLevel,
          stars: profile.stars + starsEarned,
          coins: profile.coins + coinsEarned,
          save_version: profile.save_version + 1,
          updated_at: nowIso,
        };
      } else {
        const nextLives = isAdmin
          ? profile.lives
          : Math.max(0, profile.lives - 1);
        const nextLivesUpdatedAt =
          !isAdmin && profile.lives >= MAX_LIVES && nextLives < MAX_LIVES
            ? nowIso
            : profile.lives_updated_at;
        nextProfile = {
          ...profile,
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          save_version: profile.save_version + 1,
          updated_at: nowIso,
        };
      }

      setProfile(nextProfile);
      const source = await writeToTelegramCloud({
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: user?.telegram_id ?? null,
        profile: nextProfile,
        rooms,
      });
      setCloudSource(source);
      setLastSavedAt(nowIso);
      return { starsEarned, coinsEarned };
    },
    [
      applyServerLevelResult,
      initData,
      profile,
      rooms,
      user?.role,
      user?.telegram_id,
    ]
  );

  const consumeBooster = useCallback(
    async (booster: InGameBoosterType): Promise<boolean> => {
      const current = profile.boosters_json[booster] ?? 0;
      const isAdmin = user?.role === 'admin';
      if (current <= 0 && !isAdmin) {
        return false;
      }

      const activeInit = initData || getTelegramInitData();
      if (activeInit) {
        try {
          const res = await useBoosterOnBackend(activeInit, booster);
          await applyServerLevelResult(
            res.user,
            res.profile,
            res.rooms,
            res.dbSchemaPending
          );
          return true;
        } catch {
          // Fall through to local update if network blips
        }
      }

      const nowIso = new Date().toISOString();
      const nextProfile: GameProfile = {
        ...profile,
        boosters_json: {
          ...profile.boosters_json,
          [booster]: current > 0 ? current - 1 : 0,
        },
        save_version: profile.save_version + 1,
        updated_at: nowIso,
      };
      setProfile(nextProfile);
      await writeToTelegramCloud({
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: user?.telegram_id ?? null,
        profile: nextProfile,
        rooms,
      });
      return true;
    },
    [
      applyServerLevelResult,
      initData,
      profile,
      rooms,
      user?.role,
      user?.telegram_id,
    ]
  );

  const renovateSlot = useCallback(
    async (payload: {
      roomId: string;
      slotId: string;
      styleId: string;
      costStars: number;
    }): Promise<{ ok: boolean; error?: string }> => {
      const isAdmin = user?.role === 'admin';
      const activeInit = initData || getTelegramInitData();

      if (activeInit) {
        try {
          setSyncStatus('syncing');
          const res = await renovateSlotOnBackend(activeInit, payload);
          await applyServerLevelResult(
            res.user,
            res.profile,
            res.rooms,
            res.dbSchemaPending
          );
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'Не удалось выполнить ремонт';
          setSyncStatus('cloud_only');
          if (msg.includes('Недостаточно') || msg.includes('открыта')) {
            hapticNotification('warning', profile.settings_json.haptics);
            return { ok: false, error: msg };
          }
        }
      }

      const roomIdx = rooms.findIndex((r) => r.room_id === payload.roomId);
      const room = rooms[roomIdx];
      if (!room || !room.unlocked) {
        return { ok: false, error: 'Комната ещё не открыта' };
      }

      const existingSlots = room.slots_json || {};
      const existingSlot = existingSlots[payload.slotId] || {
        activeStyle: null,
        unlockedStyles: [],
      };
      const alreadyUnlocked = existingSlot.unlockedStyles.includes(
        payload.styleId
      );
      const requiredStars = alreadyUnlocked ? 0 : Math.max(1, payload.costStars);

      if (profile.stars < requiredStars && !isAdmin) {
        hapticNotification('warning', profile.settings_json.haptics);
        return {
          ok: false,
          error: `Недостаточно звёзд! Нужно ещё ${requiredStars - profile.stars} ⭐`,
        };
      }

      const nowIso = new Date().toISOString();
      const nextStars = profile.stars - Math.min(profile.stars, requiredStars);
      const nextSlots = {
        ...existingSlots,
        [payload.slotId]: {
          activeStyle: payload.styleId,
          unlockedStyles: alreadyUnlocked
            ? existingSlot.unlockedStyles
            : [...existingSlot.unlockedStyles, payload.styleId],
        },
      };
      const completedZones = Object.keys(nextSlots).filter((k) =>
        Boolean(nextSlots[k]?.activeStyle)
      ).length;
      const roomCompleted = completedZones >= 7;

      const nextRooms = rooms.map((r, idx) =>
        idx === roomIdx
          ? {
              ...r,
              completed: roomCompleted,
              slots_json: nextSlots,
              updated_at: nowIso,
            }
          : r
      );

      if (roomCompleted) {
        const nextRoomMap: Record<string, string> = {
          living_room: 'bedroom',
          bedroom: 'conservatory',
        };
        const unlockId = nextRoomMap[payload.roomId];
        if (unlockId) {
          const uIdx = nextRooms.findIndex((r) => r.room_id === unlockId);
          if (uIdx >= 0) {
            nextRooms[uIdx] = {
              ...nextRooms[uIdx],
              unlocked: true,
              updated_at: nowIso,
            };
          }
        }
      }

      const nextProfile: GameProfile = {
        ...profile,
        stars: nextStars,
        save_version: profile.save_version + 1,
        updated_at: nowIso,
      };

      setProfile(nextProfile);
      setRooms(nextRooms);
      const source = await writeToTelegramCloud({
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: user?.telegram_id ?? null,
        profile: nextProfile,
        rooms: nextRooms,
      });
      setCloudSource(source);
      setLastSavedAt(nowIso);
      return { ok: true };
    },
    [
      applyServerLevelResult,
      initData,
      profile,
      rooms,
      user?.role,
      user?.telegram_id,
    ]
  );

  const buyShopItem = useCallback(
    async (
      itemId: string
    ): Promise<{ ok: boolean; message?: string; error?: string }> => {
      const item = getShopItemById(itemId);
      if (!item) {
        return { ok: false, error: 'Товар не найден' };
      }

      const isAdmin = user?.role === 'admin';
      const activeInit = initData || getTelegramInitData();

      if (item.currency === 'stars') {
        if (!activeInit) {
          return {
            ok: false,
            error: 'Покупка за Telegram Stars доступна внутри Telegram Mini App',
          };
        }
        try {
          setSyncStatus('syncing');
          const { invoiceUrl } = await createStarsInvoiceOnBackend(
            activeInit,
            itemId
          );
          const status = await openTelegramInvoice(invoiceUrl);
          if (status === 'paid') {
            const res = await claimStarsPurchaseOnBackend(activeInit, itemId);
            await applyServerLevelResult(
              res.user,
              res.profile,
              res.rooms,
              res.dbSchemaPending
            );
            hapticNotification('success', profile.settings_json.haptics);
            return { ok: true, message: `${item.title} зачислен!` };
          }
          setSyncStatus(dbSchemaPending ? 'cloud_only' : 'synced');
          if (status === 'unsupported') {
            return {
              ok: false,
              error: 'Откройте игру в мобильном или десктопном Telegram для оплаты Stars',
            };
          }
          return {
            ok: false,
            error: status === 'failed' ? 'Платёж не прошёл' : 'Оплата отменена',
          };
        } catch (err) {
          setSyncStatus('cloud_only');
          return {
            ok: false,
            error:
              err instanceof Error ? err.message : 'Ошибка оплаты Telegram Stars',
          };
        }
      }

      // Coin purchase flow
      const priceCoins = item.priceCoins || 0;
      if (profile.coins < priceCoins && !isAdmin) {
        hapticNotification('warning', profile.settings_json.haptics);
        return {
          ok: false,
          error: `Недостаточно монет! Нужно ${priceCoins}, у вас ${profile.coins}.`,
        };
      }
      if (item.rewards.refillLives && profile.lives >= MAX_LIVES && !isAdmin) {
        return {
          ok: false,
          error: 'У вас уже полный запас жизней (5/5)!',
        };
      }

      if (activeInit) {
        try {
          setSyncStatus('syncing');
          const res = await buyCoinShopItemOnBackend(activeInit, itemId);
          await applyServerLevelResult(
            res.user,
            res.profile,
            res.rooms,
            res.dbSchemaPending
          );
          hapticNotification('success', profile.settings_json.haptics);
          return { ok: true, message: `${item.title} получен!` };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Ошибка покупки';
          setSyncStatus('cloud_only');
          if (msg.includes('Недостаточно') || msg.includes('полный запас')) {
            hapticNotification('warning', profile.settings_json.haptics);
            return { ok: false, error: msg };
          }
        }
      }

      // Offline / browser preview fallback
      const nowIso = new Date().toISOString();
      const nextCoins = isAdmin
        ? profile.coins + (item.rewards.coins || 0)
        : Math.max(0, profile.coins - priceCoins + (item.rewards.coins || 0));
      const nextProfile: GameProfile = {
        ...profile,
        coins: nextCoins,
        stars: profile.stars + (item.rewards.stars || 0),
        lives: item.rewards.refillLives ? MAX_LIVES : profile.lives,
        lives_updated_at: item.rewards.refillLives
          ? nowIso
          : profile.lives_updated_at,
        boosters_json: {
          hammer:
            (profile.boosters_json.hammer ?? 0) + (item.rewards.hammer || 0),
          glove:
            (profile.boosters_json.glove ?? 0) + (item.rewards.glove || 0),
          shuffle:
            (profile.boosters_json.shuffle ?? 0) + (item.rewards.shuffle || 0),
        },
        save_version: profile.save_version + 1,
        updated_at: nowIso,
      };
      setProfile(nextProfile);
      const source = await writeToTelegramCloud({
        version: nextProfile.save_version,
        savedAt: nowIso,
        telegramId: user?.telegram_id ?? null,
        profile: nextProfile,
        rooms,
      });
      setCloudSource(source);
      setLastSavedAt(nowIso);
      hapticNotification('success', profile.settings_json.haptics);
      return { ok: true, message: `${item.title} получен!` };
    },
    [
      applyServerLevelResult,
      dbSchemaPending,
      initData,
      profile,
      rooms,
      user?.role,
      user?.telegram_id,
    ]
  );

  const grantReward = useCallback(
    (reward: {
      coins?: number;
      stars?: number;
      refillLives?: boolean;
      hammer?: number;
      glove?: number;
      shuffle?: number;
    }) => {
      const nowIso = new Date().toISOString();
      setProfile((prev) => {
        const next: GameProfile = {
          ...prev,
          coins: prev.coins + (reward.coins || 0),
          stars: prev.stars + (reward.stars || 0),
          lives: reward.refillLives ? MAX_LIVES : prev.lives,
          lives_updated_at: reward.refillLives ? nowIso : prev.lives_updated_at,
          boosters_json: {
            hammer: (prev.boosters_json.hammer ?? 0) + (reward.hammer || 0),
            glove: (prev.boosters_json.glove ?? 0) + (reward.glove || 0),
            shuffle: (prev.boosters_json.shuffle ?? 0) + (reward.shuffle || 0),
          },
          save_version: prev.save_version + 1,
          updated_at: nowIso,
        };
        const envelope: CloudSaveEnvelope = {
          version: next.save_version,
          savedAt: nowIso,
          telegramId: user?.telegram_id ?? null,
          profile: next,
          rooms,
        };
        void writeToTelegramCloud(envelope).then((source) => {
          setCloudSource(source);
          setLastSavedAt(nowIso);
        });
        if (initData && !dbSchemaPending) {
          void syncGameWithBackend(initData, 'save', envelope).catch(
            () => undefined
          );
        }
        return next;
      });
    },
    [dbSchemaPending, initData, rooms, user?.telegram_id]
  );

  const value = useMemo<GameContextValue>(
    () => ({
      user,
      profile,
      rooms,
      isTelegram,
      isLoading,
      syncStatus,
      cloudSource,
      dbSchemaPending,
      lastSavedAt,
      nextLifeCountdown,
      initData,
      updateSettings,
      selectActiveRoom,
      syncNow,
      startLevel,
      completeLevel,
      consumeBooster,
      renovateSlot,
      buyShopItem,
      grantReward,
    }),
    [
      buyShopItem,
      cloudSource,
      completeLevel,
      consumeBooster,
      dbSchemaPending,
      grantReward,
      initData,
      isLoading,
      isTelegram,
      lastSavedAt,
      nextLifeCountdown,
      profile,
      renovateSlot,
      rooms,
      selectActiveRoom,
      startLevel,
      syncNow,
      syncStatus,
      updateSettings,
      user,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return ctx;
}
