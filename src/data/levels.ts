export type GemColor = 'red' | 'gold' | 'green' | 'blue' | 'purple' | 'pink';

export type SpecialKind =
  | 'rocket_h'
  | 'rocket_v'
  | 'bomb'
  | 'rainbow'
  | 'plane';

export type GoalType = GemColor | 'ice' | 'crate';

export type InGameBoosterType = 'hammer' | 'glove' | 'shuffle';

export interface LevelGoal {
  type: GoalType;
  target: number;
  label: string;
  sprite: string;
}

export interface LevelConfig {
  level: number;
  title: string;
  difficulty: 'normal' | 'hard' | 'super_hard';
  rows: number;
  cols: number;
  moves: number;
  colors: GemColor[];
  layout: string[];
  goals: LevelGoal[];
  rewardStars: number;
  baseCoins: number;
}

export const GEM_SPRITES: Record<GemColor, string> = {
  red: '/assets/match3/star_gem_red.png',
  gold: '/assets/match3/star_gem_gold.png',
  green: '/assets/match3/star_gem_green.png',
  blue: '/assets/match3/star_gem_blue.png',
  purple: '/assets/match3/star_gem_purple.png',
  pink: '/assets/match3/star_gem_pink.png',
};

export const GEM_HEX: Record<GemColor, string> = {
  red: '#FF4D6D',
  gold: '#F6C945',
  green: '#2DD48C',
  blue: '#38BDF8',
  purple: '#B77BFF',
  pink: '#F472B6',
};

export const GOAL_META: Record<GoalType, { label: string; sprite: string }> = {
  red: { label: 'Космо-рубины', sprite: '/assets/match3/star_gem_red.png' },
  gold: { label: 'Звёзды Солы', sprite: '/assets/match3/star_gem_gold.png' },
  green: { label: 'Био-изумруды', sprite: '/assets/match3/star_gem_green.png' },
  blue: { label: 'Сапфир-орбы', sprite: '/assets/match3/star_gem_blue.png' },
  purple: { label: 'Кристаллы Брона', sprite: '/assets/match3/star_gem_purple.png' },
  pink: { label: 'Жемчуг туманности', sprite: '/assets/match3/star_gem_pink.png' },
  ice: { label: 'Крио-лёд', sprite: '/assets/match3/star_blocker_ice.png' },
  crate: { label: 'Космо-ящики', sprite: '/assets/match3/star_blocker_crate.png' },
};

function goal(type: GoalType, target: number): LevelGoal {
  const meta = GOAL_META[type];
  return {
    type,
    target,
    label: meta.label,
    sprite: meta.sprite,
  };
}

function countChars(layout: string[], targets: string): number {
  let count = 0;
  for (const row of layout) {
    for (const ch of row) {
      if (targets.includes(ch)) count++;
    }
  }
  return count;
}

const ALL_SIX_COLORS: GemColor[] = [
  'red',
  'gold',
  'green',
  'blue',
  'purple',
  'pink',
];
const FIVE_COLORS: GemColor[] = ['red', 'gold', 'green', 'blue', 'purple'];
const FOUR_COLORS: GemColor[] = ['red', 'gold', 'green', 'blue'];

const LEVEL1_LAYOUT = [
  '#......#',
  '........',
  '........',
  '........',
  '........',
  '........',
  '........',
  '#......#',
];

const LEVEL2_LAYOUT = [
  '........',
  '........',
  '...ii...',
  '..i..i..',
  '..i..i..',
  '...ii...',
  '........',
  '........',
];

const LEVEL3_LAYOUT = [
  '........',
  '........',
  '..c..c..',
  '..c..c..',
  '..c..c..',
  '..c..c..',
  '........',
  '........',
];

const LEVEL4_LAYOUT = [
  '##....##',
  '#......#',
  '..iiii..',
  '.ic..ci.',
  '.ic..ci.',
  '..iiii..',
  '#......#',
  '##....##',
];

const LEVEL5_LAYOUT = [
  '........',
  '..iiii..',
  '#..II..#',
  '#.ciic.#',
  '#.ciic.#',
  '#..II..#',
  '..iiii..',
  '........',
];

const LEVEL6_LAYOUT = [
  '#......#',
  '........',
  '.c....c.',
  '..c..c..',
  '..c..c..',
  '.c....c.',
  '........',
  '#......#',
];

const LEVEL7_LAYOUT = [
  '.i......',
  '.ii.....',
  '..ii....',
  '...II...',
  '...II...',
  '....ii..',
  '.....ii.',
  '......i.',
];

const LEVEL8_LAYOUT = [
  '........',
  '.c....c.',
  '..iCCi..',
  '..i..i..',
  '..i..i..',
  '..iCCi..',
  '.c....c.',
  '........',
];

const LEVEL9_LAYOUT = [
  '#......#',
  '..i..i..',
  '........',
  '.i....i.',
  '.i....i.',
  '........',
  '..i..i..',
  '#......#',
];

