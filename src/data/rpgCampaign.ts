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
  combatStyle: 'melee' | 'ranged';
  projectileIcon: string;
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
  mapX: number;
  mapY: number;
  battleBg: string;
  accentHex: string;
  startStage: number;
  endStage: number;
}

// 5 Floating Islands matching assets/rpg/world_map_3d.jpg (40 stages = 8 per island!)
export const RPG_CHAPTERS: RpgChapterDef[] = [
  {
    order: 1,
    id: 'ch1_islands',
    title: 'Звёздный остров',
    subtitle: 'Лагерь кристаллов и Архонт Туманности',
    mapX: 38,
    mapY: 84,
    battleBg: '/assets/rooms/living_room/base_v3_nebula.jpg',
    accentHex: '#5CE7FF',
    startStage: 1,
    endStage: 8,
  },
  {
    order: 2,
    id: 'ch2_mafia',
    title: 'Город космической мафии',
    subtitle: 'Неоновый нуар и Дон космической мафии',
    mapX: 67,
    mapY: 67,
    battleBg: '/assets/maps/chapter2_mafia.jpg',
    accentHex: '#E5B95C',
    startStage: 9,
    endStage: 16,
  },
  {
    order: 3,
    id: 'ch3_winter',
    title: 'Зимняя сказка',
    subtitle: 'Ледяной замок и Ледяной Титан',
    mapX: 46,
    mapY: 48,
    battleBg: '/assets/maps/chapter3_winter.jpg',
    accentHex: '#7DD3FC',
    startStage: 17,
    endStage: 24,
  },
  {
    order: 4,
    id: 'ch4_dungeon',
    title: 'Пиратское подземелье',
    subtitle: 'Бухта черепа и Капитан Пустоты',
    mapX: 33,
    mapY: 31,
    battleBg: '/assets/maps/chapter4_dungeon.jpg',
    accentHex: '#B06EFF',
    startStage: 25,
    endStage: 32,
  },
  {
    order: 5,
    id: 'ch5_citadel',
    title: 'Цитадель Туманности',
    subtitle: 'Финальный портал и Кракен Пустоты',
    mapX: 64,
    mapY: 16,
    battleBg: '/assets/rooms/living_room/base_v3_aurora.jpg',
    accentHex: '#FF6EC7',
    startStage: 33,
    endStage: 40,
  },
];

