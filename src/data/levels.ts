export const TOTAL_CAMPAIGN_LEVELS = 80;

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
  pink: '#5CE7FF',
};

export const GOAL_META: Record<GoalType, { label: string; sprite: string }> = {
  red: { label: 'Рубины', sprite: '/assets/match3/star_gem_red.png' },
  gold: { label: 'Звёзды Солы', sprite: '/assets/match3/star_gem_gold.png' },
  green: { label: 'Изумруды', sprite: '/assets/match3/star_gem_green.png' },
  blue: { label: 'Сапфиры', sprite: '/assets/match3/star_gem_blue.png' },
  purple: { label: 'Аметисты', sprite: '/assets/match3/star_gem_purple.png' },
  pink: { label: 'Алмазы', sprite: '/assets/match3/star_gem_pink.png' },
  ice: { label: 'Крио-лёд', sprite: '/assets/match3/star_blocker_ice.png' },
  crate: { label: 'Космо-ящики', sprite: '/assets/match3/star_blocker_crate.png' },
};

export function computeLevelReward(
  levelNumber: number,
  movesLeft: number
): { stars: number; coins: number } {
  const safeLevel = Math.max(1, Math.trunc(levelNumber));
  const safeMoves = Math.max(0, Math.min(30, Math.trunc(movesLeft)));
  const isSuperBoss = safeLevel >= 40 && safeLevel % 10 === 0;
  const isHard =
    (safeLevel % 10 === 0 && safeLevel < 40) ||
    (safeLevel >= 35 && safeLevel % 10 === 5);

  if (isSuperBoss) {
    return {
      stars: 3,
      coins: Math.min(340, 160 + Math.min(15, safeMoves) * 8),
    };
  }
  if (isHard) {
    return {
      stars: 2,
      coins: Math.min(240, 95 + Math.min(15, safeMoves) * 7),
    };
  }
  return {
    stars: 1,
    coins: Math.min(160, 45 + Math.min(15, safeMoves) * 5),
  };
}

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

const FOUR_COLORS: GemColor[] = ['red', 'gold', 'green', 'blue'];
const FIVE_COLORS: GemColor[] = ['red', 'gold', 'green', 'blue', 'purple'];
const SIX_COLORS: GemColor[] = ['red', 'gold', 'green', 'blue', 'purple', 'pink'];

