import type {
  BattlePassTierDef,
  BetStep,
  BobGameState,
  ChestTier,
  EquipSlot,
  EquipmentItemDef,
  Rarity,
  SlotSymbol,
  SpinResult,
  StageDef,
} from '../types/bobGame';

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITY_STYLE: Record<
  Rarity,
  { labelKey: string; border: string; frameImg: string; bg: string; badge: string; glow: string; text: string; mult: number }
> = {
  common: {
    labelKey: 'rarity_common',
    border: '#94A3B8',
    frameImg: '/assets/bob/ult/frames/frame_common.png',
    bg: 'from-slate-300 to-slate-500',
    badge: 'bg-slate-600 text-white',
    glow: '0 0 8px rgba(148,163,184,0.35)',
    text: '#E2E8F0',
    mult: 1,
  },
  uncommon: {
    labelKey: 'rarity_uncommon',
    border: '#22C55E',
    frameImg: '/assets/bob/ult/frames/frame_uncommon.png',
    bg: 'from-emerald-300 to-emerald-600',
    badge: 'bg-emerald-600 text-white',
    glow: '0 0 12px rgba(34,197,94,0.5)',
    text: '#BBF7D0',
    mult: 1.35,
  },
  rare: {
    labelKey: 'rarity_rare',
    border: '#0EA5E9',
    frameImg: '/assets/bob/ult/frames/frame_rare.png',
    bg: 'from-sky-300 to-blue-600',
    badge: 'bg-sky-600 text-white',
    glow: '0 0 14px rgba(14,165,233,0.55)',
    text: '#BAE6FD',
    mult: 1.8,
  },
  epic: {
    labelKey: 'rarity_epic',
    border: '#A855F7',
    frameImg: '/assets/bob/ult/frames/frame_epic.png',
    bg: 'from-fuchsia-300 to-purple-700',
    badge: 'bg-purple-600 text-white',
    glow: '0 0 16px rgba(168,85,247,0.65)',
    text: '#F5D0FE',
    mult: 2.5,
  },
  legendary: {
    labelKey: 'rarity_legendary',
    border: '#F59E0B',
    frameImg: '/assets/bob/ult/frames/frame_legendary.png',
    bg: 'from-yellow-200 via-amber-400 to-orange-500',
    badge: 'bg-amber-500 text-amber-950',
    glow: '0 0 20px rgba(250,204,21,0.85)',
    text: '#FEF08A',
    mult: 3.6,
  },
};

export const EQUIP_SLOTS: EquipSlot[] = ['head', 'body', 'weapon', 'accessory', 'companion'];

