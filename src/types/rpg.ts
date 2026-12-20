export type HeroId = 'bron' | 'kvint' | 'sola' | 'keks';

export type EquipSlot = 'weapon' | 'armor' | 'hat' | 'artifact';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type SkinId = 'base' | 'pirate' | 'noir' | 'winter' | 'cosmic';

export interface RpgEquipmentDef {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: ItemRarity;
  icon: string;
  atk: number;
  hp: number;
  def: number;
  critPct: number;
  description: string;
}

export interface OwnedEquipment {
  uid: string;
  itemId: string;
  upgradeLevel: number;
}

export interface RpgHeroState {
  level: number;
  xp: number;
  activeSkin: SkinId;
  equipped: Partial<Record<EquipSlot, string>>;
}

export interface RpgSaveState {
  heroes: Record<HeroId, RpgHeroState>;
  inventory: OwnedEquipment[];
  unlockedSkins: Record<HeroId, SkinId[]>;
  tickets: number;
  pityEpic: number;
  pityLegendary: number;
  stageStars: Record<number, number>;
  claimedDailyDate: string | null;
  dailyDayIndex: number;
  totalBattlesWon: number;
  bestPower: number;
}

export interface GachaDropResult {
  kind: 'item' | 'skin' | 'crystals' | 'gold';
  rarity: ItemRarity;
  title: string;
  subtitle: string;
  icon: string;
  item?: OwnedEquipment;
  heroId?: HeroId;
  skinId?: SkinId;
  amount?: number;
  isDuplicateSkin?: boolean;
}

export interface RpgDailyReward {
  day: number;
  title: string;
  icon: string;
  gold?: number;
  crystals?: number;
  tickets?: number;
  itemId?: string;
  isGrand?: boolean;
}

export function createDefaultRpgState(): RpgSaveState {
  return {
    heroes: {
      bron: {
        level: 1,
        xp: 0,
        activeSkin: 'base',
        equipped: { armor: 'starter-armor-bron' },
      },
      kvint: {
        level: 1,
        xp: 0,
        activeSkin: 'base',
        equipped: { weapon: 'starter-weapon-kvint' },
      },
      sola: {
        level: 1,
        xp: 0,
        activeSkin: 'base',
        equipped: { hat: 'starter-hat-sola' },
      },
      keks: {
        level: 1,
        xp: 0,
        activeSkin: 'base',
        equipped: { artifact: 'starter-art-keks' },
      },
    },
    inventory: [
      { uid: 'starter-armor-bron', itemId: 'armor_leather', upgradeLevel: 0 },
      { uid: 'starter-weapon-kvint', itemId: 'wpn_blaster', upgradeLevel: 0 },
      { uid: 'starter-hat-sola', itemId: 'hat_beret', upgradeLevel: 0 },
      { uid: 'starter-art-keks', itemId: 'art_amulet', upgradeLevel: 0 },
    ],
    unlockedSkins: {
      bron: ['base'],
      kvint: ['base'],
      sola: ['base'],
      keks: ['base'],
    },
    tickets: 3,
    pityEpic: 0,
    pityLegendary: 0,
    stageStars: {},
    claimedDailyDate: null,
    dailyDayIndex: 0,
    totalBattlesWon: 0,
    bestPower: 0,
  };
}