// === DIVERSE BOARD LAYOUTS (18 handcrafted 8x8 silhouettes) ===
const L_OPEN_CORNERS = [
  '#......#',
  '........',
  '........',
  '........',
  '........',
  '........',
  '........',
  '#......#',
];
const L_ICE_RING = [
  '........',
  '........',
  '...ii...',
  '..i..i..',
  '..i..i..',
  '...ii...',
  '........',
  '........',
];
const L_CRATE_GATE = [
  '........',
  '........',
  '..c..c..',
  '........',
  '........',
  '..c..c..',
  '........',
  '........',
];
const L_CRYSTAL_FRAME = [
  '#......#',
  '........',
  '..iiii..',
  '..i..i..',
  '..i..i..',
  '..iiii..',
  '........',
  '#......#',
];
const L_STAR_CORE = [
  '........',
  '..c..c..',
  '...ii...',
  '.c.ii.c.',
  '.c.ii.c.',
  '...ii...',
  '..c..c..',
  '........',
];
const L_DIAGONAL = [
  '.i......',
  '..i.....',
  '...ii...',
  '....ii..',
  '....ii..',
  '...ii...',
  '..i.....',
  '.i......',
];
const L_TWIN_BRIDGES = [
  '........',
  '.c....c.',
  '..iiii..',
  '........',
  '........',
  '..iiii..',
  '.c....c.',
  '........',
];
const L_DIAMOND_VAULT = [
  '##....##',
  '#......#',
  '........',
  '..c..c..',
  '..c..c..',
  '........',
  '#......#',
  '##....##',
];
const L_NOIR_ALLEYS = [
  '........',
  '.c.ii.c.',
  '........',
  '.i.cc.i.',
  '.i.cc.i.',
  '........',
  '.c.ii.c.',
  '........',
];
const L_SAFE_LOCK = [
  '#......#',
  '..iIIi..',
  '.c....c.',
  '.i.cc.i.',
  '.i.cc.i.',
  '.c....c.',
  '..iIIi..',
  '#......#',
];
const L_HOURGLASS = [
  '........',
  '.cccccc.',
  '#.iiii.#',
  '##.II.##',
  '##.II.##',
  '#.iiii.#',
  '.cccccc.',
  '........',
];
const L_CORNER_BASTIONS = [
  'c......c',
  '.i....i.',
  '..iIIi..',
  '........',
  '........',
  '..iIIi..',
  '.i....i.',
  'c......c',
];
const L_FROZEN_CASTLE = [
  '#..II..#',
  '..i..i..',
  '.cI..Ic.',
  '.i.cc.i.',
  '.i.cc.i.',
  '.cI..Ic.',
  '..i..i..',
  '#..II..#',
];
const L_BLIZZARD_CROSS = [
  '...II...',
  '..i..i..',
  '.i.cc.i.',
  'I.cIIc.I',
  'I.cIIc.I',
  '.i.cc.i.',
  '..i..i..',
  '...II...',
];
const L_GALLEON_DECK = [
  '##.II.##',
  '#..ii..#',
  '.cC..Cc.',
  '.i.ii.i.',
  '.i.ii.i.',
  '.cC..Cc.',
  '#..ii..#',
  '##.II.##',
];
const L_SKULL_CAVERN = [
  '#i.CC.i#',
  '.iI..Ii.',
  '..c..c..',
  '.I.CC.I.',
  '.I.CC.I.',
  '..c..c..',
  '.iI..Ii.',
  '#i.CC.i#',
];
const L_KRAKEN_LAIR = [
  'I..cc..I',
  '.i.II.i.',
  '..C..C..',
  'cI.II.Ic',
  'cI.II.Ic',
  '..C..C..',
  '.i.II.i.',
  'I..cc..I',
];
const L_SYNDICATE_BOSS = [
  '#iC..Ci#',
  'i.iIIi.i',
  'C.i..i.C',
  '.I.CC.I.',
  '.I.CC.I.',
  'C.i..i.C',
  'i.iIIi.i',
  '#iC..Ci#',
];

const CHAPTER_TITLES: string[] = [
  // === Глава 1: Звёздные Острова (1–20) ===
  'Первое сияние',
  'Крио-кольцо',
  'Тропа Квинта',
  'Глаз бури',
  'Звёздный щит',
  'Палуба Солы',
  'Диагональ комет',
  'Мосты туманности',
  'Серебряный мыс',
  'Страж Кристаллов',
  'Сапфировый риф',
  'Осколки зари',
  'Терраса Брона',
  'Ледяные огни',
  'Кристальный вихрь',
  'Тайный архив',
  'Сад созвездий',
  'Крылья авроры',
  'Врата архипелага',
  'Архонт Туманности',

  // === Глава 2: Космо-Мафия «Нуар» (21–40) ===
  'Дождливый причал',
  'Шляпа Квинта',
  'Бар «Лунный свет»',
  'Тайная записка',
  'Клуб «Аметист»',
  'Часовая башня',
  'Неоновый переулок',
  'Шифр синдиката',
  'Мост теней',
  'Сейф Синдиката',
  'Полночный рейс',
  'Рубиновый перстень',
  'Архив Солы',
  'Двойной блеф',
  'Броня Брона',
  'Шёпот квартала',
  'Золотой жетон',
  'Башня босса',
  'Парадный вход',
  'Дон Корлеоне',

  // === Глава 3: Зимняя Сказка (41–60) ===
  'Снежная изба',
  'Звёздная ёлка',
  'Хрустальный пруд',
  'Сани Кекса',
  'Морозный рубеж',
  'Северный фонарь',
  'Сосульки зари',
  'Вьюга в горах',
  'Ледяной мост',
  'Снежный Страж',
  'Терем кристаллов',
  'Серебряный ветер',
  'Полярная звезда',
  'Замёрзший фонтан',
  'Сердце бурана',
  'Зимняя гирлянда',
  'Снежный бастион',
  'Зеркальный зал',
  'Ворота дворца',
  'Ледяной Титан',

  // === Глава 4: Пиратское Подземелье (61–80) ===
  'Ржавый якорь',
  'Палуба призраков',
  'Пушка Квинта',
  'Компас теней',
  'Трюм сокровищ',
  'Пещера рун',
  'Огни глубин',
  'Риф драконов',
  'Зловещий штиль',
  'Призрачный Штурман',
  'Сундук капитана',
  'Чёрный кристалл',
  'Зал осьминога',
  'Стальная решётка',
  'Око Кракена',
  'Вулканический грот',
  'Клятва пиратов',
  'Врата бездны',
  'Трон пустоты',
  'Капитан Пустоты',
];