export const MONSTERS: Record<string, MonsterBlueprint> = {
  // Island 1
  slime_crystal: {
    id: 'slime_crystal',
    name: 'Кристальный слайм',
    title: 'Обитатель острова',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/crystal_amethyst.png',
    accentHex: '#B06EFF',
    badgeIcon: '/assets/rpg/enemies/ch1_star_islands/crystal_slime.png',
    hp: 460,
    atk: 42,
    def: 6,
    atkSpeedMs: 1850,
    skillName: 'Слизь-рывок',
  },
  star_imp: {
    id: 'star_imp',
    name: 'Звёздный бесёнок',
    title: 'Охотник за светом',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/orb_lightning_ball.png',
    accentHex: '#FF7A59',
    badgeIcon: '/assets/rpg/enemies/ch1_star_islands/star_imp.png',
    hp: 490,
    atk: 54,
    def: 8,
    atkSpeedMs: 1750,
    skillName: 'Плазма-искра',
  },
  asteroid_golem: {
    id: 'asteroid_golem',
    name: 'Астероидный голем',
    title: 'Страж осколков',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/crystal_sapphire.png',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/rpg/enemies/ch1_star_islands/asteroid_golem.png',
    hp: 940,
    atk: 64,
    def: 16,
    atkSpeedMs: 2150,
    skillName: 'Каменный удар',
  },
  boss_archon: {
    id: 'boss_archon',
    name: 'Архонт Туманности',
    title: 'Босс Острова 1',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/stardust_magenta_ribbon.png',
    accentHex: '#E5B95C',
    badgeIcon: '/assets/rpg/enemies/ch1_star_islands/boss_nebula_archon.png',
    isBoss: true,
    hp: 2600,
    atk: 94,
    def: 20,
    atkSpeedMs: 1900,
    skillName: 'Луч Небулы',
  },

  // Island 2
  noir_gremlin: {
    id: 'noir_gremlin',
    name: 'Теневой гремлин',
    title: 'Боец синдиката',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/star_flare_gold.png',
    accentHex: '#E5B95C',
    badgeIcon: '/assets/rpg/enemies/ch2_cosmic_mafia/shadow_gremlin.png',
    hp: 780,
    atk: 78,
    def: 14,
    atkSpeedMs: 1650,
    skillName: 'Удар битой',
  },
  clock_drone: {
    id: 'clock_drone',
    name: 'Заводной дрон',
    title: 'Меха-стрелок',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/meteor_cyan_trail.png',
    accentHex: '#F59E0B',
    badgeIcon: '/assets/rpg/enemies/ch2_cosmic_mafia/clockwork_drone.png',
    hp: 860,
    atk: 90,
    def: 16,
    atkSpeedMs: 1650,
    skillName: 'Тикающий залп',
  },
  bouncer_rhino: {
    id: 'bouncer_rhino',
    name: 'Носорог-вышибала',
    title: 'Охрана клуба',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/star_flare_gold.png',
    accentHex: '#B06EFF',
    badgeIcon: '/assets/rpg/enemies/ch2_cosmic_mafia/rhino_bouncer.png',
    hp: 1460,
    atk: 98,
    def: 26,
    atkSpeedMs: 2100,
    skillName: 'Броне-таран',
  },
  boss_don: {
    id: 'boss_don',
    name: 'Дон космической мафии',
    title: 'Босс Острова 2',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/orb_sun_energy.png',
    accentHex: '#FF4D6D',
    badgeIcon: '/assets/rpg/enemies/ch2_cosmic_mafia/boss_mafia_don.png',
    isBoss: true,
    hp: 4300,
    atk: 132,
    def: 32,
    atkSpeedMs: 1850,
    skillName: 'Рубиновая Трость',
  },

  // Island 3
  ice_goblin: {
    id: 'ice_goblin',
    name: 'Ледяной гоблин',
    title: 'Метатель снежков',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/orb_frost_crystal.png',
    accentHex: '#7DD3FC',
    badgeIcon: '/assets/rpg/enemies/ch3_winter_tale/ice_goblin.png',
    hp: 1120,
    atk: 110,
    def: 22,
    atkSpeedMs: 1700,
    skillName: 'Снежный ком',
  },
  frost_owl: {
    id: 'frost_owl',
    name: 'Дух морозной совы',
    title: 'Дух вьюги',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/orb_frost_crystal.png',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/rpg/enemies/ch3_winter_tale/frost_owl_spirit.png',
    hp: 1240,
    atk: 128,
    def: 20,
    atkSpeedMs: 1600,
    skillName: 'Вьюга',
  },
  yeti_guard: {
    id: 'yeti_guard',
    name: 'Снежный йети',
    title: 'Страж замка',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/orb_frost_crystal.png',
    accentHex: '#60A5FA',
    badgeIcon: '/assets/rpg/enemies/ch3_winter_tale/snow_yeti.png',
    hp: 2150,
    atk: 140,
    def: 36,
    atkSpeedMs: 2050,
    skillName: 'Обвал льда',
  },
  boss_titan: {
    id: 'boss_titan',
    name: 'Ледяной Титан',
    title: 'Босс Острова 3',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/orb_frost_crystal.png',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/rpg/enemies/ch3_winter_tale/boss_ice_titan.png',
    isBoss: true,
    hp: 6500,
    atk: 178,
    def: 42,
    atkSpeedMs: 1800,
    skillName: 'Меч Ледника',
  },

  // Island 4
  ghost_pirate: {
    id: 'ghost_pirate',
    name: 'Призрачный пират',
    title: 'Матрос бездны',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/nebula_cyan_puff.png',
    accentHex: '#3DE0A3',
    badgeIcon: '/assets/rpg/enemies/ch4_pirate_dungeon/ghost_skeleton_pirate.png',
    hp: 1650,
    atk: 150,
    def: 30,
    atkSpeedMs: 1700,
    skillName: 'Призрачная сабля',
  },
  space_crab: {
    id: 'space_crab',
    name: 'Космический краб',
    title: 'Броня глубин',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/crystal_sapphire.png',
    accentHex: '#FF4D6D',
    badgeIcon: '/assets/rpg/enemies/ch4_pirate_dungeon/deep_space_crab.png',
    hp: 2550,
    atk: 162,
    def: 48,
    atkSpeedMs: 1980,
    skillName: 'Клешня-тиски',
  },
  kraken_knight: {
    id: 'kraken_knight',
    name: 'Воин-кракен',
    title: 'Гвардия пустоты',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/nebula_cyan_puff.png',
    accentHex: '#B06EFF',
    badgeIcon: '/assets/rpg/enemies/ch4_pirate_dungeon/kraken_warrior.png',
    hp: 2280,
    atk: 188,
    def: 40,
    atkSpeedMs: 1720,
    skillName: 'Трезубец бури',
  },
  boss_void: {
    id: 'boss_void',
    name: 'Капитан Пустоты',
    title: 'Босс Острова 4',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/stardust_magenta_ribbon.png',
    accentHex: '#FF6EC7',
    badgeIcon: '/assets/rpg/enemies/ch4_pirate_dungeon/boss_captain_of_the_void.png',
    isBoss: true,
    hp: 9400,
    atk: 228,
    def: 52,
    atkSpeedMs: 1720,
    skillName: 'Проклятый Якорь',
  },

  // Island 5 — Цитадель Туманности (NEW Mega Pack Mobs!)
  magma_demon: {
    id: 'magma_demon',
    name: 'Магма-Демон',
    title: 'Пламя цитадели',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/orb_sun_energy.png',
    accentHex: '#FF7A59',
    badgeIcon: '/assets/rpg/enemies/ch5_citadel/magma_demon.png',
    hp: 2650,
    atk: 215,
    def: 44,
    atkSpeedMs: 1680,
    skillName: 'Огненный удар',
  },
  electro_jelly: {
    id: 'electro_jelly',
    name: 'Электро-Медуза',
    title: 'Разряд туманности',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/orb_lightning_ball.png',
    accentHex: '#5CE7FF',
    badgeIcon: '/assets/rpg/enemies/ch5_citadel/electro_jelly.png',
    hp: 2450,
    atk: 235,
    def: 36,
    atkSpeedMs: 1580,
    skillName: 'Ток авроры',
  },
  crystal_gargoyle: {
    id: 'crystal_gargoyle',
    name: 'Аметист-Горгулья',
    title: 'Страж портала',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/crystal_amethyst.png',
    accentHex: '#B06EFF',
    badgeIcon: '/assets/rpg/enemies/ch5_citadel/crystal_gargoyle.png',
    hp: 3450,
    atk: 226,
    def: 56,
    atkSpeedMs: 1860,
    skillName: 'Когти кристалла',
  },
  cyber_wolf: {
    id: 'cyber_wolf',
    name: 'Кибер-Волк',
    title: 'Охотник бездны',
    combatStyle: 'melee',
    projectileIcon: '/assets/rpg/vfx/meteor_cyan_trail.png',
    accentHex: '#3DE0A3',
    badgeIcon: '/assets/rpg/enemies/ch5_citadel/cyber_wolf.png',
    hp: 3100,
    atk: 256,
    def: 46,
    atkSpeedMs: 1480,
    skillName: 'Плазма-укус',
  },
  boss_nebula_kraken: {
    id: 'boss_nebula_kraken',
    name: 'Кракен Туманности',
    title: 'Финальный Титан',
    combatStyle: 'ranged',
    projectileIcon: '/assets/rpg/vfx/stardust_magenta_ribbon.png',
    accentHex: '#FF6EC7',
    badgeIcon: '/assets/rpg/enemies/ch5_citadel/boss_nebula_kraken.png',
    isBoss: true,
    hp: 14200,
    atk: 288,
    def: 66,
    atkSpeedMs: 1620,
    skillName: 'Око Галактики',
  },
};

