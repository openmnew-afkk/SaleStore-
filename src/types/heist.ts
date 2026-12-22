export type HeistHeroId = 'jax' | 'nova' | 'rex' | 'pip';

export type SlotSymbolId =
  | 'gold'
  | 'dust'
  | 'crystal'
  | 'energy'
  | 'raid'
  | 'safe'
  | 'wheel'
  | 'shard'
  | 'jackpot';

export type BetMultiplier = 1 | 2 | 5 | 10;

export interface HeistHeroState {
  level: number;
  stars: number; // 1..5
  shards: number;
  gearLevel: number; // 0..20
}

export interface HeistSaveState {
  dust: number;
  fever: number; // 0..100
  feverUntil: number; // epoch ms
  vaultCoins: number;
  vaultCrystals: number;
  vaultDust: number;
  locationIndex: number; // 0..3
  prestigeLevel: number; // cycles after beating location 4
  buildingLevels: number[]; // length 5, each 0..3
  bossDefeatedOnLocation: boolean;
  heroes: Record<HeistHeroId, HeistHeroState>;
  totalSpins: number;
  totalRaidsWon: number;
  jackpotsHit: number;
  dailyLastClaimDate: string | null;
  dailyDayIndex: number; // 0..6
  betMultiplier: BetMultiplier;
}

export interface SpinOutcome {
  reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  nearMiss: boolean;
  matchKind: 'jackpot' | 'wheel' | 'raid' | 'safe' | 'triple' | 'double' | 'consolation';
  gold: number;
  dust: number;
  crystals: number;
  energy: number;
  shardHeroId?: HeistHeroId;
  shards?: number;
  feverTriggered: boolean;
  feverPct: number;
  headline: string;
}

export interface WheelSpinResult {
  segmentIndex: number;
  label: string;
  gold: number;
  dust: number;
  crystals: number;
  energy: number;
  shardHeroId?: HeistHeroId;
  shards?: number;
  isJackpot?: boolean;
}

export interface SafePickResult {
  pickIndex: number;
  rewards: Array<{
    gold: number;
    dust: number;
    crystals: number;
    energy: number;
    shardHeroId?: HeistHeroId;
    shards?: number;
    label: string;
  }>;
}

export function createDefaultHeistState(): HeistSaveState {
  return {
    dust: 160,
    fever: 18,
    feverUntil: 0,
    vaultCoins: 600,
    vaultCrystals: 80,
    vaultDust: 90,
    locationIndex: 0,
    prestigeLevel: 0,
    buildingLevels: [0, 0, 0, 0, 0],
    bossDefeatedOnLocation: false,
    heroes: {
      jax: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      nova: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      rex: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
      pip: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
    },
    totalSpins: 0,
    totalRaidsWon: 0,
    jackpotsHit: 0,
    dailyLastClaimDate: null,
    dailyDayIndex: 0,
    betMultiplier: 1,
  };
}
