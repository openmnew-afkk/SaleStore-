import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeHeistSquadPower,
  getBuildingUpgradeCost,
  getGearUpgradeCost,
  getHeroEvolveCost,
  getHeroLevelCost,
  HEIST_DAILY_REWARDS,
  HEIST_HERO_ORDER,
  HEIST_LOCATIONS,
  JACKPOT_WHEEL_SEGMENTS,
  rollSlotOutcome,
} from '../data/heistData';
import { getHeistShopItemById } from '../data/heistShop';
import {
  getTelegramInitData,
  getTelegramUnsafeUser,
  hapticNotification,
  hapticSelection,
  initTelegramGameApp,
  isTelegramEnvironment,
  openTelegramInvoice,
  tgCloudGetItem,
  tgCloudSetItem,
} from '../lib/telegram';
import type { GameSettings, PlayerUser } from '../types/game';
import {
  createDefaultHeistState,
  type BetMultiplier,
  type HeistHeroId,
  type HeistSaveState,
  type SafePickResult,
  type SpinOutcome,
  type WheelSpinResult,
} from '../types/heist';

const LOCAL_HEIST_KEY = 'neon_heist_v1';
export const MAX_HEIST_ENERGY = 50;
const HEIST_ENERGY_REGEN_MS = 4 * 60 * 1000;

interface ServerProfile {
  user_id: string;
  telegram_id: number;
  current_level: number;
  stars: number; // Crystals 💎
  coins: number; // Gold 🪙
  lives: number; // Energy ⚡ (0..50 regen, overflow allowed)
  lives_updated_at: string;
  active_room_id: string;
  boosters_json: {
    hammer: number;
    glove: number;
    shuffle: number;
    heist?: HeistSaveState;
  };
  settings_json: GameSettings;
  save_version: number;
  updated_at: string;
}

