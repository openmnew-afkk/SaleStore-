import type {
  Match3SpriteItem,
  RoomBlueprint,
  RoomSlotBlueprint,
} from '../types/game';

export const MATCH3_SPRITES: Match3SpriteItem[] = [
  { id: 'gem_red', label: 'Огненная комета', kind: 'gem', src: '/assets/match3/alien_red.svg' },
  { id: 'gem_gold', label: 'Звезда Солы', kind: 'gem', src: '/assets/match3/alien_gold.svg' },
  { id: 'gem_green', label: 'Био-капсула', kind: 'gem', src: '/assets/match3/alien_green.svg' },
  { id: 'gem_blue', label: 'Мини-планета', kind: 'gem', src: '/assets/match3/alien_blue.svg' },
  { id: 'gem_purple', label: 'Кристалл Брона', kind: 'gem', src: '/assets/match3/alien_purple.svg' },
  { id: 'gem_pink', label: 'Плод туманности', kind: 'gem', src: '/assets/match3/alien_pink.svg' },
  { id: 'booster_rocket', label: 'Плазма-луч', kind: 'booster', src: '/assets/match3/alien_laser.svg' },
  { id: 'booster_bomb', label: 'Грави-ядро', kind: 'booster', src: '/assets/match3/alien_gravibomb.svg' },
  { id: 'booster_rainbow', label: 'Чёрная дыра', kind: 'booster', src: '/assets/match3/alien_blackhole.svg' },
  { id: 'booster_plane', label: 'Мини-НЛО', kind: 'booster', src: '/assets/match3/alien_ufo.svg' },
  { id: 'blocker_ice', label: 'Крио-слизь', kind: 'blocker', src: '/assets/match3/alien_slime.svg' },
  { id: 'blocker_crate', label: 'Космо-ящик', kind: 'blocker', src: '/assets/match3/alien_crate.svg' },
];

function makeThreeStyles(
  slotId: string,
  baseStars: number,
  altCoins: number
): RoomSlotBlueprint['styles'] {
  return [
    {
      id: `${slotId}_scandi`,
      name: 'Космо-Уют',
      paletteLabel: 'Тёплый неон и мягкое облако',
      accentHex: '#F3E5D0',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_neo`,
      name: 'Неон-Кибер',
      paletteLabel: 'Голограммы и звёздный хром',
      accentHex: '#F6D28B',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_luxe`,
      name: 'Кристальный Люкс',
      paletteLabel: 'Самоцветы Брона и золото Солы',
      accentHex: '#A78BFA',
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
    beforeImage: '/assets/rooms/living_room/before.jpg',
    afterImages: {
      neo: '/assets/rooms/living_room/neo.jpg',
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

export function getRoomBlueprint(roomId: string): RoomBlueprint {
  return (
    MANSION_ROOMS.find((room) => room.id === roomId) ?? MANSION_ROOMS[0]
  );
}
