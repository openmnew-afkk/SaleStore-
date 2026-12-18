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

export const CABIN_STYLE_IMAGES: Record<DeckStyleVariant, string> = {
  scandi: '/assets/rooms/living_room/base_v3_nebula.jpg',
  neo: '/assets/rooms/living_room/base_v3_aurora.jpg',
  luxe: '/assets/rooms/living_room/base_v3_solar.jpg',
};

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

export interface RoomZoneSpot {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  zY: number;
  node: string;
}

export const ROOM_ZONE_SPOTS: Record<string, RoomZoneSpot> = {
  // Flagship Room 1: 3D Звёздное Святилище (900x1200 base_v3_*)
  // Pixel-locked coordinates matching starlight_sanctuary_lounge renders
  'living_room:floor': { nx: 0.5, ny: 0.88, rx: 0.68, ry: 0.24, zY: 0.14, node: 'center' },
  'living_room:chandelier': { nx: 0.5, ny: 0.14, rx: 0.64, ry: 0.23, zY: 0.2, node: 'center' },
  'living_room:walls': { nx: 0.58, ny: 0.42, rx: 0.5, ry: 0.27, zY: 0.3, node: 'shelf' },
  'living_room:window': { nx: 0.21, ny: 0.45, rx: 0.25, ry: 0.23, zY: 0.42, node: 'window_view' },
  'living_room:fireplace': { nx: 0.87, ny: 0.48, rx: 0.18, ry: 0.25, zY: 0.54, node: 'hearth' },
  'living_room:sofa': { nx: 0.31, ny: 0.63, rx: 0.24, ry: 0.12, zY: 0.66, node: 'sofa_spot' },
  'living_room:rug': { nx: 0.63, ny: 0.69, rx: 0.26, ry: 0.14, zY: 0.72, node: 'table_spot' },

  // Room 2: Био-Оранжерея (panoramic deck_before / deck_after centered on center wing)
  'bedroom:floor': { nx: 0.51, ny: 0.72, rx: 0.17, ry: 0.16, zY: 0.72, node: 'center' },
  'bedroom:walls': { nx: 0.445, ny: 0.49, rx: 0.085, ry: 0.16, zY: 0.45, node: 'left' },
  'bedroom:bed': { nx: 0.41, ny: 0.59, rx: 0.07, ry: 0.1, zY: 0.6, node: 'left' },
  'bedroom:curtains': { nx: 0.555, ny: 0.315, rx: 0.075, ry: 0.14, zY: 0.35, node: 'center' },
  'bedroom:vanity': { nx: 0.57, ny: 0.48, rx: 0.075, ry: 0.095, zY: 0.5, node: 'right' },
  'bedroom:rug': { nx: 0.6, ny: 0.635, rx: 0.075, ry: 0.1, zY: 0.68, node: 'right' },
  'bedroom:lamp': { nx: 0.53, ny: 0.21, rx: 0.14, ry: 0.14, zY: 0.22, node: 'center' },

  // Room 3: Лунная Обсерватория
  'conservatory:tiles': { nx: 0.82, ny: 0.73, rx: 0.15, ry: 0.14, zY: 0.72, node: 'center' },
  'conservatory:dome': { nx: 0.815, ny: 0.28, rx: 0.15, ry: 0.14, zY: 0.25, node: 'center' },
  'conservatory:fountain': { nx: 0.765, ny: 0.545, rx: 0.065, ry: 0.14, zY: 0.55, node: 'left' },
  'conservatory:plants': { nx: 0.93, ny: 0.625, rx: 0.048, ry: 0.09, zY: 0.64, node: 'right' },
  'conservatory:swing': { nx: 0.865, ny: 0.5, rx: 0.065, ry: 0.13, zY: 0.52, node: 'right' },
  'conservatory:tea': { nx: 0.81, ny: 0.695, rx: 0.09, ry: 0.075, zY: 0.7, node: 'center' },
  'conservatory:lights': { nx: 0.825, ny: 0.415, rx: 0.135, ry: 0.07, zY: 0.4, node: 'center' },
};

function makeThreeStyles(
  slotId: string,
  baseStars: number,
  altCoins: number
): RoomSlotBlueprint['styles'] {
  return [
    {
      id: `${slotId}_scandi`,
      name: 'Лавандовый Неон',
      paletteLabel: 'Неоновый купол, кристаллы и лаунж-капсула',
      accentHex: '#A78BFA',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_neo`,
      name: 'Бирюзовая Аврора',
      paletteLabel: 'Северное сияние, ледяные кольца и хром',
      accentHex: '#38BDF8',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_luxe`,
      name: 'Звёздный Закат',
      paletteLabel: 'Розовая туманность, персик и звёздное золото',
      accentHex: '#F472B6',
      costStars: baseStars,
      altCoins: altCoins + 100,
    },
  ];
}

export const MANSION_ROOMS: RoomBlueprint[] = [
  {
    id: 'living_room',
    order: 1,
    title: 'Звёздное Святилище',
    subtitle: 'Купольный лаунж Солы, Квинта, Брона, Люми и Комета',
    unlockRequirementText: 'Открыто с начала полёта',
    beforeImage: '/assets/rooms/living_room/base_v3_before.jpg',
    afterImages: {
      scandi: '/assets/rooms/living_room/base_v3_nebula.jpg',
      neo: '/assets/rooms/living_room/base_v3_aurora.jpg',
      luxe: '/assets/rooms/living_room/base_v3_solar.jpg',
    },
    slots: [
      { id: 'floor', title: 'Звёздный пол-подиум', order: 1, styles: makeThreeStyles('floor', 1, 250) },
      { id: 'walls', title: 'Неоновые стены и ниши', order: 2, styles: makeThreeStyles('walls', 1, 250) },
      { id: 'window', title: 'Купольное окно туманности', order: 3, styles: makeThreeStyles('window', 2, 350) },
      { id: 'fireplace', title: 'Кристальный очаг-портал', order: 4, styles: makeThreeStyles('fireplace', 2, 400) },
      { id: 'sofa', title: 'Парящий лаунж-диван', order: 5, styles: makeThreeStyles('sofa', 2, 450) },
      { id: 'rug', title: 'Голо-ковёр и капсула питомцев', order: 6, styles: makeThreeStyles('rug', 2, 350) },
      { id: 'chandelier', title: 'Орбитальная голо-люстра', order: 7, styles: makeThreeStyles('chandelier', 3, 500) },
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