interface HeistContextValue {
  user: PlayerUser | null;
  profile: ServerProfile;
  heist: HeistSaveState;
  squadPower: number;
  isTelegram: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'local';
  nextEnergyCountdown: string | null;
  feverActive: boolean;
  feverSecondsLeft: number;
  dailyReady: boolean;
  setBetMultiplier: (bet: BetMultiplier) => void;
  spinSlot: () => Promise<{ ok: boolean; outcome?: SpinOutcome; error?: string; lowEnergy?: boolean }>;
  spinJackpotWheel: (payCrystals: boolean) => Promise<{ ok: boolean; result?: WheelSpinResult; error?: string }>;
  pickSafe: (pickIndex: number) => Promise<{ ok: boolean; result?: SafePickResult; error?: string }>;
  upgradeBuilding: (buildingIndex: number) => Promise<{ ok: boolean; error?: string }>;
  levelUpHero: (heroId: HeistHeroId) => { ok: boolean; error?: string };
  evolveHero: (heroId: HeistHeroId) => { ok: boolean; error?: string };
  upgradeHeroGear: (heroId: HeistHeroId) => { ok: boolean; error?: string };
  completeRaid: (won: boolean) => Promise<{ gold: number; dust: number; crystals: number; shards: number }>;
  completeLocationBoss: (won: boolean) => Promise<{ gold: number; dust: number; crystals: number; energy: number; shardsEach: number } | null>;
  claimDailyReward: () => { ok: boolean; summary?: string };
  buyShopItem: (itemId: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  updateSettings: (patch: Partial<GameSettings>) => void;
  syncNow: () => Promise<void>;
}

const HeistContext = createContext<HeistContextValue | null>(null);

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildDefaultProfile(userId = 'guest-local', telegramId = 0): ServerProfile {
  const nowIso = new Date().toISOString();
  return {
    user_id: userId,
    telegram_id: telegramId,
    current_level: 1,
    stars: 250,
    coins: 1200,
    lives: MAX_HEIST_ENERGY,
    lives_updated_at: nowIso,
    active_room_id: 'living_room',
    boosters_json: { hammer: 2, glove: 2, shuffle: 2, heist: createDefaultHeistState() },
    settings_json: { sound: true, music: true, haptics: true },
    save_version: 1,
    updated_at: nowIso,
  };
}

function sanitizeHeist(raw: unknown): HeistSaveState {
  const def = createDefaultHeistState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<HeistSaveState>;
  const heroes = { ...def.heroes };
  if (obj.heroes && typeof obj.heroes === 'object') {
    for (const id of HEIST_HERO_ORDER) {
      const h = obj.heroes[id];
      if (h && typeof h === 'object') {
        heroes[id] = {
          level: Math.max(1, Number(h.level) || 1),
          stars: Math.max(1, Math.min(5, Number(h.stars) || 1)),
          shards: Math.max(0, Number(h.shards) || 0),
          gearLevel: Math.max(0, Math.min(20, Number(h.gearLevel) || 0)),
        };
      }
    }
  }
  const bLevels = Array.isArray(obj.buildingLevels)
    ? [0, 1, 2, 3, 4].map((i) => Math.max(0, Math.min(3, Number(obj.buildingLevels?.[i]) || 0)))
    : def.buildingLevels;
  const bet: BetMultiplier =
    obj.betMultiplier === 2 || obj.betMultiplier === 5 || obj.betMultiplier === 10
      ? obj.betMultiplier
      : 1;

  return {
    dust: Math.max(0, Math.round(Number(obj.dust) || def.dust)),
    fever: Math.max(0, Math.min(100, Number(obj.fever) || 0)),
    feverUntil: Math.max(0, Number(obj.feverUntil) || 0),
    vaultCoins: Math.max(0, Math.round(Number(obj.vaultCoins) || 0)),
    vaultCrystals: Math.max(0, Math.round(Number(obj.vaultCrystals) || 0)),
    vaultDust: Math.max(0, Math.round(Number(obj.vaultDust) || 0)),
    locationIndex: Math.max(0, Math.min(HEIST_LOCATIONS.length - 1, Math.trunc(Number(obj.locationIndex) || 0))),
    prestigeLevel: Math.max(0, Math.trunc(Number(obj.prestigeLevel) || 0)),
    buildingLevels: bLevels,
    bossDefeatedOnLocation: Boolean(obj.bossDefeatedOnLocation),
    heroes,
    totalSpins: Math.max(0, Math.trunc(Number(obj.totalSpins) || 0)),
    totalRaidsWon: Math.max(0, Math.trunc(Number(obj.totalRaidsWon) || 0)),
    jackpotsHit: Math.max(0, Math.trunc(Number(obj.jackpotsHit) || 0)),
    dailyLastClaimDate: typeof obj.dailyLastClaimDate === 'string' ? obj.dailyLastClaimDate : null,
    dailyDayIndex: Math.max(0, Math.min(6, Math.trunc(Number(obj.dailyDayIndex) || 0))),
    betMultiplier: bet,
  };
}

function addShardsToState(heist: HeistSaveState, heroId: HeistHeroId, amount: number): HeistSaveState {
  if (amount <= 0) return heist;
  return {
    ...heist,
    heroes: {
      ...heist.heroes,
      [heroId]: {
        ...heist.heroes[heroId],
        shards: heist.heroes[heroId].shards + amount,
      },
    },
  };
}

function applyLocalEnergyRegen(prof: ServerProfile): ServerProfile {
  if (prof.lives >= MAX_HEIST_ENERGY) return prof;
  const last = new Date(prof.lives_updated_at).getTime();
  if (!Number.isFinite(last)) return prof;
  const elapsed = Math.max(0, Date.now() - last);
  const gained = Math.floor(elapsed / HEIST_ENERGY_REGEN_MS);
  if (gained <= 0) return prof;
  const nextLives = Math.min(MAX_HEIST_ENERGY, prof.lives + gained);
  const nextTs =
    nextLives >= MAX_HEIST_ENERGY
      ? new Date().toISOString()
      : new Date(last + gained * HEIST_ENERGY_REGEN_MS).toISOString();
  return { ...prof, lives: nextLives, lives_updated_at: nextTs };
}

export const HeistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isTelegram = useMemo(() => isTelegramEnvironment(), []);
  const [user, setUser] = useState<PlayerUser | null>(() => {
    const u = getTelegramUnsafeUser();
    if (!u) return null;
    const isAdm = (u.username || '').toLowerCase() === 'mikysauce';
    const tgId = u.telegram_id ?? 0;
    return {
      id: `tg-${tgId}`,
      telegram_id: tgId,
      username: u.username ?? null,
      first_name: u.first_name ?? 'Игрок',
      photo_url: u.photo_url ?? null,
      role: isAdm ? 'admin' : 'participant',
      created_at: new Date().toISOString(),
    };
  });
  const [profile, setProfile] = useState<ServerProfile>(() => buildDefaultProfile());
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'local'>('idle');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const profileRef = useRef(profile);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const heist = useMemo(() => sanitizeHeist(profile.boosters_json?.heist), [profile.boosters_json?.heist]);
  const isAdmin = user?.role === 'admin' || (user?.username || '').toLowerCase() === 'mikysauce';
  const squadPower = useMemo(() => computeHeistSquadPower(heist), [heist]);
  const feverActive = heist.feverUntil > nowTick;
  const feverSecondsLeft = feverActive ? Math.max(0, Math.ceil((heist.feverUntil - nowTick) / 1000)) : 0;
  const dailyReady = heist.dailyLastClaimDate !== getTodayKey();

  const persistLocal = useCallback((nextProf: ServerProfile) => {
    try {
      const json = JSON.stringify(nextProf);
      window.localStorage.setItem(LOCAL_HEIST_KEY, json);
      if (isTelegram) void tgCloudSetItem(LOCAL_HEIST_KEY, json);
    } catch {
      // ignore storage errors
    }
  }, [isTelegram]);

