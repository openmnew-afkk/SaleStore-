import type {
  BetMultiplier,
  HeistHeroId,
  HeistHeroState,
  HeistSaveState,
  SlotSymbolId,
  SpinOutcome,
} from '../types/heist';

export const HEIST_HERO_ORDER: HeistHeroId[] = ['jax', 'nova', 'rex', 'pip'];

export interface HeistHeroBlueprint {
  id: HeistHeroId;
  name: string;
  role: string;
  combatStyle: 'melee' | 'ranged';
  accentHex: string;
  sprite: string;
  projectileIcon: string;
  ultName: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseCritPct: number;
  atkSpeedMs: number;
}

export const HEIST_HEROES: Record<HeistHeroId, HeistHeroBlueprint> = {
  jax: {
    id: 'jax',
    name: 'Джакс',
    role: 'Танк · Кибер-Щит',
    combatStyle: 'melee',
    accentHex: '#38BDF8',
    sprite: '/assets/neon/heroes/jax.png',
    projectileIcon: '/assets/neon/slot/sym_energy.png',
    ultName: 'Бастион Плазмы',
    baseHp: 1260,
    baseAtk: 88,
    baseDef: 48,
    baseCritPct: 12,
    atkSpeedMs: 1420,
  },
  nova: {
    id: 'nova',
    name: 'Нова',
    role: 'Ассасин · Хакер',
    combatStyle: 'ranged',
    accentHex: '#E879F9',
    sprite: '/assets/neon/heroes/nova.png',
    projectileIcon: '/assets/neon/slot/sym_crystal.png',
    ultName: 'Неоновый Шквал',
    baseHp: 780,
    baseAtk: 138,
    baseDef: 22,
    baseCritPct: 26,
    atkSpeedMs: 1120,
  },
  rex: {
    id: 'rex',
    name: 'Рекс',
    role: 'Подрывник · Пушка',
    combatStyle: 'ranged',
    accentHex: '#F97316',
    sprite: '/assets/neon/heroes/rex.png',
    projectileIcon: '/assets/neon/slot/sym_raid.png',
    ultName: 'Мега-Залп',
    baseHp: 880,
    baseAtk: 124,
    baseDef: 28,
    baseCritPct: 20,
    atkSpeedMs: 1320,
  },
  pip: {
    id: 'pip',
    name: 'Пип',
    role: 'Дрон-Магнат · Поддержка',
    combatStyle: 'ranged',
    accentHex: '#FACC15',
    sprite: '/assets/neon/heroes/pip.png',
    projectileIcon: '/assets/neon/slot/sym_gold.png',
    ultName: 'Золотой Джекпот',
    baseHp: 820,
    baseAtk: 106,
    baseDef: 26,
    baseCritPct: 18,
    atkSpeedMs: 1260,
  },
};

export interface HeistGearTier {
  label: string;
  color: string;
  border: string;
  glow: string;
}

export function getGearTier(gearLevel: number): HeistGearTier {
  if (gearLevel >= 16) {
    return { label: 'МИФИК', color: '#FF6EC7', border: '#FF6EC7', glow: 'rgba(255,110,199,0.55)' };
  }
  if (gearLevel >= 11) {
    return { label: 'ЛЕГЕНДА', color: '#FACC15', border: '#FACC15', glow: 'rgba(250,204,21,0.5)' };
  }
  if (gearLevel >= 6) {
    return { label: 'ЭПИК', color: '#C084FC', border: '#C084FC', glow: 'rgba(192,132,252,0.45)' };
  }
  if (gearLevel >= 2) {
    return { label: 'РЕДКИЙ', color: '#38BDF8', border: '#38BDF8', glow: 'rgba(56,189,248,0.45)' };
  }
  return { label: 'БАЗА', color: '#94A3B8', border: '#64748B', glow: 'rgba(148,163,184,0.35)' };
}

export function computeHeistHeroStats(heroId: HeistHeroId, state: HeistHeroState) {
  const bp = HEIST_HEROES[heroId];
  const lvl = Math.max(1, state.level);
  const starMult = Math.pow(1.28, Math.max(0, state.stars - 1));
  const gearMult = 1 + state.gearLevel * 0.14;

  const hp = Math.round((bp.baseHp + (lvl - 1) * 115) * starMult * gearMult);
  const atk = Math.round((bp.baseAtk + (lvl - 1) * 14) * starMult * gearMult);
  const def = Math.round((bp.baseDef + (lvl - 1) * 5) * starMult * gearMult);
  const critPct = Math.min(72, Math.round(bp.baseCritPct + (state.stars - 1) * 4 + state.gearLevel * 1.2));
  const power = Math.round(hp * 0.45 + atk * 4.5 + def * 3.6 + critPct * 10);

  return { maxHp: hp, atk, def, critPct, power };
}

