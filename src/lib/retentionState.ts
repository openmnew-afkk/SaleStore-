import type { SpecialKind } from '../data/levels';

export interface RewardPayload {
  coins?: number;
  stars?: number;
  refillLives?: boolean;
  hammer?: number;
  glove?: number;
  shuffle?: number;
}

export interface DailyRewardSlot {
  day: number;
  title: string;
  badge: string;
  icon: string;
  reward: RewardPayload;
  isGrand?: boolean;
}

export interface SpinSegment {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  reward: RewardPayload;
}

export interface RetentionState {
  winStreak: number;
  chestWins: number;
  dailyDayIndex: number;
  lastDailyClaimDate: string | null;
  freeSpins: number;
  lastDailySpinDate: string | null;
  passXp: number;
  passPremium: boolean;
  claimedFreeTiers: number[];
  claimedPremiumTiers: number[];
}

export interface StarPassRewardSpec {
  label: string;
  sublabel?: string;
  icon: string;
  reward: RewardPayload;
}

export interface StarPassTier {
  tier: number;
  xpRequired: number;
  free: StarPassRewardSpec;
  premium: StarPassRewardSpec;
  isGrand?: boolean;
}

export const STAR_PASS_MAX_XP = 10;
export const STAR_PASS_PRICE_COINS = 1200;

export const STAR_PASS_TIERS: StarPassTier[] = [
  {
    tier: 1,
    xpRequired: 1,
    free: { label: '150', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 150 } },
    premium: { label: '400', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 400 } },
  },
  {
    tier: 2,
    xpRequired: 2,
    free: { label: '+1', sublabel: 'Молоток', icon: '/assets/ui/icon_hammer.png', reward: { hammer: 1 } },
    premium: { label: '5/5', sublabel: 'Жизни', icon: '/assets/ui/icon_heart.png', reward: { refillLives: true } },
  },
  {
    tier: 3,
    xpRequired: 3,
    free: { label: '+1 ★', sublabel: 'энергии', icon: '/assets/ui/icon_star.png', reward: { stars: 1 } },
    premium: { label: '+2', sublabel: 'Молотка', icon: '/assets/ui/icon_hammer.png', reward: { hammer: 2 } },
  },
  {
    tier: 4,
    xpRequired: 4,
    free: { label: '+1', sublabel: 'Перчатка', icon: '/assets/ui/icon_glove.png', reward: { glove: 1 } },
    premium: { label: '+2 ★', sublabel: 'энергии', icon: '/assets/ui/icon_star.png', reward: { stars: 2 } },
  },
  {
    tier: 5,
    xpRequired: 5,
    free: { label: '300', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 300 } },
    premium: { label: '+2', sublabel: 'Перчатки', icon: '/assets/ui/icon_glove.png', reward: { glove: 2 } },
  },
  {
    tier: 6,
    xpRequired: 6,
    free: { label: '+1', sublabel: 'Микс', icon: '/assets/ui/icon_shuffle.png', reward: { shuffle: 1 } },
    premium: { label: '750', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 750 } },
  },
  {
    tier: 7,
    xpRequired: 7,
    free: { label: '+2 ★', sublabel: 'энергии', icon: '/assets/ui/icon_star.png', reward: { stars: 2 } },
    premium: { label: '+3', sublabel: 'Микса', icon: '/assets/ui/icon_shuffle.png', reward: { shuffle: 3 } },
  },
  {
    tier: 8,
    xpRequired: 8,
    free: { label: '500', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 500 } },
    premium: { label: '+3 ★', sublabel: 'энергии', icon: '/assets/ui/icon_star.png', reward: { stars: 3 } },
  },
  {
    tier: 9,
    xpRequired: 9,
    free: { label: 'Дуэт', sublabel: 'Молот+Перч.', icon: '/assets/match3/star_booster_bomb.png', reward: { hammer: 1, glove: 1 } },
    premium: { label: '1 200', sublabel: 'монет', icon: '/assets/ui/icon_coin.png', reward: { coins: 1200, refillLives: true } },
  },
  {
    tier: 10,
    xpRequired: 10,
    free: {
      label: '1 000',
      sublabel: '+ 3★',
      icon: '/assets/ui/shop_chest.png',
      reward: { coins: 1000, stars: 3 },
    },
    premium: {
      label: 'КЕКС + 2500',
      sublabel: 'Аватар и сундук',
      icon: '/assets/characters/medallion_keks.png',
      reward: { coins: 2500, stars: 6, hammer: 3, glove: 3, shuffle: 3, refillLives: true },
    },
    isGrand: true,
  },
];

export function countClaimablePassRewards(state: RetentionState): number {
  let count = 0;
  for (const t of STAR_PASS_TIERS) {
    if (state.passXp >= t.xpRequired) {
      if (!state.claimedFreeTiers.includes(t.tier)) count += 1;
      if (state.passPremium && !state.claimedPremiumTiers.includes(t.tier)) count += 1;
    }
  }
  return count;
}