// 26 unique items across 5 slots using ULTIMATE Design Pack PNGs
export const EQUIPMENT_CATALOG: EquipmentItemDef[] = [
  // HEAD (6)
  { id: 'head_1_cap', nameKey: 'item_head_1_cap', slot: 'head', rarity: 'common', icon: '/assets/bob/ult/items/head_1_cap.png', baseAtk: 10, baseHp: 85, baseCrit: 1, sellCoins: 450 },
  { id: 'head_2_helmet', nameKey: 'item_head_2_helmet', slot: 'head', rarity: 'uncommon', icon: '/assets/bob/ult/items/head_2_helmet.png', baseAtk: 18, baseHp: 150, baseCrit: 2, sellCoins: 950 },
  { id: 'head_3_bandana', nameKey: 'item_head_3_bandana', slot: 'head', rarity: 'rare', icon: '/assets/bob/ult/items/head_3_bandana.png', baseAtk: 34, baseHp: 250, baseCrit: 3, sellCoins: 1850 },
  { id: 'head_4_cyber', nameKey: 'item_head_4_cyber', slot: 'head', rarity: 'epic', icon: '/assets/bob/ult/items/head_4_cyber.png', baseAtk: 56, baseHp: 420, baseCrit: 5, sellCoins: 3600 },
  { id: 'head_5_pirate', nameKey: 'item_head_5_pirate', slot: 'head', rarity: 'epic', icon: '/assets/bob/ult/items/head_5_pirate.png', baseAtk: 68, baseHp: 460, baseCrit: 6, sellCoins: 4200 },
  { id: 'head_6_crown', nameKey: 'item_head_6_crown', slot: 'head', rarity: 'legendary', icon: '/assets/bob/ult/items/head_6_crown.png', baseAtk: 96, baseHp: 700, baseCrit: 8, sellCoins: 7800 },

  // BODY (6)
  { id: 'body_1_tank', nameKey: 'item_body_1_tank', slot: 'body', rarity: 'common', icon: '/assets/bob/ult/items/body_1_tank.png', baseAtk: 6, baseHp: 130, baseCrit: 0, sellCoins: 450 },
  { id: 'body_2_camo', nameKey: 'item_body_2_camo', slot: 'body', rarity: 'uncommon', icon: '/assets/bob/ult/items/body_2_camo.png', baseAtk: 14, baseHp: 240, baseCrit: 1, sellCoins: 980 },
  { id: 'body_3_hawaii', nameKey: 'item_body_3_hawaii', slot: 'body', rarity: 'rare', icon: '/assets/bob/ult/items/body_3_hawaii.png', baseAtk: 26, baseHp: 410, baseCrit: 2, sellCoins: 1950 },
  { id: 'body_4_leather', nameKey: 'item_body_4_leather', slot: 'body', rarity: 'rare', icon: '/assets/bob/ult/items/body_4_leather.png', baseAtk: 34, baseHp: 500, baseCrit: 3, sellCoins: 2400 },
  { id: 'body_5_cyber', nameKey: 'item_body_5_cyber', slot: 'body', rarity: 'epic', icon: '/assets/bob/ult/items/body_5_cyber.png', baseAtk: 48, baseHp: 720, baseCrit: 4, sellCoins: 4100 },
  { id: 'body_6_gold', nameKey: 'item_body_6_gold', slot: 'body', rarity: 'legendary', icon: '/assets/bob/ult/items/body_6_gold.png', baseAtk: 84, baseHp: 1080, baseCrit: 7, sellCoins: 8200 },

  // WEAPON (6)
  { id: 'wpn_1_slingshot', nameKey: 'item_wpn_1_slingshot', slot: 'weapon', rarity: 'common', icon: '/assets/bob/ult/items/wpn_1_slingshot.png', baseAtk: 26, baseHp: 40, baseCrit: 2, sellCoins: 500 },
  { id: 'wpn_2_blaster', nameKey: 'item_wpn_2_blaster', slot: 'weapon', rarity: 'uncommon', icon: '/assets/bob/ult/items/wpn_2_blaster.png', baseAtk: 42, baseHp: 70, baseCrit: 3, sellCoins: 1100 },
  { id: 'wpn_3_shotgun', nameKey: 'item_wpn_3_shotgun', slot: 'weapon', rarity: 'rare', icon: '/assets/bob/ult/items/wpn_3_shotgun.png', baseAtk: 68, baseHp: 120, baseCrit: 5, sellCoins: 2150 },
  { id: 'wpn_4_plasma', nameKey: 'item_wpn_4_plasma', slot: 'weapon', rarity: 'epic', icon: '/assets/bob/ult/items/wpn_4_plasma.png', baseAtk: 108, baseHp: 185, baseCrit: 7, sellCoins: 4100 },
  { id: 'wpn_5_gatling', nameKey: 'item_wpn_5_gatling', slot: 'weapon', rarity: 'epic', icon: '/assets/bob/ult/items/wpn_5_gatling.png', baseAtk: 138, baseHp: 225, baseCrit: 9, sellCoins: 5200 },
  { id: 'wpn_6_dragon', nameKey: 'item_wpn_6_dragon', slot: 'weapon', rarity: 'legendary', icon: '/assets/bob/ult/items/wpn_6_dragon.png', baseAtk: 210, baseHp: 350, baseCrit: 13, sellCoins: 9800 },

  // ACCESSORY (6)
  { id: 'acc_1_neon', nameKey: 'item_acc_1_neon', slot: 'accessory', rarity: 'common', icon: '/assets/bob/ult/items/acc_1_neon.png', baseAtk: 12, baseHp: 75, baseCrit: 2, sellCoins: 500 },
  { id: 'acc_2_aviator', nameKey: 'item_acc_2_aviator', slot: 'accessory', rarity: 'uncommon', icon: '/assets/bob/ult/items/acc_2_aviator.png', baseAtk: 22, baseHp: 130, baseCrit: 3, sellCoins: 1000 },
  { id: 'acc_3_tooth', nameKey: 'item_acc_3_tooth', slot: 'accessory', rarity: 'rare', icon: '/assets/bob/ult/items/acc_3_tooth.png', baseAtk: 38, baseHp: 220, baseCrit: 5, sellCoins: 2050 },
  { id: 'acc_4_chain', nameKey: 'item_acc_4_chain', slot: 'accessory', rarity: 'epic', icon: '/assets/bob/ult/items/acc_4_chain.png', baseAtk: 56, baseHp: 320, baseCrit: 6, sellCoins: 3900 },
  { id: 'acc_5_grill', nameKey: 'item_acc_5_grill', slot: 'accessory', rarity: 'epic', icon: '/assets/bob/ult/items/acc_5_grill.png', baseAtk: 66, baseHp: 380, baseCrit: 8, sellCoins: 4600 },
  { id: 'acc_6_pendant', nameKey: 'item_acc_6_pendant', slot: 'accessory', rarity: 'legendary', icon: '/assets/bob/ult/items/acc_6_pendant.png', baseAtk: 95, baseHp: 560, baseCrit: 11, sellCoins: 8400 },

  // COMPANION (2)
  { id: 'comp_pat_r', nameKey: 'item_comp_pat_r', slot: 'companion', rarity: 'rare', icon: '/assets/bob/ult/heroes/patrick_idle.png', baseAtk: 48, baseHp: 280, baseCrit: 3, sellCoins: 2300 },
  { id: 'comp_pat_l', nameKey: 'item_comp_pat_l', slot: 'companion', rarity: 'legendary', icon: '/assets/bob/ult/heroes/patrick_shoot.png', baseAtk: 128, baseHp: 680, baseCrit: 9, sellCoins: 8800 },
];