export function computeHeistSquadPower(state: HeistSaveState): number {
  return HEIST_HERO_ORDER.reduce(
    (sum, id) => sum + computeHeistHeroStats(id, state.heroes[id]).power,
    0
  );
}

export function getHeroLevelCost(level: number): { gold: number; dust: number } {
  return {
    gold: Math.round(180 + level * level * 42),
    dust: Math.round(25 + level * 14),
  };
}

export function getHeroEvolveCost(stars: number): { shards: number; dust: number } {
  const shardTable = [0, 10, 20, 35, 60, 999];
  const dustTable = [0, 120, 280, 560, 1100, 9999];
  const idx = Math.max(1, Math.min(5, stars));
  return { shards: shardTable[idx], dust: dustTable[idx] };
}

export function getGearUpgradeCost(gearLevel: number): { gold: number; dust: number } {
  return {
    gold: Math.round(260 + gearLevel * 185),
    dust: Math.round(40 + gearLevel * 28),
  };
}

export interface HeistBuildingDef {
  id: string;
  name: string;
  icon: string;
  baseCost: number;
  mapX: number; // % on diorama (18..82)
  mapY: number; // % on diorama (36..80)
  tiers: [string, string, string];
}

export interface HeistBossDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  hp: number;
  atk: number;
  def: number;
  combatStyle: 'melee' | 'ranged';
  projectileIcon: string;
}

export interface HeistLocationDef {
  index: number;
  id: string;
  name: string;
  subtitle: string;
  bg: string;
  accentHex: string;
  boss: HeistBossDef;
  buildings: HeistBuildingDef[];
}

