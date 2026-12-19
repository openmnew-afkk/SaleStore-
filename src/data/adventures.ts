export interface AdventureNode {
  level: number;
  xPct: number;
  yPct: number;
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
  nodes: AdventureNode[];
}

export const ADVENTURE_CHAPTERS: AdventureChapter[] = [
  {
    id: 'ch1_islands',
    order: 1,
    title: 'Звёздные Острова',
    subtitle: 'Кристальные архипелаги Солы, Квинта, Брона и Кекса',
    image: '/assets/maps/chapter1_islands.jpg',
    aspectClass: 'aspect-[900/1282]',
    hasPaintedTrail: true,
    accentHex: '#38F2FF',
    unlockLevel: 1,
    nodes: [
      { level: 1, xPct: 49.5, yPct: 91.2 },
      { level: 2, xPct: 36.0, yPct: 81.2 },
      { level: 3, xPct: 56.0, yPct: 70.6 },
      { level: 4, xPct: 39.2, yPct: 60.4 },
      { level: 5, xPct: 51.2, yPct: 51.0, isBoss: true, bossName: 'Страж Кристаллов' },
      { level: 6, xPct: 33.8, yPct: 42.8 },
      { level: 7, xPct: 39.2, yPct: 32.5 },
      { level: 8, xPct: 57.8, yPct: 29.8 },
      { level: 9, xPct: 66.5, yPct: 22.0 },
      { level: 10, xPct: 49.5, yPct: 17.8, isBoss: true, bossName: 'Архонт Туманности' },
    ],
  },
  {
    id: 'ch2_mafia',
    order: 2,
    title: 'Космо-Мафия «Нуар»',
    subtitle: 'Тайный квартал, пропавший торт и кабинет босса',
    image: '/assets/maps/chapter2_mafia.jpg',
    aspectClass: 'aspect-[900/1320]',
    hasPaintedTrail: false,
    accentHex: '#F59E0B',
    unlockLevel: 11,
    nodes: [
      { level: 11, xPct: 26, yPct: 84 },
      { level: 12, xPct: 68, yPct: 72 },
      { level: 13, xPct: 32, yPct: 58 },
      { level: 14, xPct: 70, yPct: 44 },
      { level: 15, xPct: 48, yPct: 28, isBoss: true, bossName: 'Дон Корлеоне' },
    ],
  },
  {
    id: 'ch3_winter',
    order: 3,
    title: 'Зимняя Сказка',
    subtitle: 'Заснеженная площадь, гирлянды и ледяной шторм',
    image: '/assets/maps/chapter3_winter.jpg',
    aspectClass: 'aspect-[900/1320]',
    hasPaintedTrail: false,
    accentHex: '#7DD3FC',
    unlockLevel: 16,
    nodes: [
      { level: 16, xPct: 28, yPct: 84 },
      { level: 17, xPct: 72, yPct: 72 },
      { level: 18, xPct: 34, yPct: 58 },
      { level: 19, xPct: 66, yPct: 44 },
      { level: 20, xPct: 50, yPct: 28, isBoss: true, bossName: 'Ледяной Титан' },
    ],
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
    unlockLevel: 21,
    nodes: [
      { level: 21, xPct: 32, yPct: 82 },
      { level: 22, xPct: 68, yPct: 74 },
      { level: 23, xPct: 72, yPct: 56 },
      { level: 24, xPct: 28, yPct: 43 },
      { level: 25, xPct: 50, yPct: 24, isBoss: true, bossName: 'Капитан Пустоты' },
    ],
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