export function getEquipmentDef(itemId: string): EquipmentItemDef | undefined {
  return EQUIPMENT_CATALOG.find((it) => it.id === itemId);
}

export const SLOT_SYMBOLS: Record<SlotSymbol, { id: SlotSymbol; labelKey: string; icon: string; weight: number }> = {
  coins: { id: 'coins', labelKey: 'sym_coins', icon: '/assets/bob/ult/currency/cur_coins.png', weight: 28 },
  cannon: { id: 'cannon', labelKey: 'sym_cannon', icon: '/assets/bob/slot/cannon.png', weight: 22 },
  shield: { id: 'shield', labelKey: 'sym_shield', icon: '/assets/bob/slot/shield.png', weight: 16 },
  patrick: { id: 'patrick', labelKey: 'sym_patrick', icon: '/assets/bob/ult/heroes/patrick_idle.png', weight: 14 },
  gem: { id: 'gem', labelKey: 'sym_gem', icon: '/assets/bob/ult/currency/cur_gem.png', weight: 12 },
  spatula: { id: 'spatula', labelKey: 'sym_spatula', icon: '/assets/bob/ult/currency/cur_spatula.png', weight: 8 },
};

export const SLOT_SYMBOL_LIST: SlotSymbol[] = ['coins', 'cannon', 'patrick', 'shield', 'gem', 'spatula'];

