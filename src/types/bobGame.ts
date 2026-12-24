export type Lang = 'ru' | 'en';
export type TabId = 'battle' | 'slot' | 'gear' | 'pass' | 'shop';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type HeroAnimState = 'idle' | 'jump' | 'shoot' | 'victory';
export type EquipSlot = 'head' | 'body' | 'weapon' | 'accessory' | 'companion';
export type SlotSymbol = 'coins' | 'cannon' | 'patrick' | 'shield' | 'gem' | 'spatula';
export type BetStep = 1 | 2 | 5;
export type ChestTier = 'common' | 'rare' | 'legendary';

export interface EquipmentItemDef {
  id: string;
  nameKey: string;
  slot: EquipSlot;
  rarity: Rarity;
  icon: string;
  tintFilter?: string;
  baseAtk: number;
  baseHp: number;
  baseCrit: number;
  sellCoins: number;
}

export interface OwnedEquipment {
  uid: string;
  itemId: string;
  upgradeLevel: number;
}

export interface StageDef {
  id: number;
  nameKey: string;
  isBoss: boolean;
  bossNameKey?: string;
  enemySprite: string;
  arenaBg: string;
  enemyHp: number;
  enemyAtk: number;
  powerReq: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  mapX: number;
  mapY: number;
}

export interface PassReward {
  coins?: number;
  gems?: number;
  energy?: number;
  itemId?: string;
}

export interface BattlePassTierDef {
  tier: number;
  free: PassReward;
  gold: PassReward;
}

export interface SpinResult {
  reels: [SlotSymbol, SlotSymbol, SlotSymbol];
  comboKind: 'coins' | 'cannon' | 'patrick' | 'shield' | 'gem' | 'spatula' | 'double' | 'miss';
  coins: number;
  gems: number;
  damage: number;
  healPct: number;
  xp: number;
  marqueeKey: string;
  marqueeVars?: Record<string, string | number>;
}

export type ActiveEventModal =
  | { type: 'none' }
  | { type: 'jackpot'; coins: number; gems: number; item?: OwnedEquipment }
  | { type: 'raid'; coins: number; gems: number; damage: number }
  | { type: 'wheel' }
  | { type: 'stage_clear'; stageId: number; isBoss: boolean; coins: number; gems: number; xp: number; item?: OwnedEquipment }
  | { type: 'defeat'; stageId: number; isBoss: boolean; powerReq: number };

export interface BobGameState {
  lang: Lang;
  coins: number;
  gems: number;
  energy: number;
  maxEnergy: number;
  energyUpdatedAt: number;
  level: number;
  xp: number;
  passXp: number;
  goldPassUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedGoldTiers: number[];
  currentStage: number;
  maxUnlockedStage: number;
  stageStars: Record<number, number>;
  skills: {
    atk: number;
    hp: number;
    crit: number;
  };
  equipped: Partial<Record<EquipSlot, string>>;
  inventory: OwnedEquipment[];
  bet: BetStep;
  streak: number;
  autoFight: boolean;
  autoSpin: boolean;
  lastWheelFreeAt: number;
}
