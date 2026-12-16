import type {
  Match3SpriteItem,
  RoomBlueprint,
  RoomSlotBlueprint,
} from '../types/game';

export const MATCH3_SPRITES: Match3SpriteItem[] = [
  { id: 'gem_red', label: 'Космо-рубин', kind: 'gem', src: '/assets/match3/star_gem_red.png' },
  { id: 'gem_gold', label: 'Звезда Солы', kind: 'gem', src: '/assets/match3/star_gem_gold.png' },
  { id: 'gem_green', label: 'Био-изумруд', kind: 'gem', src: '/assets/match3/star_gem_green.png' },
  { id: 'gem_blue', label: 'Сапфир-орб', kind: 'gem', src: '/assets/match3/star_gem_blue.png' },
  { id: 'gem_purple', label: 'Кристалл Брона', kind: 'gem', src: '/assets/match3/star_gem_purple.png' },
  { id: 'gem_pink', label: 'Жемчуг туманности', kind: 'gem', src: '/assets/match3/star_gem_pink.png' },
  { id: 'booster_rocket', label: 'Плазма-ракета', kind: 'booster', src: '/assets/match3/star_booster_rocket.png' },
  { id: 'booster_bomb', label: 'Грави-бомба', kind: 'booster', src: '/assets/match3/star_booster_bomb.png' },
  { id: 'booster_rainbow', label: 'Чёрная призма', kind: 'booster', src: '/assets/match3/star_booster_rainbow.png' },
  { id: 'booster_plane', label: 'Мини-дрон', kind: 'booster', src: '/assets/match3/star_booster_plane.png' },
  { id: 'blocker_ice', label: 'Крио-лёд', kind: 'blocker', src: '/assets/match3/star_blocker_ice.png' },
  { id: 'blocker_crate', label: 'Космо-ящик', kind: 'blocker', src: '/assets/match3/star_blocker_crate.png' },
];

export type DeckStyleVariant = 'scandi' | 'neo' | 'luxe';

export const DECK_STYLE_IMAGES: Record<DeckStyleVariant, string> = {
  scandi: '/assets/rooms/deck/deck_after_scandi.jpg',
  neo: '/assets/rooms/deck/deck_after_neo.jpg',
  luxe: '/assets/rooms/deck/deck_after_luxe.jpg',
};

export function resolveStyleVariant(styleId: string): DeckStyleVariant {
  if (styleId.endsWith('_luxe') || styleId === 'luxe') return 'luxe';
  if (styleId.endsWith('_neo') || styleId === 'neo') return 'neo';
  return 'scandi';
}

export interface DeckZoneSpot {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  node: string;
}

export const DECK_ZONE_SPOTS: Record<string, DeckZoneSpot> = {
  // Room 1: Звёздная Каюта
  'living_room:floor': { nx: 0.21, ny: 0.69, rx: 0.16, ry: 0.13, node: 'cabin_center' },
  'living_room:walls': { nx: 0.21, ny: 0.34, rx: 0.15, ry: 0.19, node: 'cabin_center' },
  'living_room:window': { nx: 0.125, ny: 0.405, rx: 0.085, ry: 0.17, node: 'cabin_left' },
  'living_room:fireplace': { nx: 0.205, ny: 0.475, rx: 0.045, ry: 0.12, node: 'cabin_fireplace' },
  'living_room:sofa': { nx: 0.275, ny: 0.515, rx: 0.068, ry: 0.095, node: 'cabin_fireplace' },
  'living_room:rug': { nx: 0.21, ny: 0.63, rx: 0.11, ry: 0.09, node: 'cabin_center' },
  'living_room:chandelier': { nx: 0.235, ny: 0.295, rx: 0.055, ry: 0.09, node: 'cabin_center' },

  // Room 2: Био-Оранжерея
  'bedroom:floor': { nx: 0.51, ny: 0.72, rx: 0.17, ry: 0.16, node: 'green_center' },
  'bedroom:walls': { nx: 0.445, ny: 0.49, rx: 0.085, ry: 0.16, node: 'green_center' },
  'bedroom:bed': { nx: 0.41, ny: 0.59, rx: 0.07, ry: 0.1, node: 'green_south' },
  'bedroom:curtains': { nx: 0.555, ny: 0.315, rx: 0.075, ry: 0.14, node: 'green_table' },
  'bedroom:vanity': { nx: 0.57, ny: 0.48, rx: 0.075, ry: 0.095, node: 'green_table' },
  'bedroom:rug': { nx: 0.6, ny: 0.635, rx: 0.075, ry: 0.1, node: 'green_east' },
  'bedroom:lamp': { nx: 0.53, ny: 0.21, rx: 0.14, ry: 0.14, node: 'green_center' },

  // Room 3: Лунная Обсерватория
  'conservatory:tiles': { nx: 0.82, ny: 0.73, rx: 0.15, ry: 0.14, node: 'obs_center' },
  'conservatory:dome': { nx: 0.815, ny: 0.28, rx: 0.15, ry: 0.14, node: 'obs_center' },
  'conservatory:fountain': { nx: 0.765, ny: 0.545, rx: 0.065, ry: 0.14, node: 'obs_telescope' },
  'conservatory:plants': { nx: 0.93, ny: 0.625, rx: 0.048, ry: 0.09, node: 'obs_crystal' },
  'conservatory:swing': { nx: 0.865, ny: 0.5, rx: 0.065, ry: 0.13, node: 'obs_lounge' },
  'conservatory:tea': { nx: 0.81, ny: 0.695, rx: 0.09, ry: 0.075, node: 'obs_center' },
  'conservatory:lights': { nx: 0.825, ny: 0.415, rx: 0.135, ry: 0.07, node: 'obs_center' },
};

