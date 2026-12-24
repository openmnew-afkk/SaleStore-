import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import localesRaw from '../locales/locales_ru_en.json';
import {
  BATTLE_PASS_25,
  computePlayerStats,
  getEquipmentDef,
  getItemUpgradeCost,
  getSkillUpgradeCost,
  getStageDef,
  getXpForNextLevel,
  LUCKY_WHEEL_SEGMENTS,
  rollChestItem,
  rollSlotSpin,
} from '../data/bobData';
import { soundFx } from '../game/soundFx';
import { hapticImpact, hapticNotification, hapticSelection, initTelegramGameApp } from '../lib/telegram';
import type {
  ActiveEventModal,
  BetStep,
  BobGameState,
  ChestTier,
  EquipSlot,
  Lang,
  OwnedEquipment,
  SpinResult,
} from '../types/bobGame';

const STORAGE_KEY = 'bob_game_v3';
const ENERGY_REGEN_MS = 3 * 60 * 1000; // +1 every 3 min
const WHEEL_FREE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const GOLD_PASS_PRICE_GEMS = 250;
const PASS_XP_PER_TIER = 180;

const LOCALES = localesRaw as Record<Lang, Record<string, string>>;

function detectInitialLang(): Lang {
  try {
    const winTg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } } }).Telegram?.WebApp;
    const code = winTg?.initDataUnsafe?.user?.language_code || navigator.language || 'ru';
    return code.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  } catch {
    return 'ru';
  }
}

function makeStarterState(): BobGameState {
  const starterItems: OwnedEquipment[] = [
    { uid: 'eq-head-1', itemId: 'head_1_cap', upgradeLevel: 0 },
    { uid: 'eq-body-1', itemId: 'body_1_tank', upgradeLevel: 0 },
    { uid: 'eq-wpn-1', itemId: 'wpn_1_slingshot', upgradeLevel: 0 },
  ];
  return {
    lang: detectInitialLang(),
    coins: 2500,
    gems: 90,
    energy: 50,
    maxEnergy: 50,
    energyUpdatedAt: Date.now(),
    level: 1,
    xp: 0,
    passXp: 120,
    goldPassUnlocked: false,
    claimedFreeTiers: [],
    claimedGoldTiers: [],
    currentStage: 1,
    maxUnlockedStage: 1,
    stageStars: {},
    skills: { atk: 1, hp: 1, crit: 1 },
    equipped: {
      head: 'eq-head-1',
      body: 'eq-body-1',
      weapon: 'eq-wpn-1',
    },
    inventory: starterItems,
    bet: 1,
    streak: 0,
    autoFight: false,
    autoSpin: false,
    lastWheelFreeAt: 0,
  };
}

function loadState(): BobGameState {
  const fallback = makeStarterState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<BobGameState>;
    return {
      ...fallback,
      ...parsed,
      skills: { ...fallback.skills, ...(parsed.skills || {}) },
      equipped: { ...fallback.equipped, ...(parsed.equipped || {}) },
      inventory: Array.isArray(parsed.inventory) && parsed.inventory.length > 0 ? parsed.inventory : fallback.inventory,
      claimedFreeTiers: Array.isArray(parsed.claimedFreeTiers) ? parsed.claimedFreeTiers : [],
      claimedGoldTiers: Array.isArray(parsed.claimedGoldTiers) ? parsed.claimedGoldTiers : [],
      stageStars: parsed.stageStars && typeof parsed.stageStars === 'object' ? parsed.stageStars : {},
    };
  } catch {
    return fallback;
  }
}