const HERO_AV: Record<HeroId, string> = {
  bron: '/assets/characters/medallion_bron.png',
  kvint: '/assets/characters/medallion_kvint.png',
  sola: '/assets/characters/medallion_sola.png',
  keks: '/assets/characters/medallion_keks.png',
};

const STAGE_TITLES = [
  // Island 1 (1-8)
  'Лагерь у костра', 'Кристальный ручей', 'Засада бесёнков', 'Старая обсерватория',
  'Тропа големов', 'Мост звёзд', 'Врата архипелага', 'Архонт Туманности',
  // Island 2 (9-16)
  'Неоновый причал', 'Переулок теней', 'Клуб «Аметист»', 'Часовая башня',
  'Охрана синдиката', 'Тайный сейф', 'Приёмная Дона', 'Дон космической мафии',
  // Island 3 (17-24)
  'Снежный перевал', 'Ледяная арка', 'Пруд созвездий', 'Охота сов',
  'Пещера йети', 'Снежный мост', 'Ворота дворца', 'Ледяной Титан',
  // Island 4 (25-32)
  'Призрачный причал', 'Грот черепа', 'Трюм галеона', 'Крабовый риф',
  'Клятва корсаров', 'Пролив бурь', 'Трон глубин', 'Капитан Пустоты',
  // Island 5 (33-40)
  'Огненная терраса', 'Залив медуз', 'Башня горгулий', 'Стая кибер-волков',
  'Арена кристаллов', 'Солнечный алтарь', 'Врата бездны', 'Кракен Туманности',
];

