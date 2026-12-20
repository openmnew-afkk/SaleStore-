import type { HeroId } from '../types/rpg';

export interface StoryDialogueLine {
  speaker: string;
  avatar: string;
  side: 'left' | 'right';
  text: string;
}

export interface MonsterBlueprint {
  id: string;
  name: string;
  title: string;
  accentHex: string;
  badgeIcon: string;
  isBoss?: boolean;
  hp: number;
  atk: number;
  def: number;
  atkSpeedMs: number;
  skillName: string;
}

export interface RpgStageDef {
  id: number;
  chapterOrder: number;
  localIndex: number;
  title: string;
  isBoss?: boolean;
  bossName?: string;
  recommendedPower: number;
  goldReward: number;
  crystalReward: number;
  xpReward: number;
  dropItemId?: string;
  dropChancePct: number;
  waves: string[][];
  dialogue?: StoryDialogueLine[];
}

export interface RpgChapterDef {
  order: number;
  id: string;
  title: string;
  subtitle: string;
  mapImage: string;
  battleBg: string;
  accentHex: string;
  startStage: number;
  endStage: number;
}

export const RPG_CHAPTERS: RpgChapterDef[] = [
  {
    order: 1,
    id: 'ch1_islands',
    title: 'Звёздные Острова',
    subtitle: 'Осколки авроры и Архонт Туманности',
    mapImage: '/assets/maps/chapter1_islands.jpg',
    battleBg: '/assets/rooms/living_room/base_v3_nebula.jpg',
    accentHex: '#5CE7FF',
    startStage: 1,
    endStage: 10,
  },
  {
    order: 2,
    id: 'ch2_mafia',
    title: 'Космо-Мафия «Нуар»',
    subtitle: 'Тайный синдикат и Дон Корлеоне',
    mapImage: '/assets/maps/chapter2_mafia.jpg',
    battleBg: '/assets/maps/chapter2_mafia.jpg',
    accentHex: '#E5B95C',
    startStage: 11,
    endStage: 20,
  },
  {
    order: 3,
    id: 'ch3_winter',
    title: 'Зимняя Сказка',
    subtitle: 'Кристальная вьюга и Ледяной Титан',
    mapImage: '/assets/maps/chapter3_winter.jpg',
    battleBg: '/assets/maps/chapter3_winter.jpg',
    accentHex: '#7DD3FC',
    startStage: 21,
    endStage: 30,
  },
  {
    order: 4,
    id: 'ch4_dungeon',
    title: 'Пиратское Подземелье',
    subtitle: 'Призрачный галеон и Капитан Пустоты',
    mapImage: '/assets/maps/chapter4_dungeon.jpg',
    battleBg: '/assets/maps/chapter4_dungeon.jpg',
    accentHex: '#C084FC',
    startStage: 31,
    endStage: 40,
  },
];