const LEVEL10_LAYOUT = [
  '#......#',
  '..iiii..',
  '.cIIIIc.',
  '.c.CC.c.',
  '.c.CC.c.',
  '.cIIIIc.',
  '..iiii..',
  '#......#',
];

export const HANDCRAFTED_LEVELS: LevelConfig[] = [
  {
    level: 1,
    title: 'Искра Квинта',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 18,
    colors: FOUR_COLORS,
    layout: LEVEL1_LAYOUT,
    goals: [goal('red', 18), goal('gold', 18)],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 2,
    title: 'Иней иллюминатора',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 20,
    colors: FIVE_COLORS,
    layout: LEVEL2_LAYOUT,
    goals: [goal('ice', countChars(LEVEL2_LAYOUT, 'iI')), goal('green', 16)],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 3,
    title: 'Контейнеры Грогга',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 22,
    colors: FIVE_COLORS,
    layout: LEVEL3_LAYOUT,
    goals: [goal('crate', countChars(LEVEL3_LAYOUT, 'cC')), goal('blue', 20)],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 4,
    title: 'Кристаллы Брона',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 22,
    colors: FIVE_COLORS,
    layout: LEVEL4_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL4_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL4_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 5,
    title: 'Зал Звёздной Каюты',
    difficulty: 'hard',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FIVE_COLORS,
    layout: LEVEL5_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL5_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL5_LAYOUT, 'cC')),
    ],
    rewardStars: 2,
    baseCoins: 50,
  },
  {
    level: 6,
    title: 'Аура Солы',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 22,
    colors: FIVE_COLORS,
    layout: LEVEL6_LAYOUT,
    goals: [goal('purple', 24), goal('crate', countChars(LEVEL6_LAYOUT, 'cC'))],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 7,
    title: 'Следы Люми',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: ALL_SIX_COLORS,
    layout: LEVEL7_LAYOUT,
    goals: [goal('ice', countChars(LEVEL7_LAYOUT, 'iI')), goal('pink', 20)],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 8,
    title: 'Тайник Комета',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FIVE_COLORS,
    layout: LEVEL8_LAYOUT,
    goals: [
      goal('crate', countChars(LEVEL8_LAYOUT, 'cC')),
      goal('ice', countChars(LEVEL8_LAYOUT, 'iI')),
    ],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 9,
    title: 'Огни туманности',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 25,
    colors: ALL_SIX_COLORS,
    layout: LEVEL9_LAYOUT,
    goals: [
      goal('red', 26),
      goal('blue', 26),
      goal('ice', countChars(LEVEL9_LAYOUT, 'iI')),
    ],
    rewardStars: 1,
    baseCoins: 50,
  },
  {
    level: 10,
    title: 'Взлёт STAR NEST',
    difficulty: 'super_hard',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: ALL_SIX_COLORS,
    layout: LEVEL10_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL10_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL10_LAYOUT, 'cC')),
      goal('gold', 20),
    ],
    rewardStars: 2,
    baseCoins: 50,
  },
];

const PROCEDURAL_TEMPLATES = [
  LEVEL4_LAYOUT,
  LEVEL5_LAYOUT,
  LEVEL6_LAYOUT,
  LEVEL8_LAYOUT,
  LEVEL9_LAYOUT,
  LEVEL10_LAYOUT,
];

const PROCEDURAL_TITLES = [
  'Курс Солы',
  'Турбо-схема Квинта',
  'Мощь Брона',
  'Сектор Люми',
  'Прыжок Комета',
  'Гости с орбиты',
];

export function getLevelConfig(levelNumber: number): LevelConfig {
  const safeNum = Math.max(1, Math.trunc(levelNumber));
  if (safeNum <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[safeNum - 1];
  }

  const idx = (safeNum - 1) % PROCEDURAL_TEMPLATES.length;
  const layout = PROCEDURAL_TEMPLATES[idx];
  const isHard = safeNum % 5 === 0;
  const isSuperHard = safeNum % 10 === 0;
  const colors = safeNum % 2 === 0 ? ALL_SIX_COLORS : FIVE_COLORS;

  const iceCount = countChars(layout, 'iI');
  const crateCount = countChars(layout, 'cC');
  const goals: LevelGoal[] = [];

  if (iceCount > 0) goals.push(goal('ice', iceCount));
  if (crateCount > 0) goals.push(goal('crate', crateCount));

  const primaryColor = colors[safeNum % colors.length];
  goals.push(goal(primaryColor, 20 + ((safeNum % 4) * 4)));

  if (goals.length < 2) {
    const secondaryColor = colors[(safeNum + 2) % colors.length];
    goals.push(goal(secondaryColor, 22));
  }

  return {
    level: safeNum,
    title: PROCEDURAL_TITLES[(safeNum - 1) % PROCEDURAL_TITLES.length],
    difficulty: isSuperHard ? 'super_hard' : isHard ? 'hard' : 'normal',
    rows: 8,
    cols: 8,
    moves: isSuperHard ? 26 : isHard ? 24 : 23,
    colors,
    layout,
    goals,
    rewardStars: isHard || isSuperHard ? 2 : 1,
    baseCoins: 50,
  };
}