export const HEIST_LOCATIONS: HeistLocationDef[] = [
  {
    index: 0,
    id: 'tokyo',
    name: 'Токио-2099',
    subtitle: 'Неоновые крыши и синдикат Сёгуна',
    bg: '/assets/neon/locations/loc1_tokyo.jpg',
    accentHex: '#22D3EE',
    boss: {
      id: 'boss_tokyo',
      name: 'Сёгун-09',
      title: 'Кибер-Самурай',
      sprite: '/assets/neon/bosses/boss_tokyo.png',
      hp: 3400,
      atk: 112,
      def: 26,
      combatStyle: 'melee',
      projectileIcon: '/assets/neon/slot/sym_raid.png',
    },
    buildings: [
      { id: 't_neon', name: 'Голо-Пагода', icon: '/assets/neon/slot/sym_crystal.png', baseCost: 350, mapX: 50, mapY: 42, tiers: ['Фундамент', 'Неон-ярус', 'Пентхаус'] },
      { id: 't_bar', name: 'Кибер-Лаунж', icon: '/assets/neon/slot/sym_energy.png', baseCost: 480, mapX: 22, mapY: 54, tiers: ['Вывеска', 'VIP-зал', 'Голо-клуб'] },
      { id: 't_atm', name: 'Крипто-Терминал', icon: '/assets/neon/slot/sym_gold.png', baseCost: 620, mapX: 78, mapY: 52, tiers: ['Банкомат', 'Серверная', 'Золотой банк'] },
      { id: 't_lab', name: 'Лаб. Пыли', icon: '/assets/neon/slot/sym_dust.png', baseCost: 780, mapX: 31, mapY: 76, tiers: ['Модуль', 'Реактор', 'Синтезатор'] },
      { id: 't_gate', name: 'Неон-Портал', icon: '/assets/neon/slot/sym_safe.png', baseCost: 950, mapX: 70, mapY: 75, tiers: ['Рама', 'Канал', 'Врата босса'] },
    ],
  },
  {
    index: 1,
    id: 'vegas',
    name: 'Неоновый Вегас',
    subtitle: 'Золотой купол и клан Дона Чипа',
    bg: '/assets/neon/locations/loc2_vegas.jpg',
    accentHex: '#FACC15',
    boss: {
      id: 'boss_vegas',
      name: 'Дон Чип',
      title: 'Король Фишек',
      sprite: '/assets/neon/bosses/boss_vegas.png',
      hp: 5600,
      atk: 158,
      def: 38,
      combatStyle: 'ranged',
      projectileIcon: '/assets/neon/slot/sym_gold.png',
    },
    buildings: [
      { id: 'v_fount', name: 'Неон-Фонтаны', icon: '/assets/neon/slot/sym_crystal.png', baseCost: 900, mapX: 50, mapY: 74, tiers: ['Струи', 'Лазер-шоу', 'Алмаз-каскад'] },
      { id: 'v_palm', name: 'Золотой Бульвар', icon: '/assets/neon/slot/sym_gold.png', baseCost: 1200, mapX: 21, mapY: 64, tiers: ['Фонари', 'Неон-пальмы', 'Аллея славы'] },
      { id: 'v_dome', name: 'Купол Рулетки', icon: '/assets/neon/slot/sym_wheel.png', baseCost: 1550, mapX: 50, mapY: 42, tiers: ['Каркас', 'Свет-купол', 'Империя'] },
      { id: 'v_vip', name: 'VIP-Хранилище', icon: '/assets/neon/slot/sym_safe.png', baseCost: 1950, mapX: 79, mapY: 60, tiers: ['Сейф', 'Броне-зал', 'Форт-Вегас'] },
      { id: 'v_crown', name: 'Трон Вегаса', icon: '/assets/neon/slot/sym_jackpot.png', baseCost: 2400, mapX: 73, mapY: 39, tiers: ['Подиум', 'Корона', 'Гранд-Трон'] },
    ],
  },
  {
    index: 2,
    id: 'skycasino',
    name: 'Небесное Казино',
    subtitle: 'Орбитальный дворец Леди Рулетки',
    bg: '/assets/neon/locations/loc3_skycasino.jpg',
    accentHex: '#E879F9',
    boss: {
      id: 'boss_skycasino',
      name: 'Леди Рулетка',
      title: 'Королева Азарта',
      sprite: '/assets/neon/bosses/boss_skycasino.png',
      hp: 8200,
      atk: 212,
      def: 50,
      combatStyle: 'ranged',
      projectileIcon: '/assets/neon/slot/sym_wheel.png',
    },
    buildings: [
      { id: 's_pier', name: 'Причал Яхт', icon: '/assets/neon/slot/sym_energy.png', baseCost: 2100, mapX: 24, mapY: 75, tiers: ['Док', 'Неон-порт', 'Эскадра'] },
      { id: 's_dome', name: 'Аметист-Купол', icon: '/assets/neon/slot/sym_dust.png', baseCost: 2650, mapX: 26, mapY: 46, tiers: ['Кристалл', 'Обсерват.', 'Оазис'] },
      { id: 's_tower', name: 'Башня Ставок', icon: '/assets/neon/slot/sym_wheel.png', baseCost: 3300, mapX: 74, mapY: 47, tiers: ['Этаж I', 'VIP-башня', 'Шпиль неба'] },
      { id: 's_vault', name: 'Сейф Облаков', icon: '/assets/neon/slot/sym_safe.png', baseCost: 4050, mapX: 76, mapY: 74, tiers: ['Камера', 'Аэро-сейф', 'Хранилище'] },
      { id: 's_spire', name: 'Шпиль Фортуны', icon: '/assets/neon/slot/sym_jackpot.png', baseCost: 4900, mapX: 50, mapY: 39, tiers: ['Антенна', 'Маяк', 'Звезда'] },
    ],
  },
  {
    index: 3,
    id: 'qbank',
    name: 'Квантовый Банк',
    subtitle: 'Финальный мега-сейф Стража ZERO',
    bg: '/assets/neon/locations/loc4_qbank.jpg',
    accentHex: '#F43F5E',
    boss: {
      id: 'boss_qbank',
      name: 'Страж ZERO',
      title: 'Квантовый ИИ-Титан',
      sprite: '/assets/neon/bosses/boss_qbank.png',
      hp: 12400,
      atk: 278,
      def: 68,
      combatStyle: 'ranged',
      projectileIcon: '/assets/neon/slot/sym_energy.png',
    },
    buildings: [
      { id: 'q_ring', name: 'Плазма-Кольцо', icon: '/assets/neon/slot/sym_energy.png', baseCost: 4200, mapX: 50, mapY: 38, tiers: ['Контур', 'Резонанс', 'Сверхнова'] },
      { id: 'q_core', name: 'Ядро Кристаллов', icon: '/assets/neon/slot/sym_crystal.png', baseCost: 5200, mapX: 21, mapY: 50, tiers: ['Осколок', 'Кристалл', 'Квазар'] },
      { id: 'q_bars', name: 'Слитки Света', icon: '/assets/neon/slot/sym_gold.png', baseCost: 6500, mapX: 26, mapY: 76, tiers: ['Запас', 'Резерв', 'Золотой зал'] },
      { id: 'q_ai', name: 'Квантовый Чип', icon: '/assets/neon/slot/sym_shard.png', baseCost: 7900, mapX: 79, mapY: 50, tiers: ['Матрица', 'Ядро ИИ', 'Сверхразум'] },
      { id: 'q_door', name: 'Врата Куша', icon: '/assets/neon/slot/sym_jackpot.png', baseCost: 9600, mapX: 74, mapY: 76, tiers: ['Замок', 'Печать', 'Мега-Сейф'] },
    ],
  },
];