export const MONSTERS: Record<string, MonsterBlueprint> = {
  // Ch 1
  slime_crystal: {
    id: 'slime_crystal',
    name: 'Кристал-Слизень',
    title: 'Проказник рифа',
    accentHex: '#C084FC',
    badgeIcon: '/assets/match3/star_gem_purple.png',
    hp: 420,
    atk: 42,
    def: 6,
    atkSpeedMs: 1850,
    skillName: 'Слизь-плевок',
  },
  star_imp: {
    id: 'star_imp',
    name: 'Звёздный Бесёнок',
    title: 'Охотник за светом',
    accentHex: '#FF7A59',
    badgeIcon: '/assets/match3/star_gem_red.png',
    hp: 510,
    atk: 54,
    def: 8,
    atkSpeedMs: 1650,
    skillName: 'Лазер-искра',
  },
  asteroid_golem: {
    id: 'asteroid_golem',
    name: 'Астероид-Голем',
    title: 'Страж осколков',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/match3/star_gem_pink.png',
    hp: 860,
    atk: 64,
    def: 16,
    atkSpeedMs: 2100,
    skillName: 'Каменный удар',
  },
  boss_archon: {
    id: 'boss_archon',
    name: 'Архонт Туманности',
    title: 'Босс Главы 1',
    accentHex: '#E5B95C',
    badgeIcon: '/assets/match3/star_booster_bomb.png',
    isBoss: true,
    hp: 2550,
    atk: 98,
    def: 22,
    atkSpeedMs: 1750,
    skillName: 'Взрыв Небулы',
  },

  // Ch 2
  noir_gremlin: {
    id: 'noir_gremlin',
    name: 'Тень Переулка',
    title: 'Разведчик синдиката',
    accentHex: '#E5B95C',
    badgeIcon: '/assets/match3/star_gem_gold.png',
    hp: 760,
    atk: 78,
    def: 14,
    atkSpeedMs: 1550,
    skillName: 'Коварный выпад',
  },
  clock_drone: {
    id: 'clock_drone',
    name: 'Часовой Дрон',
    title: 'Меха-стрелок',
    accentHex: '#F59E0B',
    badgeIcon: '/assets/match3/star_booster_rocket.png',
    hp: 880,
    atk: 92,
    def: 18,
    atkSpeedMs: 1500,
    skillName: 'Тикающий залп',
  },
  bouncer_rhino: {
    id: 'bouncer_rhino',
    name: 'Вышибала-Носорог',
    title: 'Охрана клуба',
    accentHex: '#A78BFA',
    badgeIcon: '/assets/ui/icon_clans.png',
    hp: 1380,
    atk: 102,
    def: 28,
    atkSpeedMs: 2050,
    skillName: 'Броне-таран',
  },
  boss_don: {
    id: 'boss_don',
    name: 'Дон Корлеоне',
    title: 'Босс Главы 2',
    accentHex: '#F43F5E',
    badgeIcon: '/assets/match3/star_gem_red.png',
    isBoss: true,
    hp: 4400,
    atk: 142,
    def: 34,
    atkSpeedMs: 1650,
    skillName: 'Рубиновая Трость',
  },

  // Ch 3
  ice_goblin: {
    id: 'ice_goblin',
    name: 'Крио-Гоблин',
    title: 'Метатель снежков',
    accentHex: '#7DD3FC',
    badgeIcon: '/assets/match3/star_gem_blue.png',
    hp: 1120,
    atk: 116,
    def: 24,
    atkSpeedMs: 1600,
    skillName: 'Ледяной ком',
  },
  frost_owl: {
    id: 'frost_owl',
    name: 'Морозная Сова',
    title: 'Дух вьюги',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/match3/star_gem_pink.png',
    hp: 1260,
    atk: 134,
    def: 22,
    atkSpeedMs: 1450,
    skillName: 'Снежный вихрь',
  },
  yeti_guard: {
    id: 'yeti_guard',
    name: 'Кристал-Йети',
    title: 'Страж дворца',
    accentHex: '#60A5FA',
    badgeIcon: '/assets/ui/icon_hammer.png',
    hp: 2100,
    atk: 144,
    def: 38,
    atkSpeedMs: 1950,
    skillName: 'Обвал льда',
  },
  boss_titan: {
    id: 'boss_titan',
    name: 'Ледяной Титан',
    title: 'Босс Главы 3',
    accentHex: '#38BDF8',
    badgeIcon: '/assets/match3/star_booster_rainbow.png',
    isBoss: true,
    hp: 6900,
    atk: 186,
    def: 46,
    atkSpeedMs: 1680,
    skillName: 'Меч Ледника',
  },

  // Ch 4
  ghost_pirate: {
    id: 'ghost_pirate',
    name: 'Призрак-Корсар',
    title: 'Матрос бездны',
    accentHex: '#C084FC',
    badgeIcon: '/assets/characters/guest_grogg.png',
    hp: 1650,
    atk: 158,
    def: 34,
    atkSpeedMs: 1550,
    skillName: 'Призрачная сабля',
  },
  space_crab: {
    id: 'space_crab',
    name: 'Панцирный Краб',
    title: 'Броня глубин',
    accentHex: '#FB7185',
    badgeIcon: '/assets/match3/star_gem_red.png',
    hp: 2600,
    atk: 168,
    def: 52,
    atkSpeedMs: 1920,
    skillName: 'Клешня-тиски',
  },
  kraken_knight: {
    id: 'kraken_knight',
    name: 'Воин Кракена',
    title: 'Гвардия пустоты',
    accentHex: '#A855F7',
    badgeIcon: '/assets/match3/star_booster_bomb.png',
    hp: 2350,
    atk: 196,
    def: 44,
    atkSpeedMs: 1600,
    skillName: 'Удар щупалец',
  },
  boss_void: {
    id: 'boss_void',
    name: 'Капитан Пустоты',
    title: 'Финальный Босс',
    accentHex: '#F43F5E',
    badgeIcon: '/assets/match3/star_booster_rainbow.png',
    isBoss: true,
    hp: 10800,
    atk: 248,
    def: 60,
    atkSpeedMs: 1550,
    skillName: 'Проклятый Якорь',
  },
};