const BOSS_META: Record<number, { nameKey: string; sprite: string }> = {
  5: { nameKey: 'boss_crab', sprite: '/assets/bob/ult/enemies/enemy_crab.png' },
  10: { nameKey: 'boss_jelly', sprite: '/assets/bob/ult/enemies/enemy_jelly.png' },
  15: { nameKey: 'boss_plankton', sprite: '/assets/bob/ult/enemies/enemy_plankton.png' },
  20: { nameKey: 'boss_octopus', sprite: '/assets/bob/ult/enemies/boss_octopus.png' },
  25: { nameKey: 'boss_mecha_shark', sprite: '/assets/bob/ult/enemies/boss_mecha_shark.png' },
};

const ENEMY_POOL = [
  '/assets/bob/ult/enemies/enemy_jelly.png',
  '/assets/bob/ult/enemies/enemy_crab.png',
  '/assets/bob/ult/enemies/enemy_shark.png',
  '/assets/bob/ult/enemies/enemy_plankton.png',
];

function arenaForStage(id: number): string {
  if (id <= 6) return '/assets/bob/ult/bg/arena_reef.jpg';
  if (id <= 12) return '/assets/bob/ult/bg/arena_vault.jpg';
  if (id <= 18) return '/assets/bob/ult/bg/arena_casino.jpg';
  return '/assets/bob/ult/bg/arena_ship.jpg';
}

const MAP_PATH_X = [50, 74, 52, 26, 56, 78, 50, 22, 46, 76, 54, 24, 50, 78, 52, 24, 48, 76, 52, 24, 50, 76, 48, 22, 50];

export const STAGES_25: StageDef[] = Array.from({ length: 25 }, (_, i) => {
  const id = i + 1;
  const isBoss = id % 5 === 0;
  const boss = BOSS_META[id];
  const yPct = Math.round((89 - (i / 24) * 79) * 10) / 10;
  return {
    id,
    nameKey: 'stage_prefix',
    isBoss,
    bossNameKey: boss?.nameKey,
    enemySprite: boss ? boss.sprite : ENEMY_POOL[i % ENEMY_POOL.length],
    arenaBg: arenaForStage(id),
    enemyHp: Math.round((460 + i * 320 + Math.pow(i, 2.35) * 38) * (isBoss ? (id === 25 ? 2.8 : 2.15) : 1)),
    enemyAtk: Math.round((28 + i * 16 + Math.pow(i, 1.75) * 4) * (isBoss ? 1.45 : 1)),
    powerReq: Math.round(520 + i * 480 + Math.pow(i, 2.15) * 28 + (isBoss ? 600 : 0)),
    rewardCoins: Math.round((850 + i * 520 + i * i * 45) * (isBoss ? 2.6 : 1)),
    rewardGems: isBoss ? 30 + id : id % 3 === 0 ? 12 : 6,
    rewardXp: isBoss ? 160 + id * 8 : 65 + id * 5,
    mapX: MAP_PATH_X[i] ?? 50,
    mapY: yPct,
  };
});

export function getStageDef(stageId: number): StageDef {
  return STAGES_25[Math.max(0, Math.min(24, stageId - 1))];
}

export const BATTLE_PASS_25: BattlePassTierDef[] = Array.from({ length: 25 }, (_, i) => {
  const tier = i + 1;
  if (tier === 25) {
    return {
      tier,
      free: { coins: 18000, gems: 45 },
      gold: { itemId: 'wpn_6_dragon', gems: 150 },
    };
  }
  return {
    tier,
    free:
      tier % 4 === 0
        ? { energy: 15 + Math.floor(tier / 2) }
        : tier % 3 === 0
        ? { gems: 10 + Math.floor(tier / 2) }
        : { coins: 1200 + tier * 550 },
    gold:
      tier === 10
        ? { itemId: 'head_5_pirate', gems: 40 }
        : tier === 15
        ? { itemId: 'comp_pat_l', gems: 50 }
        : tier === 20
        ? { itemId: 'body_6_gold', gems: 75 }
        : tier % 2 === 0
        ? { gems: 25 + tier * 2, coins: 1500 + tier * 300 }
        : { coins: 3500 + tier * 700, energy: 20 },
  };
});

