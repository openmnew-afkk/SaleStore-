import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeSquadPower, getHeroLevelUpCost, getHeroXpRequired, HERO_ORDER } from '../data/rpgHeroes';
import { DAILY_LOGIN_REWARDS, getEquipmentById, getUpgradeCost, rollSingleGachaDrop } from '../data/rpgItems';
import { getStageDef } from '../data/rpgCampaign';
import { getShopItemById } from '../data/shop';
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
import {
  createDefaultRpgState,
  type EquipSlot,
  type GachaDropResult,
  type HeroId,
  type OwnedEquipment,
  type RpgSaveState,
  type SkinId,
} from '../types/rpg';
import type { GameSettings, PlayerUser } from '../types/game';

const LOCAL_RPG_KEY = 'star_nest_rpg_v1';
const MAX_ENERGY = 5;
const ENERGY_REGEN_MS = 20 * 60 * 1000;

interface ServerProfile {
  user_id: string;
  telegram_id: number;
  current_level: number;
  stars: number; // Star Crystals 💎
  coins: number; // Gold Coins 🪙
  lives: number; // Energy ⚡
  lives_updated_at: string;
  active_room_id: string;
  boosters_json: {
    hammer: number;
    glove: number;
    shuffle: number;
    rpg?: RpgSaveState;
  };
  settings_json: GameSettings;
  save_version: number;
  updated_at: string;
}

export interface BattleCompletionLoot {
  gold: number;
  crystals: number;
  xp: number;
  droppedItem?: OwnedEquipment;
  stars: number;
}