const CH1_LAYOUTS = [
  L_OPEN_CORNERS,
  L_ICE_RING,
  L_CRATE_GATE,
  L_CRYSTAL_FRAME,
  L_STAR_CORE,
  L_OPEN_CORNERS,
  L_DIAGONAL,
  L_TWIN_BRIDGES,
  L_DIAMOND_VAULT,
  L_CRYSTAL_FRAME,
];

const CH2_LAYOUTS = [
  L_NOIR_ALLEYS,
  L_DIAMOND_VAULT,
  L_TWIN_BRIDGES,
  L_SAFE_LOCK,
  L_STAR_CORE,
  L_HOURGLASS,
  L_CORNER_BASTIONS,
  L_SAFE_LOCK,
  L_NOIR_ALLEYS,
  L_SYNDICATE_BOSS,
];

const CH3_LAYOUTS = [
  L_FROZEN_CASTLE,
  L_CORNER_BASTIONS,
  L_BLIZZARD_CROSS,
  L_CRYSTAL_FRAME,
  L_FROZEN_CASTLE,
  L_HOURGLASS,
  L_BLIZZARD_CROSS,
  L_SAFE_LOCK,
  L_GALLEON_DECK,
  L_BLIZZARD_CROSS,
];

const CH4_LAYOUTS = [
  L_GALLEON_DECK,
  L_SKULL_CAVERN,
  L_NOIR_ALLEYS,
  L_KRAKEN_LAIR,
  L_SYNDICATE_BOSS,
  L_SKULL_CAVERN,
  L_HOURGLASS,
  L_KRAKEN_LAIR,
  L_GALLEON_DECK,
  L_KRAKEN_LAIR,
];