interface BobGameContextValue {
  state: BobGameState;
  stats: ReturnType<typeof computePlayerStats>;
  passLevel: number;
  passXpInTier: number;
  passXpReq: number;
  xpReq: number;
  energyCountdown: string | null;
  wheelFreeReady: boolean;
  wheelCountdown: string | null;
  hasClaimablePass: boolean;
  canAffordUpgrade: boolean;
  eventModal: ActiveEventModal;
  battleResetSeq: number;
  toast: string | null;
  t: (key: string, vars?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
  setBet: (bet: BetStep) => void;
  toggleAutoFight: () => void;
  toggleAutoSpin: () => void;
  selectStage: (stageId: number) => void;
  showToast: (msg: string) => void;
  spinSlot: () => SpinResult | null;
  addBattleRewards: (coins: number, gems: number, xp: number) => void;
  triggerStageClear: (stageId: number) => void;
  triggerStageDefeat: (stageId: number) => void;
  retryStage: () => void;
  equipItem: (uid: string) => void;
  unequipSlot: (slot: EquipSlot) => void;
  upgradeItem: (uid: string) => boolean;
  sellItem: (uid: string) => void;
  upgradeSkill: (skill: 'atk' | 'hp' | 'crit') => boolean;
  unlockGoldPass: () => boolean;
  claimPassReward: (tier: number, track: 'free' | 'gold') => boolean;
  buyChest: (tier: ChestTier) => OwnedEquipment | null;
  buyGemPack: (gemsAmount: number) => void;
  buyEnergyRefill: (kind: '25' | 'full') => boolean;
  openWheelModal: () => void;
  spinDailyWheel: (payGems: boolean) => { ok: boolean; segIndex: number; label: string } | null;
  claimEventModal: (doubleWithGems?: boolean) => void;
  closeEventModal: () => void;
}

const BobGameContext = createContext<BobGameContextValue | null>(null);

export const BobGameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<BobGameState>(() => loadState());
  const [eventModal, setEventModal] = useState<ActiveEventModal>({ type: 'none' });
  const [battleResetSeq, setBattleResetSeq] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const uidRef = useRef(Date.now());
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    initTelegramGameApp();
  }, []);

  // Auto-regenerate energy (+1 every 3 min up to 50)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setState((prev) => {
        if (prev.energy >= prev.maxEnergy) return prev;
        const elapsed = Math.max(0, now - prev.energyUpdatedAt);
        const gained = Math.floor(elapsed / ENERGY_REGEN_MS);
        if (gained <= 0) return prev;
        const nextEnergy = Math.min(prev.maxEnergy, prev.energy + gained);
        const nextTs = nextEnergy >= prev.maxEnergy ? now : prev.energyUpdatedAt + gained * ENERGY_REGEN_MS;
        return { ...prev, energy: nextEnergy, energyUpdatedAt: nextTs };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = LOCALES[state.lang] ?? LOCALES.ru;
      let str = dict[key] ?? LOCALES.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.split(`{${k}}`).join(String(v));
        }
      }
      return str;
    },
    [state.lang]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2000);
  }, []);

  const addXp = (prev: BobGameState, amount: number): Pick<BobGameState, 'level' | 'xp' | 'passXp'> => {
    let lvl = prev.level;
    let xp = prev.xp + amount;
    while (xp >= getXpForNextLevel(lvl)) {
      xp -= getXpForNextLevel(lvl);
      lvl += 1;
    }
    const passXp = Math.min(25 * PASS_XP_PER_TIER, prev.passXp + amount);
    return { level: lvl, xp, passXp };
  };

  const makeOwnedItem = useCallback((itemId: string): OwnedEquipment => {
    uidRef.current += 1;
    return { uid: `eq-${uidRef.current}`, itemId, upgradeLevel: 0 };
  }, []);

  const stats = useMemo(() => computePlayerStats(state), [state]);
  const passLevel = Math.min(25, Math.floor(state.passXp / PASS_XP_PER_TIER) + 1);
  const passXpInTier = state.passXp >= 25 * PASS_XP_PER_TIER ? PASS_XP_PER_TIER : state.passXp % PASS_XP_PER_TIER;
  const xpReq = getXpForNextLevel(state.level);

  const energyCountdown = useMemo(() => {
    if (state.energy >= state.maxEnergy) return null;
    const rem = Math.max(0, ENERGY_REGEN_MS - ((nowTick - state.energyUpdatedAt) % ENERGY_REGEN_MS));
    const sec = Math.ceil(rem / 1000);
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }, [nowTick, state.energy, state.energyUpdatedAt, state.maxEnergy]);

  const wheelFreeReady = nowTick - state.lastWheelFreeAt >= WHEEL_FREE_COOLDOWN_MS;
  const hasClaimablePass = useMemo(() => {
    for (let tier = 1; tier <= passLevel; tier++) {
      if (!state.claimedFreeTiers.includes(tier)) return true;
      if (state.goldPassUnlocked && !state.claimedGoldTiers.includes(tier)) return true;
    }
    return false;
  }, [passLevel, state.claimedFreeTiers, state.claimedGoldTiers, state.goldPassUnlocked]);
  const canAffordUpgrade = useMemo(
    () =>
      state.coins >= getSkillUpgradeCost(state.skills.atk) ||
      state.coins >= getSkillUpgradeCost(state.skills.hp) ||
      state.coins >= getSkillUpgradeCost(state.skills.crit),
    [state.coins, state.skills.atk, state.skills.crit, state.skills.hp]
  );
  const wheelCountdown = useMemo(() => {
    if (wheelFreeReady) return null;
    const rem = Math.max(0, WHEEL_FREE_COOLDOWN_MS - (nowTick - state.lastWheelFreeAt));
    const hrs = Math.floor(rem / 3600000);
    const mins = Math.floor((rem % 3600000) / 60000);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }, [nowTick, state.lastWheelFreeAt, wheelFreeReady]);

  const setLang = useCallback((lang: Lang) => {
    hapticSelection(true);
    soundFx.play('click');
    setState((p) => ({ ...p, lang }));
  }, []);

  const setBet = useCallback((bet: BetStep) => {
    hapticSelection(true);
    soundFx.play('click');
    setState((p) => ({ ...p, bet }));
  }, []);

  const toggleAutoFight = useCallback(() => {
    hapticSelection(true);
    soundFx.play('click');
    setState((p) => ({ ...p, autoFight: !p.autoFight }));
  }, []);

  const toggleAutoSpin = useCallback(() => {
    hapticSelection(true);
    soundFx.play('click');
    setState((p) => ({ ...p, autoSpin: !p.autoSpin }));
  }, []);

  const selectStage = useCallback((stageId: number) => {
    const safe = Math.max(1, Math.min(25, stageId));
    soundFx.play('click');
    setState((p) => ({ ...p, currentStage: safe }));
  }, []);

  const spinSlot = useCallback((): SpinResult | null => {
    const cur = stateRef.current;
    if (cur.energy < cur.bet) {
      soundFx.play('click');
      hapticNotification('warning', true);
      showToast(t('slot_no_energy'));
      return null;
    }
    const curStats = computePlayerStats(cur);
    const result = rollSlotSpin(cur.bet, cur.streak, curStats.atk, cur.currentStage);

    setState((prev) => {
      const nextEnergy = Math.max(0, prev.energy - prev.bet);
      const nextStreak = result.comboKind === 'miss' ? 0 : Math.min(10, prev.streak + 1);
      const nextEnergyTs = prev.energy >= prev.maxEnergy && nextEnergy < prev.maxEnergy ? Date.now() : prev.energyUpdatedAt;
      // Spatula jackpot & Patrick raid award through modal for big celebration!
      const instantCoins = result.comboKind === 'spatula' || result.comboKind === 'patrick' ? 0 : result.coins;
      const instantGems = result.comboKind === 'spatula' || result.comboKind === 'patrick' ? 0 : result.gems;
      return {
        ...prev,
        coins: prev.coins + instantCoins,
        gems: prev.gems + instantGems,
        energy: nextEnergy,
        energyUpdatedAt: nextEnergyTs,
        streak: nextStreak,
        ...addXp(prev, result.xp),
      };
    });

    if (result.comboKind === 'spatula') {
      const droppedDef = rollChestItem('rare');
      const dropped = makeOwnedItem(droppedDef.id);
      window.setTimeout(() => {
        soundFx.play('jackpot');
        hapticNotification('success', true);
        setEventModal({ type: 'jackpot', coins: result.coins, gems: result.gems, item: dropped });
      }, 1250);
    } else if (result.comboKind === 'patrick') {
      window.setTimeout(() => {
        soundFx.play('raid_boom');
        hapticNotification('success', true);
        setEventModal({ type: 'raid', coins: result.coins, gems: result.gems, damage: result.damage });
      }, 1250);
    }

    return result;
  }, [makeOwnedItem, showToast, t]);

  const addBattleRewards = useCallback((coins: number, gems: number, xp: number) => {
    setState((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      gems: prev.gems + gems,
      ...addXp(prev, xp),
    }));
  }, []);

  const triggerStageClear = useCallback((stageId: number) => {
    const def = getStageDef(stageId);
    const droppedDef = def.isBoss || Math.random() < 0.45 ? rollChestItem(def.isBoss ? 'rare' : 'common') : undefined;
    const item = droppedDef ? makeOwnedItem(droppedDef.id) : undefined;
    soundFx.play('stage_clear');
    hapticNotification('success', true);
    setState((prev) => ({
      ...prev,
      coins: prev.coins + def.rewardCoins,
      gems: prev.gems + def.rewardGems,
      stageStars: { ...prev.stageStars, [stageId]: 3 },
      maxUnlockedStage: Math.max(prev.maxUnlockedStage, Math.min(25, stageId + 1)),
      inventory: item ? [item, ...prev.inventory] : prev.inventory,
      ...addXp(prev, def.rewardXp),
    }));
    setEventModal({
      type: 'stage_clear',
      stageId,
      isBoss: def.isBoss,
      coins: def.rewardCoins,
      gems: def.rewardGems,
      xp: def.rewardXp,
      item,
    });
  }, [makeOwnedItem]);

  const triggerStageDefeat = useCallback((stageId: number) => {
    const def = getStageDef(stageId);
    soundFx.play('cannon_hit');
    hapticNotification('error', true);
    setState((prev) => ({
      ...prev,
      autoFight: false,
      autoSpin: false,
    }));
    setEventModal({
      type: 'defeat',
      stageId,
      isBoss: def.isBoss,
      powerReq: def.powerReq,
    });
  }, []);

  const retryStage = useCallback(() => {
    soundFx.play('click');
    setBattleResetSeq((s) => s + 1);
    setEventModal({ type: 'none' });
  }, []);

  const equipItem = useCallback((uid: string) => {
    const item = stateRef.current.inventory.find((i) => i.uid === uid);
    if (!item) return;
    const def = getEquipmentDef(item.itemId);
    if (!def) return;
    soundFx.play('upgrade');
    hapticImpact('light', true);
    setState((prev) => ({ ...prev, equipped: { ...prev.equipped, [def.slot]: uid } }));
  }, []);

  const unequipSlot = useCallback((slot: EquipSlot) => {
    soundFx.play('click');
    setState((prev) => {
      const next = { ...prev.equipped };
      delete next[slot];
      return { ...prev, equipped: next };
    });
  }, []);

  const upgradeItem = useCallback((uid: string): boolean => {
    const cur = stateRef.current;
    const item = cur.inventory.find((i) => i.uid === uid);
    if (!item) return false;
    const def = getEquipmentDef(item.itemId);
    if (!def) return false;
    const cost = getItemUpgradeCost(def.rarity, item.upgradeLevel);
    if (cur.coins < cost) {
      showToast(t('gear_no_coins'));
      hapticNotification('warning', true);
      return false;
    }
    soundFx.play('upgrade');
    hapticImpact('medium', true);
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      inventory: prev.inventory.map((it) => (it.uid === uid ? { ...it, upgradeLevel: it.upgradeLevel + 1 } : it)),
    }));
    showToast(t('gear_upgraded'));
    return true;
  }, [showToast, t]);

  const sellItem = useCallback((uid: string) => {
    const cur = stateRef.current;
    const item = cur.inventory.find((i) => i.uid === uid);
    if (!item) return;
    const def = getEquipmentDef(item.itemId);
    if (!def) return;
    const value = Math.round(def.sellCoins * (1 + item.upgradeLevel * 0.4));
    soundFx.play('win_coins');
    hapticImpact('light', true);
    setState((prev) => {
      const nextEq = { ...prev.equipped };
      if (nextEq[def.slot] === uid) delete nextEq[def.slot];
      return {
        ...prev,
        coins: prev.coins + value,
        equipped: nextEq,
        inventory: prev.inventory.filter((it) => it.uid !== uid),
      };
    });
    showToast(t('coins_short', { n: value.toLocaleString() }));
  }, [showToast, t]);

  const upgradeSkill = useCallback((skill: 'atk' | 'hp' | 'crit'): boolean => {
    const cur = stateRef.current;
    const cost = getSkillUpgradeCost(cur.skills[skill]);
    if (cur.coins < cost) {
      showToast(t('gear_no_coins'));
      hapticNotification('warning', true);
      return false;
    }
    soundFx.play('upgrade');
    hapticImpact('medium', true);
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      skills: { ...prev.skills, [skill]: prev.skills[skill] + 1 },
    }));
    showToast(t('gear_upgraded'));
    return true;
  }, [showToast, t]);

  const unlockGoldPass = useCallback((): boolean => {
    const cur = stateRef.current;
    if (cur.goldPassUnlocked) return true;
    if (cur.gems < GOLD_PASS_PRICE_GEMS) {
      showToast(t('shop_not_enough_gems'));
      hapticNotification('warning', true);
      return false;
    }
    soundFx.play('jackpot');
    hapticNotification('success', true);
    setState((prev) => ({ ...prev, gems: prev.gems - GOLD_PASS_PRICE_GEMS, goldPassUnlocked: true }));
    showToast(t('pass_vip_active'));
    return true;
  }, [showToast, t]);

  const claimPassReward = useCallback((tier: number, track: 'free' | 'gold'): boolean => {
    const cur = stateRef.current;
    const curPassLv = Math.min(25, Math.floor(cur.passXp / PASS_XP_PER_TIER) + 1);
    if (tier > curPassLv) return false;
    if (track === 'gold' && !cur.goldPassUnlocked) return false;
    const claimedList = track === 'free' ? cur.claimedFreeTiers : cur.claimedGoldTiers;
    if (claimedList.includes(tier)) return false;

    const def = BATTLE_PASS_25.find((x) => x.tier === tier);
    if (!def) return false;
    const reward = track === 'free' ? def.free : def.gold;
    const item = reward.itemId ? makeOwnedItem(reward.itemId) : undefined;
    soundFx.play('win_coins');
    hapticNotification('success', true);
    setState((prev) => ({
      ...prev,
      coins: prev.coins + (reward.coins || 0),
      gems: prev.gems + (reward.gems || 0),
      energy: prev.energy + (reward.energy || 0),
      inventory: item ? [item, ...prev.inventory] : prev.inventory,
      claimedFreeTiers: track === 'free' ? [...prev.claimedFreeTiers, tier] : prev.claimedFreeTiers,
      claimedGoldTiers: track === 'gold' ? [...prev.claimedGoldTiers, tier] : prev.claimedGoldTiers,
    }));
    return true;
  }, [makeOwnedItem]);

  const buyChest = useCallback((tier: ChestTier): OwnedEquipment | null => {
    const cur = stateRef.current;
    if (tier === 'common') {
      if (cur.coins < 5000) {
        showToast(t('gear_no_coins'));
        return null;
      }
    } else {
      const price = tier === 'rare' ? 120 : 320;
      if (cur.gems < price) {
        showToast(t('shop_not_enough_gems'));
        return null;
      }
    }
    const rolledDef = rollChestItem(tier);
    const owned = makeOwnedItem(rolledDef.id);
    soundFx.play('chest_open');
    hapticNotification('success', true);
    setState((prev) => ({
      ...prev,
      coins: tier === 'common' ? prev.coins - 5000 : prev.coins,
      gems: tier === 'rare' ? prev.gems - 120 : tier === 'legendary' ? prev.gems - 320 : prev.gems,
      inventory: [owned, ...prev.inventory],
    }));
    return owned;
  }, [makeOwnedItem, showToast, t]);

  const buyGemPack = useCallback((gemsAmount: number) => {
    soundFx.play('jackpot');
    hapticNotification('success', true);
    setState((prev) => ({ ...prev, gems: prev.gems + gemsAmount }));
    showToast(t('gems_short', { n: gemsAmount }));
  }, [showToast, t]);

  const buyEnergyRefill = useCallback((kind: '25' | 'full'): boolean => {
    const cur = stateRef.current;
    const cost = kind === '25' ? 20 : 50;
    if (cur.gems < cost) {
      showToast(t('shop_not_enough_gems'));
      return false;
    }
    soundFx.play('shield_heal');
    hapticNotification('success', true);
    setState((prev) => ({
      ...prev,
      gems: prev.gems - cost,
      energy: kind === '25' ? prev.energy + 25 : Math.max(prev.energy, prev.maxEnergy),
    }));
    showToast(t('energy_short', { n: kind === '25' ? 25 : 50 }));
    return true;
  }, [showToast, t]);

  const openWheelModal = useCallback(() => {
    soundFx.play('click');
    setEventModal({ type: 'wheel' });
  }, []);

  const spinDailyWheel = useCallback((payGems: boolean) => {
    const cur = stateRef.current;
    const isFree = Date.now() - cur.lastWheelFreeAt >= WHEEL_FREE_COOLDOWN_MS;
    if (!isFree && payGems && cur.gems < 40) {
      showToast(t('shop_not_enough_gems'));
      return null;
    }
    if (!isFree && !payGems) return null;

    const segIndex = Math.floor(Math.random() * LUCKY_WHEEL_SEGMENTS.length);
    const seg = LUCKY_WHEEL_SEGMENTS[segIndex];
    const dropped = seg.chest ? makeOwnedItem(rollChestItem(seg.chest).id) : undefined;

    setState((prev) => ({
      ...prev,
      gems: Math.max(0, prev.gems - (isFree ? 0 : 40) + (seg.gems || 0)),
      coins: prev.coins + (seg.coins || 0),
      energy: prev.energy + (seg.energy || 0),
      inventory: dropped ? [dropped, ...prev.inventory] : prev.inventory,
      lastWheelFreeAt: isFree ? Date.now() : prev.lastWheelFreeAt,
    }));

    return { ok: true, segIndex, label: t(seg.labelKey) };
  }, [makeOwnedItem, showToast, t]);

  const claimEventModal = useCallback((doubleWithGems = false) => {
    const m = eventModal;
    if (m.type === 'jackpot' || m.type === 'raid') {
      const mult = doubleWithGems ? 2 : 1;
      if (doubleWithGems && stateRef.current.gems < 20) {
        showToast(t('shop_not_enough_gems'));
        return;
      }
      soundFx.play('win_coins');
      hapticNotification('success', true);
      setState((prev) => ({
        ...prev,
        coins: prev.coins + m.coins * mult,
        gems: Math.max(0, prev.gems - (doubleWithGems ? 20 : 0) + m.gems * mult),
        inventory: m.type === 'jackpot' && m.item ? [m.item, ...prev.inventory] : prev.inventory,
      }));
    } else if (m.type === 'stage_clear') {
      setState((prev) => ({
        ...prev,
        currentStage: Math.min(25, m.stageId + 1),
      }));
    }
    setEventModal({ type: 'none' });
  }, [eventModal, showToast, t]);

  const closeEventModal = useCallback(() => {
    soundFx.play('click');
    setEventModal({ type: 'none' });
  }, []);

  const value: BobGameContextValue = {
    state,
    stats,
    passLevel,
    passXpInTier,
    passXpReq: PASS_XP_PER_TIER,
    xpReq,
    energyCountdown,
    wheelFreeReady,
    wheelCountdown,
    hasClaimablePass,
    canAffordUpgrade,
    eventModal,
    battleResetSeq,
    toast,
    t,
    setLang,
    setBet,
    toggleAutoFight,
    toggleAutoSpin,
    selectStage,
    showToast,
    spinSlot,
    addBattleRewards,
    triggerStageClear,
    triggerStageDefeat,
    retryStage,
    equipItem,
    unequipSlot,
    upgradeItem,
    sellItem,
    upgradeSkill,
    unlockGoldPass,
    claimPassReward,
    buyChest,
    buyGemPack,
    buyEnergyRefill,
    openWheelModal,
    spinDailyWheel,
    claimEventModal,
    closeEventModal,
  };

  return <BobGameContext.Provider value={value}>{children}</BobGameContext.Provider>;
};

export function useBobGame(): BobGameContextValue {
  const ctx = useContext(BobGameContext);
  if (!ctx) throw new Error('useBobGame must be used inside BobGameProvider');
  return ctx;
}
