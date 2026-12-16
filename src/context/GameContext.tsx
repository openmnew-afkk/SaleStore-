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
  createDefaultGuestEnvelope,
  loadFromTelegramCloud,
  syncGameWithBackend,
  writeToTelegramCloud,
} from '../lib/saveManager';
import {
  getTelegramInitData,
  getTelegramUnsafeUser,
  hapticImpact,
  hapticNotification,
  hapticSelection,
  initTelegramGameApp,
  isTelegramEnvironment,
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
    }),
    [
      cloudSource,
      dbSchemaPending,
      initData,
      isLoading,
      isTelegram,
      lastSavedAt,
      nextLifeCountdown,
      profile,
      rooms,
      selectActiveRoom,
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