export function getBuildingUpgradeCost(baseCost: number, currentLevel: number, prestigeLevel: number): number {
  const prestigeMult = 1 + prestigeLevel * 0.45;
  return Math.round(baseCost * Math.pow(1.65, currentLevel) * prestigeMult);
}

export interface SlotSymbolMeta {
  id: SlotSymbolId;
  label: string;
  icon: string;
  color: string;
  weight: number;
}

export const SLOT_SYMBOL_ORDER: SlotSymbolId[] = [
  'gold',
  'dust',
  'crystal',
  'energy',
  'raid',
  'safe',
  'wheel',
  'shard',
  'jackpot',
];

export const SLOT_SYMBOLS: Record<SlotSymbolId, SlotSymbolMeta> = {
  gold: { id: 'gold', label: 'Золото', icon: '/assets/neon/slot/sym_gold.png', color: '#FACC15', weight: 28 },
  dust: { id: 'dust', label: 'Пыль', icon: '/assets/neon/slot/sym_dust.png', color: '#C084FC', weight: 22 },
  crystal: { id: 'crystal', label: 'Кристалл', icon: '/assets/neon/slot/sym_crystal.png', color: '#22D3EE', weight: 12 },
  energy: { id: 'energy', label: 'Энергия', icon: '/assets/neon/slot/sym_energy.png', color: '#38BDF8', weight: 12 },
  raid: { id: 'raid', label: 'Рейд', icon: '/assets/neon/slot/sym_raid.png', color: '#F43F5E', weight: 10 },
  safe: { id: 'safe', label: 'Сейф', icon: '/assets/neon/slot/sym_safe.png', color: '#F59E0B', weight: 7 },
  wheel: { id: 'wheel', label: 'Колесо', icon: '/assets/neon/slot/sym_wheel.png', color: '#E879F9', weight: 4 },
  shard: { id: 'shard', label: 'Чипы', icon: '/assets/neon/slot/sym_shard.png', color: '#4ADE80', weight: 4 },
  jackpot: { id: 'jackpot', label: 'ДЖЕКПОТ', icon: '/assets/neon/slot/sym_jackpot.png', color: '#FFE684', weight: 1.8 },
};

export interface JackpotWheelSegment {
  label: string;
  sublabel: string;
  color: string;
  gold: number;
  dust: number;
  crystals: number;
  energy: number;
  shards: number;
  isJackpot?: boolean;
}

export const JACKPOT_WHEEL_SEGMENTS: JackpotWheelSegment[] = [
  { label: 'МЕГА КЭШ', sublabel: '+4 500 🪙', color: '#FACC15', gold: 4500, dust: 80, crystals: 0, energy: 0, shards: 0 },
  { label: 'ПЫЛЬ', sublabel: '+350 ✨', color: '#C084FC', gold: 0, dust: 350, crystals: 0, energy: 0, shards: 0 },
  { label: 'КРИСТАЛЛЫ', sublabel: '+200 💎', color: '#22D3EE', gold: 0, dust: 0, crystals: 200, energy: 0, shards: 0 },
  { label: 'ЗАРЯД', sublabel: '+30 ⚡', color: '#38BDF8', gold: 0, dust: 0, crystals: 0, energy: 30, shards: 0 },
  { label: 'ЧИПЫ БАНДЫ', sublabel: '+25 🧩', color: '#4ADE80', gold: 0, dust: 0, crystals: 0, energy: 0, shards: 25 },
  { label: 'ГОРА ПЫЛИ', sublabel: '+500 ✨', color: '#E879F9', gold: 0, dust: 500, crystals: 0, energy: 0, shards: 0 },
  { label: 'АЛМАЗЫ', sublabel: '+500 💎', color: '#60A5FA', gold: 0, dust: 0, crystals: 500, energy: 0, shards: 0 },
  { label: 'ДЖЕКПОТ!', sublabel: '1000💎 + 5000🪙', color: '#FFE684', gold: 5000, dust: 400, crystals: 1000, energy: 25, shards: 15, isJackpot: true },
];