export const DAILY_REWARDS: DailyRewardSlot[] = [
  {
    day: 1,
    title: '×100 монет',
    badge: 'Старт',
    icon: '/assets/ui/icon_coin.png',
    reward: { coins: 100 },
  },
  {
    day: 2,
    title: '+1 ★',
    badge: 'Энергия',
    icon: '/assets/ui/icon_star.png',
    reward: { stars: 1 },
  },
  {
    day: 3,
    title: 'Подарок ×1',
    badge: 'Сюрприз',
    icon: '/assets/ui/icon_gift.png',
    reward: { hammer: 1, coins: 120 },
  },
  {
    day: 4,
    title: '+10 крист.',
    badge: 'Бонус',
    icon: '/assets/match3/star_gem_pink.png',
    reward: { coins: 200 },
  },
  {
    day: 5,
    title: 'Бомба ×1',
    badge: 'Бустер',
    icon: '/assets/match3/star_booster_bomb.png',
    reward: { glove: 1, shuffle: 1 },
  },
  {
    day: 6,
    title: '×250 монет',
    badge: 'Клад',
    icon: '/assets/ui/icon_coin.png',
    reward: { coins: 250 },
  },
  {
    day: 7,
    title: '+500 монет · +3 ★ · +1 Молоток',
    badge: 'МЕГА-СУНДУК',
    icon: '/assets/ui/shop_chest.png',
    reward: { coins: 500, stars: 3, hammer: 1 },
    isGrand: true,
  },
];

export const SPIN_SEGMENTS: SpinSegment[] = [
  {
    id: 'coins_100',
    label: '+100 монет',
    shortLabel: '100',
    color: '#6366F1',
    reward: { coins: 100 },
  },
  {
    id: 'star_1',
    label: '+1 ★ энергии',
    shortLabel: '+1 ★',
    color: '#A855F7',
    reward: { stars: 1 },
  },
  {
    id: 'hammer_1',
    label: '+1 Молоток',
    shortLabel: 'Молот',
    color: '#EC4899',
    reward: { hammer: 1 },
  },
  {
    id: 'coins_250',
    label: '+250 монет',
    shortLabel: '250',
    color: '#0EA5E9',
    reward: { coins: 250 },
  },
  {
    id: 'glove_1',
    label: '+1 Перчатка',
    shortLabel: 'Перч.',
    color: '#10B981',
    reward: { glove: 1 },
  },
  {
    id: 'jackpot_stars',
    label: 'Джекпот: +2 ★',
    shortLabel: '2 ★!',
    color: '#F59E0B',
    reward: { stars: 2 },
  },
];

export const CHEST_REWARD: RewardPayload = {
  coins: 250,
  stars: 1,
  hammer: 1,
};

export function getWinStreakBoosters(winStreak: number): SpecialKind[] {
  if (winStreak <= 0) return [];
  if (winStreak === 1) return ['rocket_h'];
  if (winStreak === 2) return ['rocket_h', 'bomb'];
  return ['rocket_h', 'bomb', 'rainbow'];
}

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function canClaimDaily(state: RetentionState): boolean {
  return state.lastDailyClaimDate !== getTodayDateKey();
}

function storageKey(userKey: string): string {
  return `star_nest_retention_v1_${userKey || 'guest'}`;
}

export function loadRetentionState(userKey: string): RetentionState {
  const today = getTodayDateKey();
  const fallback: RetentionState = {
    winStreak: 0,
    chestWins: 0,
    dailyDayIndex: 0,
    lastDailyClaimDate: null,
    freeSpins: 1,
    lastDailySpinDate: today,
    passXp: 0,
    passPremium: false,
    claimedFreeTiers: [],
    claimedPremiumTiers: [],
  };

  try {
    const raw = window.localStorage.getItem(storageKey(userKey));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<RetentionState>;
    const state: RetentionState = {
      winStreak: typeof parsed.winStreak === 'number' ? Math.max(0, parsed.winStreak) : 0,
      chestWins: typeof parsed.chestWins === 'number' ? Math.max(0, Math.min(3, parsed.chestWins)) : 0,
      dailyDayIndex:
        typeof parsed.dailyDayIndex === 'number'
          ? Math.max(0, Math.min(6, parsed.dailyDayIndex))
          : 0,
      lastDailyClaimDate:
        typeof parsed.lastDailyClaimDate === 'string' ? parsed.lastDailyClaimDate : null,
      freeSpins: typeof parsed.freeSpins === 'number' ? Math.max(0, parsed.freeSpins) : 0,
      lastDailySpinDate:
        typeof parsed.lastDailySpinDate === 'string' ? parsed.lastDailySpinDate : null,
      passXp: typeof parsed.passXp === 'number' ? Math.max(0, Math.min(999, parsed.passXp)) : 0,
      passPremium: Boolean(parsed.passPremium),
      claimedFreeTiers: Array.isArray(parsed.claimedFreeTiers)
        ? parsed.claimedFreeTiers.filter((n): n is number => typeof n === 'number')
        : [],
      claimedPremiumTiers: Array.isArray(parsed.claimedPremiumTiers)
        ? parsed.claimedPremiumTiers.filter((n): n is number => typeof n === 'number')
        : [],
    };

    // Grant +1 free daily spin on a new calendar day
    if (state.lastDailySpinDate !== today) {
      state.freeSpins = Math.min(9, state.freeSpins + 1);
      state.lastDailySpinDate = today;
      saveRetentionState(userKey, state);
    }

    return state;
  } catch {
    return fallback;
  }
}

export function saveRetentionState(userKey: string, state: RetentionState): void {
  try {
    window.localStorage.setItem(storageKey(userKey), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