export interface WheelSegment {
  labelKey: string;
  color: string;
  coins?: number;
  gems?: number;
  energy?: number;
  chest?: ChestTier;
}

export const LUCKY_WHEEL_SEGMENTS: WheelSegment[] = [
  { labelKey: 'wheel_seg_coins_s', color: '#FFD633', coins: 1500 },
  { labelKey: 'wheel_seg_gems_s', color: '#38BDF8', gems: 15 },
  { labelKey: 'wheel_seg_energy', color: '#4ADE80', energy: 15 },
  { labelKey: 'wheel_seg_coins_m', color: '#FB923C', coins: 4000 },
  { labelKey: 'wheel_seg_gems_m', color: '#A855F7', gems: 40 },
  { labelKey: 'wheel_seg_chest', color: '#F43F5E', chest: 'rare' },
  { labelKey: 'wheel_seg_energy_l', color: '#2DD4BF', energy: 30 },
  { labelKey: 'wheel_seg_jackpot', color: '#FACC15', gems: 100 },
];

export function getSkillUpgradeCost(level: number): number {
  return Math.round(450 + level * level * 160);
}

export function getItemUpgradeCost(rarity: Rarity, upgradeLevel: number): number {
  const mult = RARITY_STYLE[rarity].mult;
  return Math.round((500 + upgradeLevel * 380) * mult);
}

export function getXpForNextLevel(level: number): number {
  return Math.round(120 + level * 65);
}

export function computePlayerStats(state: BobGameState) {
  let atk = 5 + state.skills.atk * 8 + (state.level - 1) * 6;
  let maxHp = 285 + state.skills.hp * 80 + (state.level - 1) * 35;
  let crit = 7 + state.skills.crit * 2;

  for (const uid of Object.values(state.equipped)) {
    if (!uid) continue;
    const owned = state.inventory.find((i) => i.uid === uid);
    if (!owned) continue;
    const def = getEquipmentDef(owned.itemId);
    if (!def) continue;
    const mult = 1 + owned.upgradeLevel * 0.16;
    atk += Math.round(def.baseAtk * mult);
    maxHp += Math.round(def.baseHp * mult);
    crit += def.baseCrit + owned.upgradeLevel * 0.4;
  }

  crit = Math.min(75, Math.round(crit * 10) / 10);
  const power = Math.round(atk * 4.5 + maxHp * 0.48 + crit * 12);
  return { atk: Math.round(atk), maxHp: Math.round(maxHp), crit, power };
}