function makeThreeStyles(
  slotId: string,
  baseStars: number,
  altCoins: number
): RoomSlotBlueprint['styles'] {
  return [
    {
      id: `${slotId}_scandi`,
      name: 'Солнечный Уют',
      paletteLabel: 'Золото, крем и тёплое сияние',
      accentHex: '#F6D28B',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_neo`,
      name: 'Кибер-Неон',
      paletteLabel: 'Ледяной хром и бирюзовый неон',
      accentHex: '#38BDF8',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_luxe`,
      name: 'Аметист-Люкс',
      paletteLabel: 'Королевский аметист и розовое золото',
      accentHex: '#E879F9',
      costStars: baseStars,
      altCoins: altCoins + 100,
    },
  ];
}

export const MANSION_ROOMS: RoomBlueprint[] = [
  {
    id: 'living_room',
    order: 1,
    title: 'Звёздная Каюта',
    subtitle: 'Главный отсек корабля Солы, Квинта и Брона после посадки',
    unlockRequirementText: 'Открыта с начала полёта',
    beforeImage: '/assets/rooms/deck/deck_before.jpg',
    afterImages: {
      neo: '/assets/rooms/deck/deck_after.jpg',
    },
    slots: [
      { id: 'floor', title: 'Голо-пол отсека', order: 1, styles: makeThreeStyles('floor', 1, 250) },
      { id: 'walls', title: 'Светящиеся переборки', order: 2, styles: makeThreeStyles('walls', 1, 250) },
      { id: 'window', title: 'Панорамный иллюминатор', order: 3, styles: makeThreeStyles('window', 2, 350) },
      { id: 'fireplace', title: 'Плазма-камин Квинта', order: 4, styles: makeThreeStyles('fireplace', 2, 400) },
      { id: 'sofa', title: 'Диван-облако команды', order: 5, styles: makeThreeStyles('sofa', 2, 450) },
      { id: 'rug', title: 'Лежанка Люми и Комета', order: 6, styles: makeThreeStyles('rug', 2, 350) },
      { id: 'chandelier', title: 'Антиграви-люстра Солы', order: 7, styles: makeThreeStyles('chandelier', 3, 500) },
    ],
  },
  {
    id: 'bedroom',
    order: 2,
    title: 'Био-Оранжерея',
    subtitle: 'Светящиеся инопланетные джунгли и домик питомцев Люми и Комета',
    unlockRequirementText: 'Откроется после ремонта Звёздной Каюты',
    beforeImage: '/assets/rooms/deck/deck_before.jpg',
    afterImages: {
      neo: '/assets/rooms/deck/deck_after.jpg',
    },
    slots: [
      { id: 'floor', title: 'Био-тропа и мох', order: 1, styles: makeThreeStyles('bed_floor', 2, 300) },
      { id: 'walls', title: 'Стены со спорами света', order: 2, styles: makeThreeStyles('bed_walls', 2, 300) },
      { id: 'bed', title: 'Кокон-домик питомцев', order: 3, styles: makeThreeStyles('bed_main', 3, 550) },
      { id: 'curtains', title: 'Голо-водопад купола', order: 4, styles: makeThreeStyles('bed_curtains', 2, 400) },
      { id: 'vanity', title: 'Стенд Доктора Октава', order: 5, styles: makeThreeStyles('bed_vanity', 2, 450) },
      { id: 'rug', title: 'Игровая площадка Комета', order: 6, styles: makeThreeStyles('bed_rug', 2, 350) },
      { id: 'lamp', title: 'Орбитальные фонарики', order: 7, styles: makeThreeStyles('bed_lamp', 3, 500) },
    ],
  },
  {
    id: 'conservatory',
    order: 3,
    title: 'Лунная Обсерватория',
    subtitle: 'Стеклянный купол с телескопом и сценой для Леди Нимбы',
    unlockRequirementText: 'Откроется после Био-Оранжереи',
    beforeImage: '/assets/rooms/deck/deck_before.jpg',
    afterImages: {
      neo: '/assets/rooms/deck/deck_after.jpg',
    },
    slots: [
      { id: 'tiles', title: 'Звёздная карта пола', order: 1, styles: makeThreeStyles('con_tiles', 2, 350) },
      { id: 'dome', title: 'Голо-купол туманности', order: 2, styles: makeThreeStyles('con_dome', 3, 500) },
      { id: 'fountain', title: 'Левитирующий фонтан', order: 3, styles: makeThreeStyles('con_fountain', 3, 600) },
      { id: 'plants', title: 'Кристаллы силы Брона', order: 4, styles: makeThreeStyles('con_plants', 2, 400) },
      { id: 'swing', title: 'Трон-капсула Солы', order: 5, styles: makeThreeStyles('con_swing', 3, 500) },
      { id: 'tea', title: 'Сцена Леди Нимбы', order: 6, styles: makeThreeStyles('con_tea', 2, 450) },
      { id: 'lights', title: 'Гирлянды комет', order: 7, styles: makeThreeStyles('con_lights', 3, 550) },
    ],
  },
];

export const ROOM_CAMERA_PAN: Record<string, number> = {
  living_room: 0.08,
  bedroom: 0.5,
  conservatory: 0.92,
};

export function getRoomBlueprint(roomId: string): RoomBlueprint {
  return (
    MANSION_ROOMS.find((room) => room.id === roomId) ?? MANSION_ROOMS[0]
  );
}
