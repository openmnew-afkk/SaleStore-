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
}

export const DAILY_REWARDS: DailyRewardSlot[] = [
  {
    day: 1,
    title: '+150 монет',
    badge: 'Старт',
    icon: '/assets/ui/icon_coin.png',
    reward: { coins: 150 },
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
    title: '+1 Молоток',
    badge: 'Бустер',
    icon: '/assets/ui/icon_hammer.png',
    reward: { hammer: 1 },
  },
  {
    day: 4,
    title: '+250 монет',
    badge: 'Бонус',
    icon: '/assets/ui/icon_coin.png',
    reward: { coins: 250 },
  },
  {
    day: 5,
    title: 'Перчатка + Микс',
    badge: 'Дуэт',
    icon: '/assets/ui/icon_glove.png',
    reward: { glove: 1, shuffle: 1 },
  },
  {
    day: 6,
    title: '+2 ★',
    badge: 'Редко',
    icon: '/assets/ui/icon_star.png',
    reward: { stars: 2 },
  },
  {
    day: 7,
    title: '+500 монет · +3 ★ · +1 Молоток',
    badge: 'МЕГА-ПРИЗ',
    icon: '/assets/match3/star_booster_rainbow.png',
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