function buildCampaignLevel(level: number): LevelConfig {
  const title = CHAPTER_TITLES[level - 1] ?? `Звёздный сектор ${level}`;
  const isChapter1 = level <= 20;
  const isChapter2 = level > 20 && level <= 40;
  const isChapter3 = level > 40 && level <= 60;

  // Difficulty curve requested by user:
  // Levels 1-30: welcoming & exciting (every 10th level is 'hard', fair & beatable)
  // Levels 31-80: real tactical puzzle progression; 35,45,55,65,75 = 'hard'; 40,50,60,70,80 = 'super_hard' Boss!
  const isSuperBoss = level >= 40 && level % 10 === 0;
  const isHard =
    (level % 10 === 0 && level < 40) ||
    (level >= 35 && level % 10 === 5);
  const difficulty: LevelConfig['difficulty'] = isSuperBoss
    ? 'super_hard'
    : isHard
    ? 'hard'
    : 'normal';

  // Color palette ramp: gentle start (4 colors L1-5), rich 5-color core, tactical 6-color highlights
  let colors: GemColor[];
  if (level <= 5) {
    colors = FOUR_COLORS;
  } else if (level <= 33) {
    colors = FIVE_COLORS;
  } else if (isSuperBoss || level === 34 || level === 38 || (level > 40 && level % 4 === 0)) {
    colors = SIX_COLORS;
  } else {
    colors = FIVE_COLORS;
  }

  // Pick distinct layout per level
  let layout: string[];
  if (level === 10) layout = L_STAR_CORE;
  else if (level === 20) layout = L_SAFE_LOCK;
  else if (level === 30) layout = L_SAFE_LOCK;
  else if (level === 40) layout = L_SYNDICATE_BOSS;
  else if (level === 50) layout = L_FROZEN_CASTLE;
  else if (level === 60) layout = L_BLIZZARD_CROSS;
  else if (level === 70) layout = L_SKULL_CAVERN;
  else if (level === 80) layout = L_KRAKEN_LAIR;
  else if (isChapter1) layout = CH1_LAYOUTS[(level - 1) % CH1_LAYOUTS.length];
  else if (isChapter2) layout = CH2_LAYOUTS[(level - 21) % CH2_LAYOUTS.length];
  else if (isChapter3) layout = CH3_LAYOUTS[(level - 41) % CH3_LAYOUTS.length];
  else layout = CH4_LAYOUTS[(level - 61) % CH4_LAYOUTS.length];

  // Tuned moves budget for great flow (L1-30 generous & fun; L31-80 tighter strategic feel)
  let moves: number;
  if (level <= 5) moves = 20 + (level % 3);
  else if (level <= 15) moves = isHard ? 26 : 23 + (level % 3);
  else if (level <= 30) moves = isHard ? 25 : 22 + (level % 3);
  else if (level <= 50) moves = isSuperBoss ? 25 : isHard ? 23 : 21 + (level % 3);
  else moves = isSuperBoss ? 24 : isHard ? 22 : 20 + (level % 3);

  // Build compelling, clear level goals (max 3 goals so HUD stays crisp!)
  const iceCount = countChars(layout, 'iI');
  const crateCount = countChars(layout, 'cC');
  const goals: LevelGoal[] = [];

  if (level === 1) {
    goals.push(goal('red', 10), goal('gold', 10));
  } else if (level === 2) {
    goals.push(goal('ice', iceCount), goal('blue', 12));
  } else if (level === 3) {
    goals.push(goal('crate', crateCount), goal('green', 14));
  } else {
    if (iceCount > 0) goals.push(goal('ice', iceCount));
    if (crateCount > 0) goals.push(goal('crate', crateCount));

    if (goals.length === 0) {
      const cA = colors[level % colors.length];
      const cB = colors[(level + 2) % colors.length];
      const baseAmt = 14 + Math.min(18, Math.floor(level * 0.25));
      goals.push(goal(cA, baseAmt), goal(cB, baseAmt));
    } else if (goals.length === 1 || isHard || isSuperBoss) {
      const cA = colors[(level + 1) % colors.length];
      const amt = isSuperBoss
        ? 26 + (level >= 60 ? 6 : 0)
        : isHard
        ? 20
        : 14 + Math.min(10, Math.floor(level * 0.14));
      goals.push(goal(cA, amt));
    }
  }

  const baseReward = computeLevelReward(level, 0);

  return {
    level,
    title,
    difficulty,
    rows: 8,
    cols: 8,
    moves,
    colors,
    layout,
    goals: goals.slice(0, 3),
    rewardStars: baseReward.stars,
    baseCoins: baseReward.coins,
  };
}

export const HANDCRAFTED_LEVELS: LevelConfig[] = Array.from(
  { length: TOTAL_CAMPAIGN_LEVELS },
  (_, idx) => buildCampaignLevel(idx + 1)
);

export function getLevelConfig(levelNumber: number): LevelConfig {
  const safeNum = Math.max(1, Math.trunc(levelNumber));
  if (safeNum <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[safeNum - 1];
  }
  // Smooth endless scaling beyond Level 80
  const template = HANDCRAFTED_LEVELS[40 + ((safeNum - 1) % 40)];
  const baseReward = computeLevelReward(safeNum, 0);
  return {
    ...template,
    level: safeNum,
    title: `Сектор ${safeNum}`,
    rewardStars: baseReward.stars,
    baseCoins: baseReward.coins,
  };
}