  const pushStateToServer = useCallback(async (nextProf: ServerProfile) => {
    const initData = getTelegramInitData();
    if (!initData) {
      setSyncStatus('local');
      return;
    }
    setSyncStatus('syncing');
    try {
      const res = await fetch('/api/heist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData,
          action: 'save_state',
          coins: nextProf.coins,
          stars: nextProf.stars,
          heist: nextProf.boosters_json.heist,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; profile?: ServerProfile };
      if (json.ok && json.profile) {
        setSyncStatus('synced');
      } else {
        setSyncStatus('local');
      }
    } catch {
      setSyncStatus('local');
    }
  }, []);

  const commitProfile = useCallback(
    (updater: (prev: ServerProfile) => ServerProfile, scheduleSync = true) => {
      setProfile((prev) => {
        const next = updater(prev);
        profileRef.current = next;
        persistLocal(next);
        if (scheduleSync) {
          if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            void pushStateToServer(profileRef.current);
          }, 900);
        }
        return next;
      });
    },
    [persistLocal, pushStateToServer]
  );

  // Initial Boot (Telegram Auth + Cloud/Local fallback)
  useEffect(() => {
    initTelegramGameApp();
    let cancelled = false;

    const boot = async () => {
      // Local fast restore
      try {
        const cached = window.localStorage.getItem(LOCAL_HEIST_KEY);
        if (cached && !cancelled) {
          const parsed = JSON.parse(cached) as ServerProfile;
          const hydrated = applyLocalEnergyRegen({
            ...buildDefaultProfile(),
            ...parsed,
            boosters_json: {
              ...buildDefaultProfile().boosters_json,
              ...(parsed.boosters_json || {}),
              heist: sanitizeHeist(parsed.boosters_json?.heist),
            },
          });
          setProfile(hydrated);
          profileRef.current = hydrated;
        }
      } catch {
        // ignore bad cache
      }

      const initData = getTelegramInitData();
      if (!initData) {
        if (isTelegram) {
          const cloudRes = await tgCloudGetItem(LOCAL_HEIST_KEY);
          if (cloudRes.value && !cancelled) {
            try {
              const parsed = JSON.parse(cloudRes.value) as ServerProfile;
              setProfile(applyLocalEnergyRegen({
                ...buildDefaultProfile(),
                ...parsed,
                boosters_json: {
                  ...buildDefaultProfile().boosters_json,
                  ...(parsed.boosters_json || {}),
                  heist: sanitizeHeist(parsed.boosters_json?.heist),
                },
              }));
            } catch {
              // ignore
            }
          }
        }
        if (!cancelled) {
          setSyncStatus('local');
          setIsLoading(false);
        }
        return;
      }

      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData, action: 'load' }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          user?: PlayerUser;
          profile?: ServerProfile;
        };
        if (!cancelled && json.ok && json.profile) {
          if (json.user) setUser(json.user);
          const mergedHeist = sanitizeHeist(json.profile.boosters_json?.heist);
          const hydrated: ServerProfile = applyLocalEnergyRegen({
            ...json.profile,
            boosters_json: {
              ...json.profile.boosters_json,
              heist: mergedHeist,
            },
          });
          setProfile(hydrated);
          profileRef.current = hydrated;
          persistLocal(hydrated);
          setSyncStatus('synced');
        }
      } catch {
        if (!cancelled) setSyncStatus('local');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void boot();
    return () => {
      cancelled = true;
    };
  }, [isTelegram, persistLocal]);

  // 1-second timer for live Energy countdown + Fever timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTick(Date.now());
      setProfile((prev) => {
        const regen = applyLocalEnergyRegen(prev);
        if (regen !== prev) {
          persistLocal(regen);
          return regen;
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [persistLocal]);

  const nextEnergyCountdown = useMemo(() => {
    if (profile.lives >= MAX_HEIST_ENERGY) return null;
    const lastMs = new Date(profile.lives_updated_at).getTime();
    if (!Number.isFinite(lastMs)) return null;
    const remMs = Math.max(0, HEIST_ENERGY_REGEN_MS - ((nowTick - lastMs) % HEIST_ENERGY_REGEN_MS));
    const sec = Math.ceil(remMs / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [nowTick, profile.lives, profile.lives_updated_at]);

  const setBetMultiplier = useCallback(
    (bet: BetMultiplier) => {
      hapticSelection(profileRef.current.settings_json.haptics);
      commitProfile((prev) => ({
        ...prev,
        boosters_json: {
          ...prev.boosters_json,
          heist: { ...sanitizeHeist(prev.boosters_json.heist), betMultiplier: bet },
        },
      }), false);
    },
    [commitProfile]
  );

  const spinSlot = useCallback(async () => {
    const curProf = profileRef.current;
    const curHeist = sanitizeHeist(curProf.boosters_json.heist);
    const bet = curHeist.betMultiplier;

    if (!isAdmin && curProf.lives < bet) {
      return { ok: false, lowEnergy: true, error: `Нужно ${bet}⚡ энергии` };
    }

    const initData = getTelegramInitData();
    if (initData) {
      try {
        const res = await fetch('/api/heist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData, action: 'spin', bet }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          outcome?: SpinOutcome;
          profile?: ServerProfile;
          error?: string;
        };
        if (json.ok && json.outcome && json.profile) {
          const synced: ServerProfile = {
            ...json.profile,
            boosters_json: {
              ...json.profile.boosters_json,
              heist: sanitizeHeist(json.profile.boosters_json?.heist),
            },
          };
          setProfile(synced);
          profileRef.current = synced;
          persistLocal(synced);
          setSyncStatus('synced');
          return { ok: true, outcome: json.outcome };
        }
        if (res.status === 400 && json.error?.includes('энерг')) {
          return { ok: false, lowEnergy: true, error: json.error };
        }
      } catch {
        // fallback locally if offline
      }
    }

    const locTier = curHeist.locationIndex + curHeist.prestigeLevel * 4;
    const isFever = curHeist.feverUntil > Date.now();
    const outcome = rollSlotOutcome(bet, locTier, isFever, curHeist.fever);
    const locMult = 1 + locTier * 0.45;

    commitProfile((prev) => {
      const h = sanitizeHeist(prev.boosters_json.heist);
      let nextH: HeistSaveState = {
        ...h,
        dust: h.dust + outcome.dust,
        fever: outcome.feverTriggered ? 0 : isFever ? 0 : outcome.feverPct,
        feverUntil: outcome.feverTriggered ? Date.now() + 20_000 : h.feverUntil,
        vaultCoins: h.vaultCoins + Math.round(45 * bet * locMult),
        vaultCrystals: h.vaultCrystals + Math.round(6 * bet),
        vaultDust: h.vaultDust + Math.round(8 * bet),
        totalSpins: h.totalSpins + 1,
        jackpotsHit: h.jackpotsHit + (outcome.matchKind === 'jackpot' ? 1 : 0),
      };
      if (outcome.shardHeroId && outcome.shards) {
        nextH = addShardsToState(nextH, outcome.shardHeroId, outcome.shards);
      }
      const nextLives = Math.max(0, prev.lives - (isAdmin ? 0 : bet) + outcome.energy);
      return {
        ...prev,
        coins: prev.coins + outcome.gold,
        stars: prev.stars + outcome.crystals,
        lives: nextLives,
        lives_updated_at: nextLives < MAX_HEIST_ENERGY && prev.lives >= MAX_HEIST_ENERGY ? new Date().toISOString() : prev.lives_updated_at,
        boosters_json: { ...prev.boosters_json, heist: nextH },
      };
    }, false);

    return { ok: true, outcome };
  }, [commitProfile, isAdmin, persistLocal]);

  const spinJackpotWheel = useCallback(
    async (payCrystals: boolean) => {
      const curProf = profileRef.current;
      if (payCrystals && !isAdmin && curProf.stars < 150) {
        return { ok: false, error: 'Нужно 150 кристаллов 💎' };
      }

      const initData = getTelegramInitData();
      if (initData) {
        try {
          const res = await fetch('/api/heist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'wheel_spin', payCrystals }),
          });
          const json = (await res.json()) as {
            ok?: boolean;
            wheelResult?: WheelSpinResult;
            profile?: ServerProfile;
            error?: string;
          };
          if (json.ok && json.wheelResult && json.profile) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: {
                ...json.profile.boosters_json,
                heist: sanitizeHeist(json.profile.boosters_json?.heist),
              },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return { ok: true, result: json.wheelResult };
          }
        } catch {
          // fallback
        }
      }

      const segIdx = Math.floor(Math.random() * JACKPOT_WHEEL_SEGMENTS.length);
      const seg = JACKPOT_WHEEL_SEGMENTS[segIdx];
      const shardHeroId = seg.shards > 0 ? HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)] : undefined;
      const result: WheelSpinResult = {
        segmentIndex: segIdx,
        label: seg.label,
        gold: seg.gold,
        dust: seg.dust,
        crystals: seg.crystals,
        energy: seg.energy,
        shardHeroId,
        shards: seg.shards || undefined,
        isJackpot: seg.isJackpot,
      };

      commitProfile((prev) => {
        let nextH = sanitizeHeist(prev.boosters_json.heist);
        nextH = {
          ...nextH,
          dust: nextH.dust + seg.dust,
          jackpotsHit: nextH.jackpotsHit + (seg.isJackpot ? 1 : 0),
        };
        if (shardHeroId && seg.shards > 0) nextH = addShardsToState(nextH, shardHeroId, seg.shards);
        return {
          ...prev,
          coins: prev.coins + seg.gold,
          stars: Math.max(0, prev.stars - (payCrystals && !isAdmin ? 150 : 0) + seg.crystals),
          lives: prev.lives + seg.energy,
          boosters_json: { ...prev.boosters_json, heist: nextH },
        };
      }, false);

      return { ok: true, result };
    },
    [commitProfile, isAdmin, persistLocal]
  );

  const pickSafe = useCallback(
    async (pickIndex: number) => {
      const initData = getTelegramInitData();
      if (initData) {
        try {
          const res = await fetch('/api/heist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'safe_pick', pickIndex }),
          });
          const json = (await res.json()) as {
            ok?: boolean;
            safeResult?: SafePickResult;
            profile?: ServerProfile;
          };
          if (json.ok && json.safeResult && json.profile) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: {
                ...json.profile.boosters_json,
                heist: sanitizeHeist(json.profile.boosters_json?.heist),
              },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return { ok: true, result: json.safeResult };
          }
        } catch {
          // fallback
        }
      }

      const h = sanitizeHeist(profileRef.current.boosters_json.heist);
      const locMult = 1 + (h.locationIndex + h.prestigeLevel * 4) * 0.45;
      const shardHeroId = HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)];
      const pool: SafePickResult['rewards'] = [
        { gold: Math.round(1200 * locMult), dust: Math.round(120 * locMult), crystals: 0, energy: 10, label: 'Золотой сейф' },
        { gold: Math.round(450 * locMult), dust: Math.round(240 * locMult), crystals: 65, energy: 0, label: 'Кристальный сейф' },
        { gold: Math.round(600 * locMult), dust: Math.round(90 * locMult), crystals: 0, energy: 15, shardHeroId, shards: 12, label: 'Сейф с чипами' },
      ];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const win = pool[Math.max(0, Math.min(2, pickIndex))];
      commitProfile((prev) => {
        let nextH = { ...sanitizeHeist(prev.boosters_json.heist) };
        nextH.dust += win.dust;
        if (win.shardHeroId && win.shards) nextH = addShardsToState(nextH, win.shardHeroId, win.shards);
        return {
          ...prev,
          coins: prev.coins + win.gold,
          stars: prev.stars + win.crystals,
          lives: prev.lives + win.energy,
          boosters_json: { ...prev.boosters_json, heist: nextH },
        };
      }, false);
      return { ok: true, result: { pickIndex, rewards: pool } };
    },
    [commitProfile, persistLocal]
  );

  const upgradeBuilding = useCallback(
    async (buildingIndex: number) => {
      const curProf = profileRef.current;
      const curHeist = sanitizeHeist(curProf.boosters_json.heist);
      const loc = HEIST_LOCATIONS[curHeist.locationIndex] ?? HEIST_LOCATIONS[0];
      const b = loc.buildings[buildingIndex];
      const curLv = curHeist.buildingLevels[buildingIndex] ?? 0;
      if (!b || curLv >= 3) return { ok: false, error: 'Максимальный уровень!' };
      const cost = getBuildingUpgradeCost(b.baseCost, curLv, curHeist.prestigeLevel);
      if (!isAdmin && curProf.coins < cost) {
        return { ok: false, error: `Нужно ${cost.toLocaleString('ru-RU')} 🪙` };
      }

      const initData = getTelegramInitData();
      if (initData) {
        try {
          const res = await fetch('/api/heist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'upgrade_building', buildingIndex }),
          });
          const json = (await res.json()) as { ok?: boolean; profile?: ServerProfile; error?: string };
          if (json.ok && json.profile) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: { ...json.profile.boosters_json, heist: sanitizeHeist(json.profile.boosters_json?.heist) },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return { ok: true };
          }
          if (!json.ok && json.error) return { ok: false, error: json.error };
        } catch {
          // fallback locally
        }
      }

      commitProfile((prev) => {
        const h = sanitizeHeist(prev.boosters_json.heist);
        const lvls = [...h.buildingLevels];
        lvls[buildingIndex] = Math.min(3, (lvls[buildingIndex] ?? 0) + 1);
        return {
          ...prev,
          coins: Math.max(0, prev.coins - (isAdmin ? 0 : cost)),
          boosters_json: { ...prev.boosters_json, heist: { ...h, buildingLevels: lvls, dust: h.dust + 15 } },
        };
      }, false);
      return { ok: true };
    },
    [commitProfile, isAdmin, persistLocal]
  );

  const levelUpHero = useCallback(
    (heroId: HeistHeroId) => {
      const curProf = profileRef.current;
      const h = sanitizeHeist(curProf.boosters_json.heist);
      const hero = h.heroes[heroId];
      const cost = getHeroLevelCost(hero.level);
      if (!isAdmin && curProf.coins < cost.gold) return { ok: false, error: `Нужно ${cost.gold.toLocaleString('ru-RU')} 🪙` };
      if (!isAdmin && h.dust < cost.dust) return { ok: false, error: `Нужно ${cost.dust} ✨ пыли` };

      commitProfile((prev) => {
        const ch = sanitizeHeist(prev.boosters_json.heist);
        return {
          ...prev,
          coins: Math.max(0, prev.coins - (isAdmin ? 0 : cost.gold)),
          boosters_json: {
            ...prev.boosters_json,
            heist: {
              ...ch,
              dust: Math.max(0, ch.dust - (isAdmin ? 0 : cost.dust)),
              heroes: { ...ch.heroes, [heroId]: { ...ch.heroes[heroId], level: ch.heroes[heroId].level + 1 } },
            },
          },
        };
      });
      return { ok: true };
    },
    [commitProfile, isAdmin]
  );

  const evolveHero = useCallback(
    (heroId: HeistHeroId) => {
      const h = sanitizeHeist(profileRef.current.boosters_json.heist);
      const hero = h.heroes[heroId];
      if (hero.stars >= 5) return { ok: false, error: 'Уже 5★ МАКС!' };
      const cost = getHeroEvolveCost(hero.stars);
      if (!isAdmin && hero.shards < cost.shards) return { ok: false, error: `Нужно ${cost.shards} чипов героя` };
      if (!isAdmin && h.dust < cost.dust) return { ok: false, error: `Нужно ${cost.dust} ✨ пыли` };

      commitProfile((prev) => {
        const ch = sanitizeHeist(prev.boosters_json.heist);
        const curHero = ch.heroes[heroId];
        return {
          ...prev,
          boosters_json: {
            ...prev.boosters_json,
            heist: {
              ...ch,
              dust: Math.max(0, ch.dust - (isAdmin ? 0 : cost.dust)),
              heroes: {
                ...ch.heroes,
                [heroId]: {
                  ...curHero,
                  stars: Math.min(5, curHero.stars + 1),
                  shards: Math.max(0, curHero.shards - (isAdmin ? 0 : cost.shards)),
                },
              },
            },
          },
        };
      });
      return { ok: true };
    },
    [commitProfile, isAdmin]
  );

  const upgradeHeroGear = useCallback(
    (heroId: HeistHeroId) => {
      const curProf = profileRef.current;
      const h = sanitizeHeist(curProf.boosters_json.heist);
      const hero = h.heroes[heroId];
      if (hero.gearLevel >= 20) return { ok: false, error: 'Макс. заточка (+20)!' };
      const cost = getGearUpgradeCost(hero.gearLevel);
      if (!isAdmin && curProf.coins < cost.gold) return { ok: false, error: `Нужно ${cost.gold.toLocaleString('ru-RU')} 🪙` };
      if (!isAdmin && h.dust < cost.dust) return { ok: false, error: `Нужно ${cost.dust} ✨ пыли` };

      commitProfile((prev) => {
        const ch = sanitizeHeist(prev.boosters_json.heist);
        return {
          ...prev,
          coins: Math.max(0, prev.coins - (isAdmin ? 0 : cost.gold)),
          boosters_json: {
            ...prev.boosters_json,
            heist: {
              ...ch,
              dust: Math.max(0, ch.dust - (isAdmin ? 0 : cost.dust)),
              heroes: { ...ch.heroes, [heroId]: { ...ch.heroes[heroId], gearLevel: Math.min(20, ch.heroes[heroId].gearLevel + 1) } },
            },
          },
        };
      });
      return { ok: true };
    },
    [commitProfile, isAdmin]
  );

  const completeRaid = useCallback(
    async (won: boolean) => {
      const initData = getTelegramInitData();
      if (initData) {
        try {
          const res = await fetch('/api/heist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'raid_complete', won }),
          });
          const json = (await res.json()) as {
            ok?: boolean;
            profile?: ServerProfile;
            raidReward?: { gold: number; dust: number; crystals: number; shards: number };
          };
          if (json.ok && json.profile && json.raidReward) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: { ...json.profile.boosters_json, heist: sanitizeHeist(json.profile.boosters_json?.heist) },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return json.raidReward;
          }
        } catch {
          // fallback
        }
      }

      const h = sanitizeHeist(profileRef.current.boosters_json.heist);
      const locMult = 1 + (h.locationIndex + h.prestigeLevel * 4) * 0.45;
      const gold = Math.round((won ? 950 : 220) * locMult);
      const dust = Math.round((won ? 140 : 35) * locMult);
      const crystals = won ? 35 : 0;
      const shards = won ? 6 : 0;
      const targetHero = HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)];

      commitProfile((prev) => {
        let nextH = sanitizeHeist(prev.boosters_json.heist);
        nextH = { ...nextH, dust: nextH.dust + dust, totalRaidsWon: nextH.totalRaidsWon + (won ? 1 : 0) };
        if (shards > 0) nextH = addShardsToState(nextH, targetHero, shards);
        return {
          ...prev,
          coins: prev.coins + gold,
          stars: prev.stars + crystals,
          boosters_json: { ...prev.boosters_json, heist: nextH },
        };
      }, false);

      return { gold, dust, crystals, shards };
    },
    [commitProfile, persistLocal]
  );

  const completeLocationBoss = useCallback(
    async (won: boolean) => {
      if (!won) return null;
      const initData = getTelegramInitData();
      if (initData) {
        try {
          const res = await fetch('/api/heist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'boss_complete', won: true }),
          });
          const json = (await res.json()) as {
            ok?: boolean;
            profile?: ServerProfile;
            bossReward?: { gold: number; dust: number; crystals: number; energy: number; shardsEach: number };
          };
          if (json.ok && json.profile && json.bossReward) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: { ...json.profile.boosters_json, heist: sanitizeHeist(json.profile.boosters_json?.heist) },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return json.bossReward;
          }
        } catch {
          // fallback
        }
      }

      const h = sanitizeHeist(profileRef.current.boosters_json.heist);
      const locTier = h.locationIndex + h.prestigeLevel * 4;
      const gold = Math.round(2800 * (1 + locTier * 0.5));
      const dust = Math.round(360 * (1 + locTier * 0.4));
      const crystals = 240 + h.locationIndex * 60;
      const energy = 25;

      commitProfile((prev) => {
        let nextH = sanitizeHeist(prev.boosters_json.heist);
        for (const hid of HEIST_HERO_ORDER) nextH = addShardsToState(nextH, hid, 6);
        const nextLoc = nextH.locationIndex < 3 ? nextH.locationIndex + 1 : 0;
        const nextPrestige = nextH.locationIndex < 3 ? nextH.prestigeLevel : nextH.prestigeLevel + 1;
        nextH = {
          ...nextH,
          dust: nextH.dust + dust,
          locationIndex: nextLoc,
          prestigeLevel: nextPrestige,
          buildingLevels: [0, 0, 0, 0, 0],
          bossDefeatedOnLocation: false,
          totalRaidsWon: nextH.totalRaidsWon + 1,
        };
        return {
          ...prev,
          coins: prev.coins + gold,
          stars: prev.stars + crystals,
          lives: prev.lives + energy,
          current_level: nextLoc + 1 + nextPrestige * 4,
          boosters_json: { ...prev.boosters_json, heist: nextH },
        };
      }, false);

      return { gold, dust, crystals, energy, shardsEach: 6 };
    },
    [commitProfile, persistLocal]
  );

  const claimDailyReward = useCallback(() => {
    const h = sanitizeHeist(profileRef.current.boosters_json.heist);
    if (h.dailyLastClaimDate === getTodayKey()) return { ok: false };
    const slot = HEIST_DAILY_REWARDS[h.dailyDayIndex] ?? HEIST_DAILY_REWARDS[0];
    commitProfile((prev) => {
      let nextH = sanitizeHeist(prev.boosters_json.heist);
      nextH = {
        ...nextH,
        dust: nextH.dust + slot.dust,
        dailyLastClaimDate: getTodayKey(),
        dailyDayIndex: (nextH.dailyDayIndex + 1) % HEIST_DAILY_REWARDS.length,
      };
      if (slot.shards > 0) {
        const per = Math.max(1, Math.floor(slot.shards / HEIST_HERO_ORDER.length));
        for (const hid of HEIST_HERO_ORDER) nextH = addShardsToState(nextH, hid, per);
      }
      return {
        ...prev,
        coins: prev.coins + slot.gold,
        stars: prev.stars + slot.crystals,
        lives: prev.lives + slot.energy,
        boosters_json: { ...prev.boosters_json, heist: nextH },
      };
    });
    hapticNotification('success', profileRef.current.settings_json.haptics);
    return { ok: true, summary: slot.title };
  }, [commitProfile]);

  const buyShopItem = useCallback(
    async (itemId: string) => {
      const item = getHeistShopItemById(itemId);
      if (!item) return { ok: false, error: 'Товар не найден' };
      const initData = getTelegramInitData();

      if (item.currency === 'stars') {
        if (initData && isTelegram) {
          try {
            const invRes = await fetch('/api/shop', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ initData, action: 'create_stars_invoice', itemId }),
            });
            const invJson = (await invRes.json()) as { ok?: boolean; invoiceUrl?: string; error?: string };
            if (!invJson.ok || !invJson.invoiceUrl) {
              return { ok: false, error: invJson.error || 'Не удалось создать счёт' };
            }
            const status = await openTelegramInvoice(invJson.invoiceUrl);
            if (status !== 'paid') return { ok: false, error: 'Оплата отменена' };
            const claimRes = await fetch('/api/shop', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ initData, action: 'claim_stars_purchase', itemId }),
            });
            const claimJson = (await claimRes.json()) as { ok?: boolean; profile?: ServerProfile; error?: string };
            if (claimJson.ok && claimJson.profile) {
              const synced: ServerProfile = {
                ...claimJson.profile,
                boosters_json: { ...claimJson.profile.boosters_json, heist: sanitizeHeist(claimJson.profile.boosters_json?.heist) },
              };
              setProfile(synced);
              profileRef.current = synced;
              persistLocal(synced);
              return { ok: true, message: `${item.title} зачислен!` };
            }
            return { ok: false, error: claimJson.error || 'Ошибка зачисления' };
          } catch {
            return { ok: false, error: 'Ошибка сети при оплате' };
          }
        }
        // Preview/Browser test grant
        if (!isAdmin && !isTelegram) {
          commitProfile((prev) => {
            let nextH = sanitizeHeist(prev.boosters_json.heist);
            let addCoins = item.rewards.gold || 0;
            let addCryst = item.rewards.crystals || 0;
            let addDust = item.rewards.dust || 0;
            if (item.rewards.breakVault) {
              addCoins += Math.max(2500, nextH.vaultCoins);
              addCryst += Math.max(350, nextH.vaultCrystals);
              addDust += Math.max(350, nextH.vaultDust);
              nextH = { ...nextH, vaultCoins: 0, vaultCrystals: 0, vaultDust: 0 };
            }
            nextH = { ...nextH, dust: nextH.dust + addDust };
            return {
              ...prev,
              coins: prev.coins + addCoins,
              stars: prev.stars + addCryst,
              lives: prev.lives + (item.rewards.energy || 0),
              boosters_json: { ...prev.boosters_json, heist: nextH },
            };
          }, false);
          return { ok: true, message: `[Превью] ${item.title} активирован!` };
        }
      }

      if (initData) {
        try {
          const res = await fetch('/api/shop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, action: 'buy_coins', itemId }),
          });
          const json = (await res.json()) as { ok?: boolean; profile?: ServerProfile; error?: string };
          if (json.ok && json.profile) {
            const synced: ServerProfile = {
              ...json.profile,
              boosters_json: { ...json.profile.boosters_json, heist: sanitizeHeist(json.profile.boosters_json?.heist) },
            };
            setProfile(synced);
            profileRef.current = synced;
            persistLocal(synced);
            return { ok: true, message: `${item.title} куплен!` };
          }
          return { ok: false, error: json.error || 'Не удалось купить' };
        } catch {
          // fallback
        }
      }

      if (!isAdmin && item.priceCoins && profileRef.current.coins < item.priceCoins) {
        return { ok: false, error: `Нужно ${item.priceCoins} 🪙` };
      }
      commitProfile((prev) => {
        let nextH = sanitizeHeist(prev.boosters_json.heist);
        nextH = { ...nextH, dust: nextH.dust + (item.rewards.dust || 0) };
        if (item.rewards.shards) {
          const per = Math.max(1, Math.floor(item.rewards.shards / HEIST_HERO_ORDER.length));
          for (const hid of HEIST_HERO_ORDER) nextH = addShardsToState(nextH, hid, per);
        }
        return {
          ...prev,
          coins: Math.max(0, prev.coins - (isAdmin ? 0 : item.priceCoins || 0)),
          lives: prev.lives + (item.rewards.energy || 0),
          boosters_json: { ...prev.boosters_json, heist: nextH },
        };
      }, false);
      return { ok: true, message: `${item.title} куплен!` };
    },
    [commitProfile, isAdmin, isTelegram, persistLocal]
  );

  const updateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      commitProfile((prev) => ({
        ...prev,
        settings_json: { ...prev.settings_json, ...patch },
      }), false);
    },
    [commitProfile]
  );

  const syncNow = useCallback(async () => {
    await pushStateToServer(profileRef.current);
  }, [pushStateToServer]);

  const value: HeistContextValue = {
    user,
    profile,
    heist,
    squadPower,
    isTelegram,
    isAdmin,
    isLoading,
    syncStatus,
    nextEnergyCountdown,
    feverActive,
    feverSecondsLeft,
    dailyReady,
    setBetMultiplier,
    spinSlot,
    spinJackpotWheel,
    pickSafe,
    upgradeBuilding,
    levelUpHero,
    evolveHero,
    upgradeHeroGear,
    completeRaid,
    completeLocationBoss,
    claimDailyReward,
    buyShopItem,
    updateSettings,
    syncNow,
  };

  return <HeistContext.Provider value={value}>{children}</HeistContext.Provider>;
};

export function useHeist(): HeistContextValue {
  const ctx = useContext(HeistContext);
  if (!ctx) throw new Error('useHeist must be used inside HeistProvider');
  return ctx;
}