export const BET_MULTIPLIERS: BetMultiplier[] = [1, 2, 5, 10];

export interface HeistDailyReward {
  day: number;
  title: string;
  icon: string;
  gold: number;
  dust: number;
  crystals: number;
  energy: number;
  shards: number;
}

export const HEIST_DAILY_REWARDS: HeistDailyReward[] = [
  { day: 1, title: '+20 ⚡ · +500 🪙', icon: '/assets/neon/slot/sym_energy.png', gold: 500, dust: 60, crystals: 0, energy: 20, shards: 0 },
  { day: 2, title: '+140 ✨ Пыли', icon: '/assets/neon/slot/sym_dust.png', gold: 400, dust: 140, crystals: 0, energy: 10, shards: 0 },
  { day: 3, title: '+120 💎 · +15 ⚡', icon: '/assets/neon/slot/sym_crystal.png', gold: 600, dust: 80, crystals: 120, energy: 15, shards: 0 },
  { day: 4, title: '+10 Чипов', icon: '/assets/neon/slot/sym_shard.png', gold: 900, dust: 120, crystals: 0, energy: 15, shards: 10 },
  { day: 5, title: '+250 ✨ · +25 ⚡', icon: '/assets/neon/slot/sym_safe.png', gold: 1200, dust: 250, crystals: 80, energy: 25, shards: 0 },
  { day: 6, title: '+220 💎 · +15 🧩', icon: '/assets/neon/slot/sym_wheel.png', gold: 1800, dust: 200, crystals: 220, energy: 20, shards: 15 },
  { day: 7, title: 'МЕГА КУШ ДНЯ!', icon: '/assets/neon/slot/sym_jackpot.png', gold: 4000, dust: 450, crystals: 400, energy: 45, shards: 25 },
];

function pickWeightedSymbol(): SlotSymbolId {
  const total = SLOT_SYMBOL_ORDER.reduce((sum, id) => sum + SLOT_SYMBOLS[id].weight, 0);
  let r = Math.random() * total;
  for (const id of SLOT_SYMBOL_ORDER) {
    r -= SLOT_SYMBOLS[id].weight;
    if (r <= 0) return id;
  }
  return 'gold';
}

