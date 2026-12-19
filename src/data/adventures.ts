export const TOTAL_CAMPAIGN_LEVELS = 80;

export interface AdventureNode {
  level: number;
  xPct: number;
  yPct: number;
  isHard?: boolean;
  isBoss?: boolean;
  bossName?: string;
}

export interface AdventureChapter {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  image: string;
  aspectClass: string;
  hasPaintedTrail: boolean;
  accentHex: string;
  unlockLevel: number;
  endLevel: number;
  nodes: AdventureNode[];
}

function buildChapterTrail(
  startLevel: number,
  options: {
    amplitude: number;
    phase: number;
    freq: number;
    center?: number;
    yStart?: number;
    yEnd?: number;
    hardLevel?: number;
    hardName?: string;
    bossLevel?: number;
    bossName?: string;
    overrides?: Record<number, { xPct: number; yPct: number }>;
  }
): AdventureNode[] {
  const count = 20;
  const center = options.center ?? 50;
  const yStart = options.yStart ?? 94.0;
  const yEnd = options.yEnd ?? 8.2;
  const nodes: AdventureNode[] = [];

  for (let i = 0; i < count; i++) {
    const level = startLevel + i;
    const t = i / (count - 1);
    const defaultY = Number((yStart + (yEnd - yStart) * t).toFixed(1));
    const defaultX = Number(
      Math.max(
        18,
        Math.min(82, center + Math.sin(t * Math.PI * options.freq + options.phase) * options.amplitude)
      ).toFixed(1)
    );
    const custom = options.overrides?.[level];
    const isHard = options.hardLevel === level;
    const isBoss = options.bossLevel === level;

    nodes.push({
      level,
      xPct: custom?.xPct ?? defaultX,
      yPct: custom?.yPct ?? defaultY,
      ...(isHard ? { isHard: true, bossName: options.hardName } : {}),
      ...(isBoss ? { isBoss: true, bossName: options.bossName } : {}),
    });
  }

  return nodes;
}

export const ADVENTURE_CHAPTERS: AdventureChapter[] = [
  {
    id: 'ch1_islands',
    order: 1,
    title: 'Звёздные Острова',
    subtitle: 'Кристальные архипелаги Солы, Квинта, Брона и Кекса',
    image: '/assets/maps/chapter1_islands.jpg',
    aspectClass: 'aspect-[900/1600]',
    hasPaintedTrail: false,
    accentHex: '#5CE7FF',
    unlockLevel: 1,
    endLevel: 20,
    nodes: buildChapterTrail(1, {
      amplitude: 25,
      phase: 0.35,
      freq: 4.5,
      center: 49,
      yStart: 94.2,
      yEnd: 9.0,
      hardLevel: 10,
      hardName: 'Страж Кристаллов',
      bossLevel: 20,
      bossName: 'Архонт Туманности',
    }),
  },
  {
    id: 'ch2_mafia',
    order: 2,
    title: 'Космо-Мафия «Нуар»',
    subtitle: 'Тайный квартал, башня часов и золотой сейф босса',
    image: '/assets/maps/chapter2_mafia.jpg',
    aspectClass: 'aspect-[900/1320]',
    hasPaintedTrail: false,
    accentHex: '#E5B95C',
    unlockLevel: 21,
    endLevel: 40,
    nodes: buildChapterTrail(21, {
      amplitude: 26,
      phase: 2.2,
      freq: 4.8,
      center: 50,
      yStart: 94.2,
      yEnd: 8.8,
      hardLevel: 30,
      hardName: 'Сейф Синдиката',
      bossLevel: 40,
      bossName: 'Дон Корлеоне',
    }),
  },
  {
    id: 'ch3_winter',
    order: 3,
    title: 'Зимняя Сказка',
    subtitle: 'Уютная изба, кристальная ёлка и Ледяной Дворец',
    image: '/assets/maps/chapter3_winter.jpg',
    aspectClass: 'aspect-[900/1320]',
    hasPaintedTrail: false,
    accentHex: '#7DD3FC',
    unlockLevel: 41,
    endLevel: 60,
    nodes: buildChapterTrail(41, {
      amplitude: 24,
      phase: -0.9,
      freq: 4.4,
      center: 50,
      yStart: 94.2,
      yEnd: 8.8,
      hardLevel: 50,
      hardName: 'Снежный Страж',
      bossLevel: 60,
      bossName: 'Ледяной Титан',
    }),
  },
  {
    id: 'ch4_dungeon',
    order: 4,
    title: 'Пиратское Подземелье',
    subtitle: 'Космический галеон, руны и крепость Кракена',
    image: '/assets/maps/chapter4_dungeon.jpg',
    aspectClass: 'aspect-[900/1320]',
    hasPaintedTrail: false,
    accentHex: '#C084FC',
    unlockLevel: 61,
    endLevel: 80,
    nodes: buildChapterTrail(61, {
      amplitude: 26,
      phase: 1.4,
      freq: 5.0,
      center: 50,
      yStart: 94.2,
      yEnd: 8.8,
      hardLevel: 70,
      hardName: 'Призрачный Штурман',
      bossLevel: 80,
      bossName: 'Капитан Пустоты',
    }),
  },
];

export function getChapterForLevel(level: number): AdventureChapter {
  for (let i = ADVENTURE_CHAPTERS.length - 1; i >= 0; i--) {
    if (level >= ADVENTURE_CHAPTERS[i].unlockLevel) {
      return ADVENTURE_CHAPTERS[i];
    }
  }
  return ADVENTURE_CHAPTERS[0];
}