const STORY_SCRIPTS: Record<number, StoryDialogueLine[]> = {
  1: [
    { speaker: 'Квинт', avatar: HERO_AV.kvint, side: 'left', text: 'Высаживаемся на Звёздном острове! Призывай героев и объединяй одинаковых в ★2!' },
    { speaker: 'Брон', avatar: HERO_AV.bron, side: 'left', text: 'Ставь меня в первый ряд — прикрою щитом всю команду!' },
  ],
  8: [
    { speaker: 'Архонт Туманности', avatar: '/assets/rpg/enemies/ch1_star_islands/boss_nebula_archon.png', side: 'right', text: 'Посмотрим, хватит ли вам мощи пройти мои врата!' },
    { speaker: 'Кекс', avatar: HERO_AV.keks, side: 'left', text: 'Буль-буль! Копи ману и жми Метеор с Молнией!' },
  ],
  16: [
    { speaker: 'Дон космической мафии', avatar: '/assets/rpg/enemies/ch2_cosmic_mafia/boss_mafia_don.png', side: 'right', text: 'В моём городе вы не выстоите и трёх раундов!' },
  ],
  24: [
    { speaker: 'Ледяной Титан', avatar: '/assets/rpg/enemies/ch3_winter_tale/boss_ice_titan.png', side: 'right', text: 'Холод остановит ваши клинки!' },
  ],
  32: [
    { speaker: 'Капитан Пустоты', avatar: '/assets/rpg/enemies/ch4_pirate_dungeon/boss_captain_of_the_void.png', side: 'right', text: 'Пиратское подземелье станет вашим последним портом!' },
  ],
  33: [
    { speaker: 'Сола', avatar: HERO_AV.sola, side: 'right', text: 'Мы достигли Цитадели Туманности! Впереди самые сильные стражи вселенной!' },
  ],
  40: [
    { speaker: 'Кракен Туманности', avatar: '/assets/rpg/enemies/ch5_citadel/boss_nebula_kraken.png', side: 'right', text: 'Вся сила портала в моих щупальцах. Попробуй остановить меня!' },
  ],
};