export function rollSlotOutcome(
  bet: BetMultiplier,
  locationTier: number,
  feverActive: boolean,
  currentFeverPct: number
): SpinOutcome {
  const locMult = 1 + locationTier * 0.45;
  const feverMult = feverActive ? 3 : 1;
  const mult = bet * locMult * feverMult;

  const r = Math.random();
  let reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  let nearMiss = false;
  let matchKind: SpinOutcome['matchKind'] = 'consolation';
  let gold = 0;
  let dust = 0;
  let crystals = 0;
  let energy = 0;
  let shardHeroId: HeistHeroId | undefined;
  let shards: number | undefined;
  let headline = 'Удача копится!';

  if (r < 0.025) {
    reels = ['jackpot', 'jackpot', 'jackpot'];
    matchKind = 'jackpot';
    gold = Math.round(1400 * mult);
    dust = Math.round(140 * mult);
    crystals = Math.round(120 * Math.max(1, bet * 0.65) * feverMult);
    energy = Math.round(6 * Math.min(bet, 5));
    headline = 'НЕОНОВЫЙ ДЖЕКПОТ!';
  } else if (r < 0.075) {
    reels = ['wheel', 'wheel', 'wheel'];
    matchKind = 'wheel';
    gold = Math.round(350 * mult);
    headline = 'КОЛЕСО ФОРТУНЫ!';
  } else if (r < 0.145) {
    reels = ['raid', 'raid', 'raid'];
    matchKind = 'raid';
    gold = Math.round(280 * mult);
    dust = Math.round(45 * mult);
    headline = 'РЕЙД НА СИНДИКАТ!';
  } else if (r < 0.215) {
    reels = ['safe', 'safe', 'safe'];
    matchKind = 'safe';
    gold = Math.round(300 * mult);
    headline = 'ВЗЛОМ СЕЙФА!';
  } else if (r < 0.36) {
    const pool: SlotSymbolId[] = ['gold', 'dust', 'crystal', 'energy', 'shard'];
    const sym = pool[Math.floor(Math.random() * pool.length)];
    reels = [sym, sym, sym];
    matchKind = 'triple';
    if (sym === 'gold') {
      gold = Math.round(460 * mult);
      headline = 'ТРОЙНОЙ КУШ!';
    } else if (sym === 'dust') {
      dust = Math.round(68 * mult);
      gold = Math.round(110 * mult);
      headline = 'ЛИВЕНЬ ПЫЛИ!';
    } else if (sym === 'crystal') {
      crystals = Math.round(42 * Math.max(1, bet * 0.7) * feverMult);
      headline = 'КРИСТАЛЬНЫЙ СРЫВ!';
    } else if (sym === 'energy') {
      energy = Math.round(6 * Math.max(1, Math.min(bet, 5)) * feverMult);
      headline = 'МЕГА ЗАРЯД!';
    } else {
      shardHeroId = HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)];
      shards = Math.max(2, Math.round(3 * Math.min(bet, 5) * (feverActive ? 2 : 1)));
      dust = Math.round(25 * mult);
      headline = 'ЧИПЫ БАНДЫ!';
    }
  } else if (r < 0.68) {
    // Double match (frequent Boinkers excitement + near-miss strobe!)
    const sym = pickWeightedSymbol();
    let third = pickWeightedSymbol();
    if (third === sym) third = sym === 'gold' ? 'dust' : 'gold';
    reels = [sym, sym, third];
    nearMiss = sym === 'jackpot' || sym === 'wheel' || sym === 'raid' || sym === 'safe' || Math.random() < 0.45;
    matchKind = 'double';
    if (sym === 'dust') {
      dust = Math.round(28 * mult);
      gold = Math.round(65 * mult);
      headline = 'ПЫЛЬ ×2!';
    } else if (sym === 'crystal') {
      crystals = Math.round(14 * Math.max(1, bet * 0.5) * feverMult);
      gold = Math.round(70 * mult);
      headline = 'КРИСТАЛЛЫ ×2!';
    } else if (sym === 'energy') {
      energy = Math.max(2, Math.round(2 * Math.min(bet, 5)));
      gold = Math.round(50 * mult);
      headline = '+ЭНЕРГИЯ!';
    } else if (sym === 'shard') {
      shardHeroId = HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)];
      shards = Math.max(1, Math.min(5, Math.round(bet * 0.6)));
      gold = Math.round(60 * mult);
      headline = 'ЧИПЫ ×2!';
    } else {
      gold = Math.round(175 * mult);
      dust = Math.round(10 * mult);
      headline = sym === 'jackpot' ? 'ПОЧТИ ДЖЕКПОТ!' : 'НЕОНОВЫЙ ВЫИГРЫШ!';
    }
  } else {
    let a = pickWeightedSymbol();
    let b = pickWeightedSymbol();
    let c = pickWeightedSymbol();
    if (a === b) b = a === 'gold' ? 'dust' : 'gold';
    if (b === c) c = b === 'crystal' ? 'energy' : 'crystal';
    reels = [a, b, c];
    matchKind = 'consolation';
    gold = Math.round(55 * mult);
    dust = Math.round(8 * mult);
    headline = 'КЭШБЭК';
  }

  const feverGain = feverActive ? 0 : Math.min(18, 7 + (bet >= 5 ? 5 : 0) + (nearMiss ? 4 : 0));
  const nextFever = feverActive ? 100 : Math.min(100, currentFeverPct + feverGain);
  const feverTriggered = !feverActive && nextFever >= 100;

  return {
    reels,
    nearMiss,
    matchKind,
    gold,
    dust,
    crystals,
    energy,
    shardHeroId,
    shards,
    feverTriggered,
    feverPct: feverTriggered ? 100 : nextFever,
    headline: feverTriggered ? 'ЛИХОРАДКА ×3!' : headline,
  };
}