export function rollChestItem(chestTier: ChestTier): EquipmentItemDef {
  const r = Math.random();
  let rarity: Rarity = 'common';
  if (chestTier === 'common') {
    rarity = r < 0.08 ? 'rare' : r < 0.36 ? 'uncommon' : 'common';
  } else if (chestTier === 'rare') {
    rarity = r < 0.12 ? 'legendary' : r < 0.42 ? 'epic' : 'rare';
  } else {
    rarity = r < 0.48 ? 'legendary' : 'epic';
  }
  const pool = EQUIPMENT_CATALOG.filter((it) => it.rarity === rarity);
  if (pool.length === 0) return EQUIPMENT_CATALOG[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickRandomSymbol(): SlotSymbol {
  const total = SLOT_SYMBOL_LIST.reduce((s, id) => s + SLOT_SYMBOLS[id].weight, 0);
  let r = Math.random() * total;
  for (const id of SLOT_SYMBOL_LIST) {
    r -= SLOT_SYMBOLS[id].weight;
    if (r <= 0) return id;
  }
  return 'coins';
}

export function rollSlotSpin(bet: BetStep, streak: number, playerAtk: number, stageId: number): SpinResult {
  const streakMult = 1 + Math.min(0.8, streak * 0.08);
  const stageMult = 1 + (stageId - 1) * 0.12;
  const mult = bet * streakMult * stageMult;
  const r = Math.random();

  if (r < 0.055) {
    const coins = Math.round(2800 * mult);
    const gems = Math.round(22 * bet);
    return { reels: ['spatula', 'spatula', 'spatula'], comboKind: 'spatula', coins, gems, damage: Math.round(playerAtk * 2.4), healPct: 0, xp: 45 * bet, marqueeKey: 'slot_marquee_spatula' };
  }
  if (r < 0.13) {
    const coins = Math.round(1600 * mult);
    const gems = Math.round(10 * bet);
    const damage = Math.round(playerAtk * (2.6 + bet * 0.35));
    return { reels: ['patrick', 'patrick', 'patrick'], comboKind: 'patrick', coins, gems, damage, healPct: 0, xp: 40 * bet, marqueeKey: 'slot_marquee_patrick' };
  }
  if (r < 0.22) {
    const damage = Math.round(playerAtk * (2.2 + bet * 0.45));
    return { reels: ['cannon', 'cannon', 'cannon'], comboKind: 'cannon', coins: Math.round(320 * mult), gems: 0, damage, healPct: 0, xp: 24 * bet, marqueeKey: 'slot_marquee_cannon', marqueeVars: { dmg: damage.toLocaleString() } };
  }
  if (r < 0.3) {
    const amt = Math.round(14 * bet);
    return { reels: ['gem', 'gem', 'gem'], comboKind: 'gem', coins: Math.round(240 * mult), gems: amt, damage: 0, healPct: 0, xp: 24 * bet, marqueeKey: 'slot_marquee_gem', marqueeVars: { amt } };
  }
  if (r < 0.38) {
    return { reels: ['shield', 'shield', 'shield'], comboKind: 'shield', coins: Math.round(280 * mult), gems: 0, damage: 0, healPct: 30, xp: 22 * bet, marqueeKey: 'slot_marquee_shield' };
  }
  if (r < 0.5) {
    const amt = Math.round(1250 * mult);
    return { reels: ['coins', 'coins', 'coins'], comboKind: 'coins', coins: amt, gems: 0, damage: 0, healPct: 0, xp: 20 * bet, marqueeKey: 'slot_marquee_coins', marqueeVars: { amt: amt.toLocaleString() } };
  }
  if (r < 0.8) {
    const sym = pickRandomSymbol();
    let other = pickRandomSymbol();
    if (other === sym) other = sym === 'coins' ? 'cannon' : 'coins';
    const coins = Math.round(420 * mult);
    const damage = sym === 'cannon' || sym === 'patrick' ? Math.round(playerAtk * 1.15) : 0;
    const gems = sym === 'gem' ? 3 * bet : 0;
    const healPct = sym === 'shield' ? 12 : 0;
    return {
      reels: [sym, sym, other],
      comboKind: 'double',
      coins,
      gems,
      damage,
      healPct,
      xp: 12 * bet,
      marqueeKey: 'slot_marquee_double',
      marqueeVars: { amt: `+${coins.toLocaleString()}` },
    };
  }
  const a = pickRandomSymbol();
  let b = pickRandomSymbol();
  let c = pickRandomSymbol();
  if (a === b) b = a === 'coins' ? 'shield' : 'coins';
  if (b === c) c = b === 'gem' ? 'cannon' : 'gem';
  return {
    reels: [a, b, c],
    comboKind: 'miss',
    coins: Math.round(160 * mult),
    gems: 0,
    damage: Math.round(playerAtk * 0.45),
    healPct: 0,
    xp: 8 * bet,
    marqueeKey: 'slot_marquee_miss',
  };
}