const HERO_AV: Record<HeroId, string> = {
  bron: '/assets/characters/medallion_bron.png',
  kvint: '/assets/characters/medallion_kvint.png',
  sola: '/assets/characters/medallion_sola.png',
  keks: '/assets/characters/medallion_keks.png',
};

const STAGE_TITLES = [
  // Ch 1 (1..10)
  'Пробуждение на рифе',
  'Кристальная тропа',
  'Засада бесёнков',
  'Мост авроры',
  'Гнездо големов',
  'Водопад звёзд',
  'Каменный страж',
  'Шёпот туманности',
  'Врата Архонта',
  'Архонт Туманности',
  // Ch 2 (11..20)
  'Дождливый порт',
  'Неоновый переулок',
  'Клуб «Аметист»',
  'Тайная сделка',
  'Башня часов',
  'Охрана синдиката',
  'Сейф квартала',
  'Крыша мегаполиса',
  'Приёмная Дона',
  'Дон Корлеоне',
  // Ch 3 (21..30)
  'Снежная граница',
  'Хрустальный лес',
  'Пруд созвездий',
  'Охота сов',
  'Тропа бурана',
  'Пещера йети',
  'Ледяной мост',
  'Северная цитадель',
  'Тронный зал',
  'Ледяной Титан',
  // Ch 4 (31..40)
  'Берег обломков',
  'Палуба призраков',
  'Трюм сокровищ',
  'Крабовый риф',
  'Клятва корсаров',
  'Грот рун',
  'Око Кракена',
  'Мачта бури',
  'Проклятый залив',
  'Капитан Пустоты',
];

const STORY_SCRIPTS: Record<number, StoryDialogueLine[]> = {
  1: [
    { speaker: 'Квинт', avatar: HERO_AV.kvint, side: 'left', text: 'Так-так, мы рухнули прямо на Звёздные Острова! Бластеры готовы?' },
    { speaker: 'Сола', avatar: HERO_AV.sola, side: 'right', text: 'Чувствую тьму в кристаллах. Местные слизни обезумели от энергии Пустоты!' },
    { speaker: 'Брон', avatar: HERO_AV.bron, side: 'left', text: 'Держитесь за моим щитом — прорвёмся к порталу и спасём Кекса!' },
  ],
  10: [
    { speaker: 'Архонт Туманности', avatar: '/assets/match3/star_booster_bomb.png', side: 'right', text: 'Никто не покинет архипелаг без моего позволения!' },
    { speaker: 'Кекс', avatar: HERO_AV.keks, side: 'left', text: 'Буль-буль! Я заряжу всем ульту — бейте вместе!' },
  ],
  11: [
    { speaker: 'Сола', avatar: HERO_AV.sola, side: 'right', text: 'Портал перенёс нас в нуарный мегаполис… Здесь всем правит Космо-Мафия!' },
    { speaker: 'Квинт', avatar: HERO_AV.kvint, side: 'left', text: 'Наконец-то место для стильного смокинга. Пора навести тут порядок!' },
  ],
  20: [
    { speaker: 'Дон Корлеоне', avatar: '/assets/match3/star_gem_red.png', side: 'right', text: 'Вы влезли в дела моего Синдиката. Сейчас моя рубиновая трость скажет последнее слово!' },
    { speaker: 'Брон', avatar: HERO_AV.bron, side: 'left', text: 'Мы пришли за ключом от Зимних Врат. Сдавайся по-хорошему!' },
  ],
  21: [
    { speaker: 'Кекс', avatar: HERO_AV.keks, side: 'left', text: 'У-у-у, снежинки! Но вьюга становится всё злее…' },
    { speaker: 'Сола', avatar: HERO_AV.sola, side: 'right', text: 'Усильте броню в Гардеробе — впереди Ледяной Титан!' },
  ],
  30: [
    { speaker: 'Ледяной Титан', avatar: '/assets/match3/star_booster_rainbow.png', side: 'right', text: 'Вечный холод поглотит ваш отряд!' },
    { speaker: 'Квинт', avatar: HERO_AV.kvint, side: 'left', text: 'Сейчас разогреем тебя плазма-зарядами!' },
  ],
  31: [
    { speaker: 'Брон', avatar: HERO_AV.bron, side: 'left', text: 'Пиратское Подземелье… Именно здесь спрятан последний осколок STAR NEST.' },
    { speaker: 'Сола', avatar: HERO_AV.sola, side: 'right', text: 'Приготовьтесь к финальной главе, команда!' },
  ],
  40: [
    { speaker: 'Капитан Пустоты', avatar: '/assets/match3/star_booster_rainbow.png', side: 'right', text: 'Вы прошли сквозь четыре мира… но бездна не отпускает героев!' },
    { speaker: 'Квинт', avatar: HERO_AV.kvint, side: 'left', text: 'ВСЕ УЛЬТЫ НА ПОЛНУЮ! За STAR NEST!' },
  ],
};

