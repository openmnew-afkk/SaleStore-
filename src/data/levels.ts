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
  pink: '#38F2FF',
};

export const GOAL_META: Record<GoalType, { label: string; sprite: string }> = {
  red: { label: 'Космо-рубины', sprite: '/assets/match3/star_gem_red.png' },
  gold: { label: 'Звёзды Солы', sprite: '/assets/match3/star_gem_gold.png' },
  green: { label: 'Био-изумруды', sprite: '/assets/match3/star_gem_green.png' },
  blue: { label: 'Сапфир-орбы', sprite: '/assets/match3/star_gem_blue.png' },
  purple: { label: 'Кристаллы Брона', sprite: '/assets/match3/star_gem_purple.png' },
  pink: { label: 'Ледяные кристаллы', sprite: '/assets/match3/star_gem_pink.png' },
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
  '........',
  '........',
  '..c..c..',
  '........',
  '........',
];

const LEVEL4_LAYOUT = [
  '#......#',
  '........',
  '..iiii..',
  '..i..i..',
  '..i..i..',
  '..iiii..',
  '........',
  '#......#',
];

const LEVEL5_LAYOUT = [
  '........',
  '..c..c..',
  '...ii...',
  '.c.ii.c.',
  '.c.ii.c.',
  '...ii...',
  '..c..c..',
  '........',
];

const LEVEL6_LAYOUT = [
  '#......#',
  '........',
  '.c....c.',
  '........',
  '........',
  '.c....c.',
  '........',
  '#......#',
];

const LEVEL7_LAYOUT = [
  '.i......',
  '..i.....',
  '...ii...',
  '....ii..',
  '....ii..',
  '...ii...',
  '..i.....',
  '.i......',
];

const LEVEL8_LAYOUT = [
  '........',
  '.c....c.',
  '..iiii..',
  '........',
  '........',
  '..iiii..',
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
  '.c....c.',
  '..i..i..',
  '..i..i..',
  '.c....c.',
  '..iiii..',
  '#......#',
];

const LEVEL11_LAYOUT = [
  '##....##',
  '#......#',
  '........',
  '..c..c..',
  '..c..c..',
  '........',
  '#......#',
  '##....##',
];

const LEVEL12_LAYOUT = [
  '........',
  '...ii...',
  '..i..i..',
  '.c....c.',
  '.c....c.',
  '..i..i..',
  '...ii...',
  '........',
];

const LEVEL13_LAYOUT = [
  '#......#',
  '..c..c..',
  '..i..i..',
  '........',
  '........',
  '..i..i..',
  '..c..c..',
  '#......#',
];

const LEVEL14_LAYOUT = [
  '........',
  '.i....i.',
  '.i....i.',
  '..iiii..',
  '..iiii..',
  '.i....i.',
  '.i....i.',
  '........',
];

const LEVEL15_LAYOUT = [
  '#......#',
  '..iiii..',
  '.c.ii.c.',
  '........',
  '........',
  '.c.ii.c.',
  '..iiii..',
  '#......#',
];

const LEVEL16_LAYOUT = [
  '........',
  '........',
  '..cccc..',
  '........',
  '........',
  '..cccc..',
  '........',
  '........',
];

const LEVEL17_LAYOUT = [
  '#......#',
  '.i....i.',
  '..c..c..',
  '...ii...',
  '...ii...',
  '..c..c..',
  '.i....i.',
  '#......#',
];

const LEVEL18_LAYOUT = [
  '##....##',
  '........',
  '.ii..ii.',
  '..c..c..',
  '..c..c..',
  '.ii..ii.',
  '........',
  '##....##',
];

const LEVEL19_LAYOUT = [
  '........',
  '.c....c.',
  '..iiii..',
  '.i....i.',
  '.i....i.',
  '..iiii..',
  '.c....c.',
  '........',
];

const LEVEL20_LAYOUT = [
  '#......#',
  '.ci..ic.',
  '..iiii..',
  '........',
  '........',
  '..iiii..',
  '.ci..ic.',
  '#......#',
];

const LEVEL21_LAYOUT = [
  '........',
  '..c..c..',
  '.i....i.',
  '..i..i..',
  '..i..i..',
  '.i....i.',
  '..c..c..',
  '........',
];

const LEVEL22_LAYOUT = [
  '#......#',
  '...ii...',
  '..cccc..',
  '.i....i.',
  '.i....i.',
  '..cccc..',
  '...ii...',
  '#......#',
];

const LEVEL23_LAYOUT = [
  '........',
  '.ii..ii.',
  '..c..c..',
  '..i..i..',
  '..i..i..',
  '..c..c..',
  '.ii..ii.',
  '........',
];