function makeStage(id: number): RpgStageDef {
  const chIdx = Math.floor((id - 1) / 8);
  const local = ((id - 1) % 8) + 1;
  const isBoss = local === 8;

  let waves: string[][];
  let dropItemId: string | undefined;

  if (chIdx === 0) {
    waves = isBoss
      ? [['slime_crystal', 'star_imp'], ['asteroid_golem', 'star_imp'], ['boss_archon', 'star_imp']]
      : [['slime_crystal', 'slime_crystal'], ['slime_crystal', 'star_imp'], local >= 4 ? ['asteroid_golem', 'slime_crystal'] : ['star_imp', 'star_imp']];
    dropItemId = isBoss ? 'wpn_corsair' : local === 4 ? 'wpn_wrench' : 'hat_bandana';
  } else if (chIdx === 1) {
    waves = isBoss
      ? [['noir_gremlin', 'clock_drone'], ['bouncer_rhino', 'clock_drone'], ['boss_don', 'noir_gremlin']]
      : [['noir_gremlin', 'noir_gremlin'], ['clock_drone', 'noir_gremlin'], ['bouncer_rhino', 'clock_drone']];
    dropItemId = isBoss ? 'armor_noir' : local === 4 ? 'hat_fedora' : 'art_watch';
  } else if (chIdx === 2) {
    waves = isBoss
      ? [['ice_goblin', 'frost_owl'], ['yeti_guard', 'frost_owl'], ['boss_titan', 'ice_goblin']]
      : [['ice_goblin', 'ice_goblin'], ['frost_owl', 'ice_goblin'], ['yeti_guard', 'frost_owl']];
    dropItemId = isBoss ? 'hat_crown' : local === 4 ? 'armor_winter' : 'wpn_staff';
  } else if (chIdx === 3) {
    waves = isBoss
      ? [['ghost_pirate', 'kraken_knight'], ['space_crab', 'kraken_knight'], ['boss_void', 'ghost_pirate']]
      : [['ghost_pirate', 'ghost_pirate'], ['space_crab', 'ghost_pirate'], ['kraken_knight', 'space_crab']];
    dropItemId = isBoss ? 'wpn_mythic_blade' : local === 4 ? 'armor_gold_paladin' : 'art_solar';
  } else {
    waves = isBoss
      ? [['magma_demon', 'electro_jelly'], ['crystal_gargoyle', 'cyber_wolf'], ['boss_nebula_kraken', 'electro_jelly']]
      : [['magma_demon', 'electro_jelly'], ['crystal_gargoyle', 'magma_demon'], ['cyber_wolf', 'electro_jelly']];
    dropItemId = isBoss ? 'art_mythic_orb' : local === 4 ? 'hat_mythic_helm' : 'armor_mythic_aegis';
  }

  return {
    id,
    chapterOrder: chIdx + 1,
    localIndex: local,
    title: STAGE_TITLES[id - 1] ?? `Этап ${id}`,
    isBoss,
    bossName: isBoss
      ? chIdx === 0 ? 'Архонт Туманности'
      : chIdx === 1 ? 'Дон космической мафии'
      : chIdx === 2 ? 'Ледяной Титан'
      : chIdx === 3 ? 'Капитан Пустоты'
      : 'Кракен Туманности'
      : undefined,
    recommendedPower: Math.round(1600 + (id - 1) * 320 + (isBoss ? 500 : 0)),
    goldReward: Math.round(120 + id * 30 + (isBoss ? 260 : 0)),
    crystalReward: isBoss ? 140 + chIdx * 40 : local % 2 === 0 ? 35 : 20,
    xpReward: Math.round(70 + id * 16 + (isBoss ? 100 : 0)),
    dropItemId,
    dropChancePct: isBoss ? 100 : 42,
    waves,
    dialogue: STORY_SCRIPTS[id],
  };
}

export const RPG_STAGES: RpgStageDef[] = Array.from({ length: 40 }, (_, i) => makeStage(i + 1));

export function getStageDef(stageId: number): RpgStageDef {
  return RPG_STAGES[Math.max(0, Math.min(RPG_STAGES.length - 1, stageId - 1))];
}

export function getChapterForStage(stageId: number): RpgChapterDef {
  const ch = Math.max(1, Math.min(5, Math.ceil(stageId / 8)));
  return RPG_CHAPTERS[ch - 1];
}