function makeStage(id: number): RpgStageDef {
  const chIdx = Math.floor((id - 1) / 10);
  const local = ((id - 1) % 10) + 1;
  const isBoss = local === 10;

  let waves: string[][];
  let dropItemId: string | undefined;

  if (chIdx === 0) {
    waves = isBoss
      ? [['slime_crystal', 'star_imp'], ['boss_archon', 'star_imp']]
      : local <= 3
      ? [['slime_crystal', 'slime_crystal']]
      : local <= 6
      ? [['slime_crystal', 'star_imp'], ['asteroid_golem']]
      : [['star_imp', 'asteroid_golem'], ['asteroid_golem', 'star_imp']];
    dropItemId = isBoss ? 'wpn_corsair' : local === 5 ? 'wpn_wrench' : local >= 7 ? 'armor_sapphire' : 'hat_bandana';
  } else if (chIdx === 1) {
    waves = isBoss
      ? [['noir_gremlin', 'clock_drone'], ['boss_don', 'bouncer_rhino']]
      : local <= 4
      ? [['noir_gremlin', 'clock_drone']]
      : [['noir_gremlin', 'bouncer_rhino'], ['clock_drone', 'noir_gremlin']];
    dropItemId = isBoss ? 'armor_noir' : local === 5 ? 'hat_fedora' : 'art_watch';
  } else if (chIdx === 2) {
    waves = isBoss
      ? [['ice_goblin', 'frost_owl'], ['boss_titan', 'yeti_guard']]
      : local <= 4
      ? [['ice_goblin', 'frost_owl']]
      : [['yeti_guard', 'frost_owl'], ['ice_goblin', 'yeti_guard']];
    dropItemId = isBoss ? 'hat_crown' : local === 5 ? 'armor_winter' : 'wpn_staff';
  } else {
    waves = isBoss
      ? [['ghost_pirate', 'kraken_knight'], ['boss_void', 'kraken_knight']]
      : local <= 4
      ? [['ghost_pirate', 'space_crab']]
      : [['space_crab', 'kraken_knight'], ['ghost_pirate', 'kraken_knight']];
    dropItemId = isBoss ? 'wpn_mythic_blade' : local === 5 ? 'armor_gold_paladin' : 'art_solar';
  }

  return {
    id,
    chapterOrder: chIdx + 1,
    localIndex: local,
    title: STAGE_TITLES[id - 1] ?? `Этап ${id}`,
    isBoss,
    bossName: isBoss
      ? chIdx === 0
        ? 'Архонт Туманности'
        : chIdx === 1
        ? 'Дон Корлеоне'
        : chIdx === 2
        ? 'Ледяной Титан'
        : 'Капитан Пустоты'
      : undefined,
    recommendedPower: Math.round(1800 + (id - 1) * 285 + (isBoss ? 520 : 0)),
    goldReward: Math.round(110 + id * 28 + (isBoss ? 220 : 0)),
    crystalReward: isBoss ? 120 + chIdx * 35 : local % 3 === 0 ? 35 : 20,
    xpReward: Math.round(60 + id * 14 + (isBoss ? 80 : 0)),
    dropItemId,
    dropChancePct: isBoss ? 100 : 38,
    waves,
    dialogue: STORY_SCRIPTS[id],
  };
}

export const RPG_STAGES: RpgStageDef[] = Array.from({ length: 40 }, (_, i) => makeStage(i + 1));

export function getStageDef(stageId: number): RpgStageDef {
  return RPG_STAGES[Math.max(0, Math.min(RPG_STAGES.length - 1, stageId - 1))];
}

export function getChapterForStage(stageId: number): RpgChapterDef {
  const ch = Math.max(1, Math.min(4, Math.ceil(stageId / 10)));
  return RPG_CHAPTERS[ch - 1];
}

// Clean S-curve node placement per chapter (10 stages)
export function getChapterNodePositions(stageId: number): { xPct: number; yPct: number } {
  const local = ((stageId - 1) % 10);
  const t = local / 9;
  const ch = Math.floor((stageId - 1) / 10);
  const phase = ch * 1.15;
  const yPct = Number((88 - t * 72).toFixed(1));
  const xPct = Number((50 + Math.sin(t * Math.PI * 2.8 + phase) * 25).toFixed(1));
  return { xPct, yPct };
}