const LEVEL24_LAYOUT = [
  '#......#',
  '.c.ii.c.',
  '..iiii..',
  '.c....c.',
  '.c....c.',
  '..iiii..',
  '.c.ii.c.',
  '#......#',
];

const LEVEL25_LAYOUT = [
  '#......#',
  '.c.II.c.',
  '..iCCi..',
  '...ii...',
  '...ii...',
  '..iCCi..',
  '.c.II.c.',
  '#......#',
];

export const HANDCRAFTED_LEVELS: LevelConfig[] = [
  {
    level: 1,
    title: 'Искра Квинта',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FOUR_COLORS,
    layout: LEVEL1_LAYOUT,
    goals: [goal('red', 12), goal('gold', 12)],
    rewardStars: 1,
    baseCoins: 60,
  },
  {
    level: 2,
    title: 'Иней иллюминатора',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FOUR_COLORS,
    layout: LEVEL2_LAYOUT,
    goals: [goal('ice', countChars(LEVEL2_LAYOUT, 'iI')), goal('green', 12)],
    rewardStars: 1,
    baseCoins: 60,
  },
  {
    level: 3,
    title: 'Контейнеры Грогга',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FOUR_COLORS,
    layout: LEVEL3_LAYOUT,
    goals: [goal('crate', countChars(LEVEL3_LAYOUT, 'cC')), goal('blue', 14)],
    rewardStars: 1,
    baseCoins: 65,
  },
  {
    level: 4,
    title: 'Кристаллы Брона',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 25,
    colors: FOUR_COLORS,
    layout: LEVEL4_LAYOUT,
    goals: [goal('ice', countChars(LEVEL4_LAYOUT, 'iI')), goal('gold', 15)],
    rewardStars: 1,
    baseCoins: 65,
  },
  {
    level: 5,
    title: 'Зал Звёздной Каюты',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: FOUR_COLORS,
    layout: LEVEL5_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL5_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL5_LAYOUT, 'cC')),
    ],
    rewardStars: 2,
    baseCoins: 85,
  },
  {
    level: 6,
    title: 'Аура Солы',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FOUR_COLORS,
    layout: LEVEL6_LAYOUT,
    goals: [goal('red', 16), goal('crate', countChars(LEVEL6_LAYOUT, 'cC'))],
    rewardStars: 1,
    baseCoins: 65,
  },
  {
    level: 7,
    title: 'Следы Люми',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 25,
    colors: FOUR_COLORS,
    layout: LEVEL7_LAYOUT,
    goals: [goal('ice', countChars(LEVEL7_LAYOUT, 'iI')), goal('green', 16)],
    rewardStars: 1,
    baseCoins: 70,
  },
  {
    level: 8,
    title: 'Тайник Комета',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 25,
    colors: FOUR_COLORS,
    layout: LEVEL8_LAYOUT,
    goals: [
      goal('crate', countChars(LEVEL8_LAYOUT, 'cC')),
      goal('ice', countChars(LEVEL8_LAYOUT, 'iI')),
    ],
    rewardStars: 1,
    baseCoins: 70,
  },
  {
    level: 9,
    title: 'Огни туманности',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: FOUR_COLORS,
    layout: LEVEL9_LAYOUT,
    goals: [
      goal('blue', 18),
      goal('gold', 18),
      goal('ice', countChars(LEVEL9_LAYOUT, 'iI')),
    ],
    rewardStars: 1,
    baseCoins: 75,
  },
  {
    level: 10,
    title: 'Взлёт STAR NEST',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FOUR_COLORS,
    layout: LEVEL10_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL10_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL10_LAYOUT, 'cC')),
    ],
    rewardStars: 2,
    baseCoins: 90,
  },
  {
    level: 11,
    title: 'Арка Оранжереи',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 24,
    colors: FOUR_COLORS,
    layout: LEVEL11_LAYOUT,
    goals: [goal('green', 18), goal('crate', countChars(LEVEL11_LAYOUT, 'cC'))],
    rewardStars: 1,
    baseCoins: 70,
  },
  {
    level: 12,
    title: 'Роса фонтана',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: FOUR_COLORS,
    layout: LEVEL12_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL12_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL12_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 75,
  },
  {
    level: 13,
    title: 'Лаборатория Октава',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: FIVE_COLORS,
    layout: LEVEL13_LAYOUT,
    goals: [
      goal('purple', 18),
      goal('ice', countChars(LEVEL13_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL13_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 75,
  },
  {
    level: 14,
    title: 'Споры света',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 27,
    colors: FIVE_COLORS,
    layout: LEVEL14_LAYOUT,
    goals: [goal('ice', countChars(LEVEL14_LAYOUT, 'iI')), goal('gold', 18)],
    rewardStars: 1,
    baseCoins: 75,
  },
  {
    level: 15,
    title: 'Сердце Оранжереи',
    difficulty: 'hard',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FIVE_COLORS,
    layout: LEVEL15_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL15_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL15_LAYOUT, 'cC')),
    ],
    rewardStars: 2,
    baseCoins: 95,
  },
  {
    level: 16,
    title: 'Сундук Комета',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 25,
    colors: FOUR_COLORS,
    layout: LEVEL16_LAYOUT,
    goals: [goal('crate', countChars(LEVEL16_LAYOUT, 'cC')), goal('red', 18)],
    rewardStars: 1,
    baseCoins: 75,
  },
  {
    level: 17,
    title: 'Мурлыканье Люми',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 26,
    colors: FIVE_COLORS,
    layout: LEVEL17_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL17_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL17_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 80,
  },
  {
    level: 18,
    title: 'Хрустальный мост',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 27,
    colors: FIVE_COLORS,
    layout: LEVEL18_LAYOUT,
    goals: [
      goal('blue', 20),
      goal('ice', countChars(LEVEL18_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL18_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 80,
  },
  {
    level: 19,
    title: 'Купол Обсерватории',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FIVE_COLORS,
    layout: LEVEL19_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL19_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL19_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 80,
  },
  {
    level: 20,
    title: 'Лунный Телескоп',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FIVE_COLORS,
    layout: LEVEL20_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL20_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL20_LAYOUT, 'cC')),
      goal('gold', 18),
    ],
    rewardStars: 2,
    baseCoins: 100,
  },
  {
    level: 21,
    title: 'Карта созвездий',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FIVE_COLORS,
    layout: LEVEL21_LAYOUT,
    goals: [
      goal('purple', 22),
      goal('ice', countChars(LEVEL21_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL21_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 85,
  },
  {
    level: 22,
    title: 'Оркестр Нимбы',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 28,
    colors: FIVE_COLORS,
    layout: LEVEL22_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL22_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL22_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 85,
  },
  {
    level: 23,
    title: 'Аметист Брона',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 29,
    colors: FIVE_COLORS,
    layout: LEVEL23_LAYOUT,
    goals: [
      goal('green', 22),
      goal('ice', countChars(LEVEL23_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL23_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 85,
  },
  {
    level: 24,
    title: 'Гирлянда Комет',
    difficulty: 'normal',
    rows: 8,
    cols: 8,
    moves: 30,
    colors: FIVE_COLORS,
    layout: LEVEL24_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL24_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL24_LAYOUT, 'cC')),
    ],
    rewardStars: 1,
    baseCoins: 90,
  },
  {
    level: 25,
    title: 'Галактический Салют',
    difficulty: 'hard',
    rows: 8,
    cols: 8,
    moves: 32,
    colors: FIVE_COLORS,
    layout: LEVEL25_LAYOUT,
    goals: [
      goal('ice', countChars(LEVEL25_LAYOUT, 'iI')),
      goal('crate', countChars(LEVEL25_LAYOUT, 'cC')),
      goal('gold', 20),
    ],
    rewardStars: 2,
    baseCoins: 110,
  },
];

const PROCEDURAL_TEMPLATES = [
  LEVEL4_LAYOUT,
  LEVEL5_LAYOUT,
  LEVEL8_LAYOUT,
  LEVEL12_LAYOUT,
  LEVEL15_LAYOUT,
  LEVEL18_LAYOUT,
  LEVEL21_LAYOUT,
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
  const colors = safeNum % 3 === 0 ? ALL_SIX_COLORS : FIVE_COLORS;

  const iceCount = countChars(layout, 'iI');
  const crateCount = countChars(layout, 'cC');
  const goals: LevelGoal[] = [];

  if (iceCount > 0) goals.push(goal('ice', iceCount));
  if (crateCount > 0) goals.push(goal('crate', crateCount));

  const primaryColor = colors[safeNum % colors.length];
  goals.push(goal(primaryColor, 18 + (safeNum % 4) * 3));

  return {
    level: safeNum,
    title: PROCEDURAL_TITLES[(safeNum - 1) % PROCEDURAL_TITLES.length],
    difficulty: isSuperHard ? 'super_hard' : isHard ? 'hard' : 'normal',
    rows: 8,
    cols: 8,
    moves: isSuperHard ? 28 : isHard ? 27 : 25,
    colors,
    layout,
    goals,
    rewardStars: isHard || isSuperHard ? 2 : 1,
    baseCoins: 65,
  };
}