interface RpgContextValue {
  user: PlayerUser | null;
  profile: ServerProfile;
  rpg: RpgSaveState;
  squadPower: number;
  isTelegram: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'local';
  nextEnergyCountdown: string | null;
  dailyReady: boolean;
  startBattle: (stageId: number) => Promise<{ ok: boolean; error?: string }>;
  completeBattle: (
    stageId: number,
    won: boolean,
    starsEarned: number
  ) => Promise<BattleCompletionLoot>;
  equipItem: (heroId: HeroId, uid: string) => void;
  unequipSlot: (heroId: HeroId, slot: EquipSlot) => void;
  upgradeItem: (uid: string) => { ok: boolean; error?: string };
  levelUpHero: (heroId: HeroId) => { ok: boolean; error?: string };
  selectHeroSkin: (heroId: HeroId, skinId: SkinId) => void;
  spinGacha: (count: 1 | 10) => Promise<{ ok: boolean; drops: GachaDropResult[]; error?: string }>;
  claimDailyReward: () => { ok: boolean; summary?: string };
  buyShopItem: (itemId: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  updateSettings: (patch: Partial<GameSettings>) => void;
  syncNow: () => Promise<void>;
}

const RpgContext = createContext<RpgContextValue | null>(null);

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildDefaultProfile(userId = 'guest-local', telegramId = 0): ServerProfile {
  const nowIso = new Date().toISOString();
  const defRpg = createDefaultRpgState();
  defRpg.bestPower = computeSquadPower(defRpg);
  return {
    user_id: userId,
    telegram_id: telegramId,
    current_level: 1,
    stars: 450,
    coins: 600,
    lives: MAX_ENERGY,
    lives_updated_at: nowIso,
    active_room_id: 'living_room',
    boosters_json: { hammer: 2, glove: 2, shuffle: 2, rpg: defRpg },
    settings_json: { sound: true, music: true, haptics: true },
    save_version: 1,
    updated_at: nowIso,
  };
}

function sanitizeRpg(raw: unknown): RpgSaveState {
  const def = createDefaultRpgState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<RpgSaveState>;
  const heroes = { ...def.heroes };
  if (obj.heroes && typeof obj.heroes === 'object') {
    for (const id of HERO_ORDER) {
      const h = obj.heroes[id];
      if (h && typeof h === 'object') {
        heroes[id] = {
          level: typeof h.level === 'number' ? Math.max(1, Math.min(100, Math.trunc(h.level))) : 1,
          xp: typeof h.xp === 'number' ? Math.max(0, Math.trunc(h.xp)) : 0,
          activeSkin: typeof h.activeSkin === 'string' ? h.activeSkin : 'base',
          equipped: h.equipped && typeof h.equipped === 'object' ? { ...h.equipped } : {},
        };
      }
    }
  }
  const unlockedSkins = { ...def.unlockedSkins };
  if (obj.unlockedSkins && typeof obj.unlockedSkins === 'object') {
    for (const id of HERO_ORDER) {
      const list = obj.unlockedSkins[id];
      if (Array.isArray(list)) {
        unlockedSkins[id] = Array.from(new Set(['base', ...list])) as SkinId[];
      }
    }
  }
  const next: RpgSaveState = {
    heroes,
    inventory: Array.isArray(obj.inventory) && obj.inventory.length > 0 ? obj.inventory : def.inventory,
    unlockedSkins,
    tickets: typeof obj.tickets === 'number' ? Math.max(0, Math.trunc(obj.tickets)) : def.tickets,
    pityEpic: typeof obj.pityEpic === 'number' ? Math.max(0, Math.min(9, Math.trunc(obj.pityEpic))) : 0,
    pityLegendary: typeof obj.pityLegendary === 'number' ? Math.max(0, Math.min(39, Math.trunc(obj.pityLegendary))) : 0,
    stageStars: obj.stageStars && typeof obj.stageStars === 'object' ? { ...obj.stageStars } : {},
    claimedDailyDate: typeof obj.claimedDailyDate === 'string' ? obj.claimedDailyDate : null,
    dailyDayIndex: typeof obj.dailyDayIndex === 'number' ? Math.max(0, Math.min(6, Math.trunc(obj.dailyDayIndex))) : 0,
    totalBattlesWon: typeof obj.totalBattlesWon === 'number' ? Math.max(0, Math.trunc(obj.totalBattlesWon)) : 0,
    bestPower: typeof obj.bestPower === 'number' ? Math.max(0, Math.trunc(obj.bestPower)) : 0,
  };
  next.bestPower = Math.max(next.bestPower, computeSquadPower(next));
  return next;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: (T & { ok?: boolean; error?: string }) | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as T & { ok?: boolean; error?: string };
    } catch {
      json = null;
    }
  }
  if (!json || !res.ok || json.ok === false) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RpgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initData, setInitData] = useState('');
  const [isTelegram, setIsTelegram] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'local'>('idle');
  const [user, setUser] = useState<PlayerUser | null>(null);
  const [profile, setProfile] = useState<ServerProfile>(() => buildDefaultProfile());
  const [rpg, setRpg] = useState<RpgSaveState>(() => sanitizeRpg(null));
  const [tickNow, setTickNow] = useState(() => Date.now());
  const saveTimerRef = useRef<number | null>(null);

  const squadPower = useMemo(() => computeSquadPower(rpg), [rpg]);
  const isAdmin = user?.role === 'admin';
  const dailyReady = rpg.claimedDailyDate !== getTodayKey();

  const persistLocal = useCallback((nextProf: ServerProfile, nextRpg: RpgSaveState) => {
    const payload = JSON.stringify({ profile: nextProf, rpg: nextRpg });
    void tgCloudSetItem(LOCAL_RPG_KEY, payload);
  }, []);

  const queueServerSave = useCallback(
    (nextProf: ServerProfile, nextRpg: RpgSaveState) => {
      persistLocal(nextProf, nextRpg);
      const activeInit = initData || getTelegramInitData();
      if (!activeInit) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        setSyncStatus('syncing');
        void postJson<{ ok: boolean; profile: ServerProfile }>('/api/rpg', {
          initData: activeInit,
          action: 'save_state',
          coins: nextProf.coins,
          stars: nextProf.stars,
          rpg: nextRpg,
        })
          .then((res) => {
            setProfile(res.profile);
            setSyncStatus('synced');
          })
          .catch(() => {
            setSyncStatus('local');
          });
      }, 450);
    },
    [initData, persistLocal]
  );

  // Bootstrap Telegram + local cloud + backend auth
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      initTelegramGameApp();
      const rawInit = getTelegramInitData();
      const inTg = isTelegramEnvironment() && Boolean(rawInit);

      if (!cancelled) {
        setIsTelegram(inTg);
        setInitData(rawInit);
      }

      // Preview user fallback
      const unsafeUser = getTelegramUnsafeUser();
      if (unsafeUser && unsafeUser.telegram_id && !cancelled) {
        setUser({
          id: `tg-${unsafeUser.telegram_id}`,
          telegram_id: unsafeUser.telegram_id,
          username: unsafeUser.username ?? null,
          first_name: unsafeUser.first_name || 'Капитан',
          photo_url: unsafeUser.photo_url ?? null,
          role: unsafeUser.username?.toLowerCase() === 'mikysauce' ? 'admin' : 'participant',
          created_at: new Date().toISOString(),
        });
      }

      const cached = await tgCloudGetItem(LOCAL_RPG_KEY);
      if (cached.value && !cancelled) {
        try {
          const parsed = JSON.parse(cached.value) as { profile?: ServerProfile; rpg?: RpgSaveState };
          if (parsed.profile) setProfile(parsed.profile);
          if (parsed.rpg) setRpg(sanitizeRpg(parsed.rpg));
        } catch {
          // ignore corrupted cache
        }
      }

      if (rawInit) {
        try {
          const authRes = await postJson<{
            ok: boolean;
            user: PlayerUser;
            profile: ServerProfile;
          }>('/api/auth', { initData: rawInit });
          if (!cancelled) {
            setUser(authRes.user);
            setProfile(authRes.profile);
            const serverRpg = sanitizeRpg(authRes.profile.boosters_json?.rpg);
            setRpg(serverRpg);
            persistLocal(authRes.profile, serverRpg);
            setSyncStatus('synced');
          }
        } catch {
          if (!cancelled) setSyncStatus('local');
        }
      } else if (!cancelled) {
        setSyncStatus('local');
      }

      if (!cancelled) setIsLoading(false);
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [persistLocal]);

  useEffect(() => {
    const id = window.setInterval(() => setTickNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextEnergyCountdown = useMemo(() => {
    if (profile.lives >= MAX_ENERGY) return null;
    const ms = new Date(profile.lives_updated_at).getTime();
    if (!Number.isFinite(ms)) return null;
    const elapsed = Math.max(0, tickNow - ms);
    const rem = ENERGY_REGEN_MS - (elapsed % ENERGY_REGEN_MS);
    return formatCountdown(rem);
  }, [profile.lives, profile.lives_updated_at, tickNow]);

  const startBattle = useCallback(
    async (stageId: number): Promise<{ ok: boolean; error?: string }> => {
      if (profile.lives <= 0 && !isAdmin) {
        return { ok: false, error: 'Недостаточно энергии (⚡). Подожди или пополни в Магазине!' };
      }
      const activeInit = initData || getTelegramInitData();
      if (activeInit) {
        try {
          await postJson('/api/rpg', {
            initData: activeInit,
            action: 'battle_start',
            stageId,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('энергии')) return { ok: false, error: msg };
        }
      }
      return { ok: true };
    },
    [initData, isAdmin, profile.lives]
  );

  const completeBattle = useCallback(
    async (stageId: number, won: boolean, starsEarned: number): Promise<BattleCompletionLoot> => {
      const stage = getStageDef(stageId);
      const nowIso = new Date().toISOString();

      if (!won) {
        const nextLives = isAdmin ? profile.lives : Math.max(0, profile.lives - 1);
        const nextProf: ServerProfile = {
          ...profile,
          lives: nextLives,
          lives_updated_at: !isAdmin && profile.lives >= MAX_ENERGY && nextLives < MAX_ENERGY ? nowIso : profile.lives_updated_at,
          save_version: profile.save_version + 1,
          updated_at: nowIso,
        };
        setProfile(nextProf);
        persistLocal(nextProf, rpg);
        const activeInit = initData || getTelegramInitData();
        if (activeInit) {
          void postJson<{ ok: boolean; profile: ServerProfile }>('/api/rpg', {
            initData: activeInit,
            action: 'battle_complete',
            stageId,
            won: false,
            rpg,
          })
            .then((r) => setProfile(r.profile))
            .catch(() => undefined);
        }
        return { gold: 0, crystals: 0, xp: 0, stars: 0 };
      }

      // Loot drop check
      let droppedItem: OwnedEquipment | undefined;
      if (stage.dropItemId && Math.random() * 100 <= stage.dropChancePct) {
        droppedItem = {
          uid: `drop-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          itemId: stage.dropItemId,
          upgradeLevel: 0,
        };
      }

      // Update heroes XP & auto level-up if XP crosses threshold
      const nextHeroes = { ...rpg.heroes };
      for (const id of HERO_ORDER) {
        const h = { ...nextHeroes[id] };
        h.xp += stage.xpReward;
        let req = getHeroXpRequired(h.level);
        while (h.xp >= req && h.level < 60) {
          h.xp -= req;
          h.level += 1;
          req = getHeroXpRequired(h.level);
        }
        nextHeroes[id] = h;
      }

      const prevStars = rpg.stageStars[stageId] || 0;
      const nextRpg: RpgSaveState = {
        ...rpg,
        heroes: nextHeroes,
        inventory: droppedItem ? [...rpg.inventory, droppedItem] : rpg.inventory,
        stageStars: {
          ...rpg.stageStars,
          [stageId]: Math.max(prevStars, starsEarned),
        },
        totalBattlesWon: rpg.totalBattlesWon + 1,
      };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));

      const nextProf: ServerProfile = {
        ...profile,
        current_level: stageId === profile.current_level && profile.current_level < 40 ? profile.current_level + 1 : profile.current_level,
        coins: profile.coins + stage.goldReward,
        stars: profile.stars + stage.crystalReward,
        save_version: profile.save_version + 1,
        updated_at: nowIso,
      };

      setRpg(nextRpg);
      setProfile(nextProf);
      persistLocal(nextProf, nextRpg);

      const activeInit = initData || getTelegramInitData();
      if (activeInit) {
        void postJson<{ ok: boolean; profile: ServerProfile }>('/api/rpg', {
          initData: activeInit,
          action: 'battle_complete',
          stageId,
          won: true,
          rpg: nextRpg,
        })
          .then((r) => {
            setProfile(r.profile);
            setSyncStatus('synced');
          })
          .catch(() => setSyncStatus('local'));
      }

      return {
        gold: stage.goldReward,
        crystals: stage.crystalReward,
        xp: stage.xpReward,
        droppedItem,
        stars: starsEarned,
      };
    },
    [initData, isAdmin, persistLocal, profile, rpg]
  );

  const equipItem = useCallback(
    (heroId: HeroId, uid: string) => {
      const owned = rpg.inventory.find((i) => i.uid === uid);
      if (!owned) return;
      const def = getEquipmentById(owned.itemId);
      if (!def) return;

      // Unequip from any other hero who holds this exact item UID
      const nextHeroes = { ...rpg.heroes };
      for (const hid of HERO_ORDER) {
        const eq = { ...nextHeroes[hid].equipped };
        for (const s of Object.keys(eq) as EquipSlot[]) {
          if (eq[s] === uid) delete eq[s];
        }
        nextHeroes[hid] = { ...nextHeroes[hid], equipped: eq };
      }
      nextHeroes[heroId] = {
        ...nextHeroes[heroId],
        equipped: {
          ...nextHeroes[heroId].equipped,
          [def.slot]: uid,
        },
      };

      const nextRpg: RpgSaveState = { ...rpg, heroes: nextHeroes };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));
      setRpg(nextRpg);
      hapticSelection(profile.settings_json.haptics);
      queueServerSave(profile, nextRpg);
    },
    [profile, queueServerSave, rpg]
  );

  const unequipSlot = useCallback(
    (heroId: HeroId, slot: EquipSlot) => {
      const eq = { ...rpg.heroes[heroId].equipped };
      delete eq[slot];
      const nextRpg: RpgSaveState = {
        ...rpg,
        heroes: {
          ...rpg.heroes,
          [heroId]: { ...rpg.heroes[heroId], equipped: eq },
        },
      };
      setRpg(nextRpg);
      queueServerSave(profile, nextRpg);
    },
    [profile, queueServerSave, rpg]
  );

  const upgradeItem = useCallback(
    (uid: string): { ok: boolean; error?: string } => {
      const idx = rpg.inventory.findIndex((i) => i.uid === uid);
      if (idx < 0) return { ok: false, error: 'Предмет не найден' };
      const owned = rpg.inventory[idx];
      if (owned.upgradeLevel >= 15) return { ok: false, error: 'Максимальная заточка +15!' };
      const def = getEquipmentById(owned.itemId);
      if (!def) return { ok: false, error: 'Ошибка предмета' };

      const cost = getUpgradeCost(def.rarity, owned.upgradeLevel);
      if (profile.coins < cost && !isAdmin) {
        return { ok: false, error: `Нужно ${cost} золота!` };
      }

      const nextInv = [...rpg.inventory];
      nextInv[idx] = { ...owned, upgradeLevel: owned.upgradeLevel + 1 };
      const nextRpg: RpgSaveState = { ...rpg, inventory: nextInv };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));
      const nextProf: ServerProfile = {
        ...profile,
        coins: isAdmin ? profile.coins : Math.max(0, profile.coins - cost),
        save_version: profile.save_version + 1,
      };

      setRpg(nextRpg);
      setProfile(nextProf);
      hapticNotification('success', profile.settings_json.haptics);
      queueServerSave(nextProf, nextRpg);
      return { ok: true };
    },
    [isAdmin, profile, queueServerSave, rpg]
  );

  const levelUpHero = useCallback(
    (heroId: HeroId): { ok: boolean; error?: string } => {
      const h = rpg.heroes[heroId];
      if (h.level >= 60) return { ok: false, error: 'Достигнут максимальный уровень!' };
      const cost = getHeroLevelUpCost(h.level);
      if (profile.coins < cost && !isAdmin) {
        return { ok: false, error: `Нужно ${cost} золота!` };
      }

      const nextRpg: RpgSaveState = {
        ...rpg,
        heroes: {
          ...rpg.heroes,
          [heroId]: { ...h, level: h.level + 1 },
        },
      };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));
      const nextProf: ServerProfile = {
        ...profile,
        coins: isAdmin ? profile.coins : Math.max(0, profile.coins - cost),
        save_version: profile.save_version + 1,
      };

      setRpg(nextRpg);
      setProfile(nextProf);
      hapticNotification('success', profile.settings_json.haptics);
      queueServerSave(nextProf, nextRpg);
      return { ok: true };
    },
    [isAdmin, profile, queueServerSave, rpg]
  );

  const selectHeroSkin = useCallback(
    (heroId: HeroId, skinId: SkinId) => {
      if (!(rpg.unlockedSkins[heroId] || []).includes(skinId)) return;
      const nextRpg: RpgSaveState = {
        ...rpg,
        heroes: {
          ...rpg.heroes,
          [heroId]: { ...rpg.heroes[heroId], activeSkin: skinId },
        },
      };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));
      setRpg(nextRpg);
      hapticSelection(profile.settings_json.haptics);
      queueServerSave(profile, nextRpg);
    },
    [profile, queueServerSave, rpg]
  );

  const spinGacha = useCallback(
    async (count: 1 | 10): Promise<{ ok: boolean; drops: GachaDropResult[]; error?: string }> => {
      const crystalCost = count === 10 ? 1350 : 150;
      const hasTickets = rpg.tickets >= count;
      if (!hasTickets && profile.stars < crystalCost && !isAdmin) {
        return { ok: false, drops: [], error: `Нужно ${count} билет(ов) или ${crystalCost} 💎!` };
      }

      const activeInit = initData || getTelegramInitData();
      if (activeInit) {
        try {
          const res = await postJson<{
            ok: boolean;
            profile: ServerProfile;
            drops: GachaDropResult[];
            rpg: RpgSaveState;
          }>('/api/rpg', {
            initData: activeInit,
            action: 'gacha_spin',
            count,
          });
          const merged = sanitizeRpg({ ...rpg, ...res.rpg });
          setProfile(res.profile);
          setRpg(merged);
          persistLocal(res.profile, merged);
          setSyncStatus('synced');
          return { ok: true, drops: res.drops };
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('Нужно')) return { ok: false, drops: [], error: msg };
        }
      }

      // Offline / browser preview fair RNG
      let nextTickets = hasTickets ? rpg.tickets - count : rpg.tickets;
      let nextStars = hasTickets || isAdmin ? profile.stars : Math.max(0, profile.stars - crystalCost);
      let pityEpic = rpg.pityEpic;
      let pityLegendary = rpg.pityLegendary;
      const nextInv = [...rpg.inventory];
      const nextSkins: Record<HeroId, SkinId[]> = {
        bron: [...rpg.unlockedSkins.bron],
        kvint: [...rpg.unlockedSkins.kvint],
        sola: [...rpg.unlockedSkins.sola],
        keks: [...rpg.unlockedSkins.keks],
      };
      const drops: GachaDropResult[] = [];

      for (let i = 0; i < count; i++) {
        const res = rollSingleGachaDrop({
          pityEpic,
          pityLegendary,
          unlockedSkins: nextSkins,
          uidPrefix: `loc-${i}`,
        });
        pityEpic = res.nextPityEpic;
        pityLegendary = res.nextPityLegendary;
        drops.push(res.drop);
        if (res.drop.kind === 'item' && res.drop.item) {
          nextInv.push(res.drop.item);
        } else if (res.drop.kind === 'skin' && res.drop.heroId && res.drop.skinId) {
          if (!nextSkins[res.drop.heroId].includes(res.drop.skinId)) {
            nextSkins[res.drop.heroId].push(res.drop.skinId);
          }
        } else if (res.drop.kind === 'crystals' && res.drop.amount) {
          nextStars += res.drop.amount;
        }
      }

      const nextRpg: RpgSaveState = {
        ...rpg,
        inventory: nextInv,
        unlockedSkins: nextSkins,
        tickets: nextTickets,
        pityEpic,
        pityLegendary,
      };
      nextRpg.bestPower = Math.max(nextRpg.bestPower, computeSquadPower(nextRpg));
      const nextProf: ServerProfile = { ...profile, stars: nextStars, save_version: profile.save_version + 1 };
      setRpg(nextRpg);
      setProfile(nextProf);
      persistLocal(nextProf, nextRpg);
      return { ok: true, drops };
    },
    [initData, isAdmin, persistLocal, profile, rpg]
  );

  const claimDailyReward = useCallback((): { ok: boolean; summary?: string } => {
    const today = getTodayKey();
    if (rpg.claimedDailyDate === today) return { ok: false };
    const slot = DAILY_LOGIN_REWARDS[rpg.dailyDayIndex] ?? DAILY_LOGIN_REWARDS[0];
    const nextInv = [...rpg.inventory];
    if (slot.itemId) {
      nextInv.push({
        uid: `daily-${Date.now()}`,
        itemId: slot.itemId,
        upgradeLevel: 0,
      });
    }
    const nextRpg: RpgSaveState = {
      ...rpg,
      inventory: nextInv,
      tickets: rpg.tickets + (slot.tickets || 0),
      claimedDailyDate: today,
      dailyDayIndex: (rpg.dailyDayIndex + 1) % 7,
    };
    const nextProf: ServerProfile = {
      ...profile,
      coins: profile.coins + (slot.gold || 0),
      stars: profile.stars + (slot.crystals || 0),
      save_version: profile.save_version + 1,
    };
    setRpg(nextRpg);
    setProfile(nextProf);
    queueServerSave(nextProf, nextRpg);
    return { ok: true, summary: slot.title };
  }, [profile, queueServerSave, rpg]);

  const buyShopItem = useCallback(
    async (itemId: string): Promise<{ ok: boolean; message?: string; error?: string }> => {
      const item = getShopItemById(itemId);
      if (!item) return { ok: false, error: 'Товар не найден' };
      const activeInit = initData || getTelegramInitData();

      if (item.currency === 'stars') {
        if (isTelegram && activeInit) {
          try {
            const inv = await postJson<{ ok: boolean; invoiceUrl: string }>('/api/shop', {
              initData: activeInit,
              action: 'create_stars_invoice',
              itemId,
            });
            const status = await openTelegramInvoice(inv.invoiceUrl);
            if (status !== 'paid') {
              return { ok: false, error: 'Оплата отменена' };
            }
            const claimed = await postJson<{ ok: boolean; profile: ServerProfile }>('/api/shop', {
              initData: activeInit,
              action: 'claim_stars_purchase',
              itemId,
            });
            setProfile(claimed.profile);
            persistLocal(claimed.profile, rpg);
            return { ok: true, message: `${item.title} зачислен!` };
          } catch (err) {
            return { ok: false, error: err instanceof Error ? err.message : 'Ошибка оплаты' };
          }
        }
        // Admin/browser preview fallback
        const nextProf: ServerProfile = {
          ...profile,
          coins: profile.coins + (item.rewards.coins || 0),
          stars: profile.stars + (item.rewards.stars || 0),
          lives: item.rewards.refillLives ? MAX_ENERGY : profile.lives,
          save_version: profile.save_version + 1,
        };
        setProfile(nextProf);
        persistLocal(nextProf, rpg);
        return { ok: true, message: `[Тест] ${item.title} получен!` };
      }

      // Coin purchase
      const cost = item.priceCoins || 0;
      if (profile.coins < cost && !isAdmin) {
        return { ok: false, error: `Нужно ${cost} золота!` };
      }
      if (item.rewards.refillLives && profile.lives >= MAX_ENERGY && !isAdmin) {
        return { ok: false, error: 'Энергия уже полная (5/5)!' };
      }
      if (activeInit) {
        try {
          const res = await postJson<{ ok: boolean; profile: ServerProfile }>('/api/shop', {
            initData: activeInit,
            action: 'buy_coins',
            itemId,
          });
          setProfile(res.profile);
          persistLocal(res.profile, rpg);
          return { ok: true, message: `${item.title} получен!` };
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('Недостаточно') || msg.includes('полный')) {
            return { ok: false, error: msg };
          }
        }
      }
      const nextProf: ServerProfile = {
        ...profile,
        coins: isAdmin ? profile.coins : Math.max(0, profile.coins - cost),
        stars: profile.stars + (item.rewards.stars || 0),
        lives: item.rewards.refillLives ? MAX_ENERGY : profile.lives,
        save_version: profile.save_version + 1,
      };
      setProfile(nextProf);
      persistLocal(nextProf, rpg);
      return { ok: true, message: `${item.title} получен!` };
    },
    [initData, isAdmin, isTelegram, persistLocal, profile, rpg]
  );

  const updateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      const nextSettings: GameSettings = { ...profile.settings_json, ...patch };
      hapticSelection(nextSettings.haptics);
      const nextProf: ServerProfile = {
        ...profile,
        settings_json: nextSettings,
        save_version: profile.save_version + 1,
      };
      setProfile(nextProf);
      persistLocal(nextProf, rpg);
      const activeInit = initData || getTelegramInitData();
      if (activeInit) {
        void postJson('/api/sync', {
          initData: activeInit,
          action: 'save',
          clientState: { settings_json: nextSettings, save_version: nextProf.save_version },
        }).catch(() => undefined);
      }
    },
    [initData, persistLocal, profile, rpg]
  );

  const syncNow = useCallback(async () => {
    const activeInit = initData || getTelegramInitData();
    if (!activeInit) return;
    setSyncStatus('syncing');
    try {
      const res = await postJson<{ ok: boolean; profile: ServerProfile }>('/api/rpg', {
        initData: activeInit,
        action: 'save_state',
        coins: profile.coins,
        stars: profile.stars,
        rpg,
      });
      setProfile(res.profile);
      persistLocal(res.profile, rpg);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('local');
    }
  }, [initData, persistLocal, profile.coins, profile.stars, rpg]);

  return (
    <RpgContext.Provider
      value={{
        user,
        profile,
        rpg,
        squadPower,
        isTelegram,
        isAdmin,
        isLoading,
        syncStatus,
        nextEnergyCountdown,
        dailyReady,
        startBattle,
        completeBattle,
        equipItem,
        unequipSlot,
        upgradeItem,
        levelUpHero,
        selectHeroSkin,
        spinGacha,
        claimDailyReward,
        buyShopItem,
        updateSettings,
        syncNow,
      }}
    >
      {children}
    </RpgContext.Provider>
  );
};

export function useRpg(): RpgContextValue {
  const ctx = useContext(RpgContext);
  if (!ctx) throw new Error('useRpg must be used inside RpgProvider');
  return ctx;
}
