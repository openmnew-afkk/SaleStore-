import type {
  Match3SpriteItem,
  RoomBlueprint,
  RoomSlotBlueprint,
} from '../types/game';

export const MATCH3_SPRITES: Match3SpriteItem[] = [
  { id: 'gem_red', label: 'Рубин', kind: 'gem', src: '/assets/match3/gem_red.png' },
  { id: 'gem_gold', label: 'Янтарь', kind: 'gem', src: '/assets/match3/gem_gold.png' },
  { id: 'gem_green', label: 'Изумруд', kind: 'gem', src: '/assets/match3/gem_green.png' },
  { id: 'gem_blue', label: 'Сапфир', kind: 'gem', src: '/assets/match3/gem_blue.png' },
  { id: 'gem_purple', label: 'Аметист', kind: 'gem', src: '/assets/match3/gem_purple.png' },
  { id: 'gem_pink', label: 'Жемчуг', kind: 'gem', src: '/assets/match3/gem_pink.png' },
  { id: 'booster_rocket', label: 'Ракета', kind: 'booster', src: '/assets/match3/booster_rocket.png' },
  { id: 'booster_bomb', label: 'Бомба', kind: 'booster', src: '/assets/match3/booster_bomb.png' },
  { id: 'booster_rainbow', label: 'Призма', kind: 'booster', src: '/assets/match3/booster_rainbow.png' },
  { id: 'booster_plane', label: 'Самолёт', kind: 'booster', src: '/assets/match3/booster_plane.png' },
  { id: 'blocker_ice', label: 'Лёд', kind: 'blocker', src: '/assets/match3/blocker_ice.png' },
  { id: 'blocker_crate', label: 'Ящик', kind: 'blocker', src: '/assets/match3/blocker_crate.png' },
];

function makeThreeStyles(
  slotId: string,
  baseStars: number,
  altCoins: number
): RoomSlotBlueprint['styles'] {
  return [
    {
      id: `${slotId}_scandi`,
      name: 'Сканди-Уют',
      paletteLabel: 'Тёплый дуб и лён',
      accentHex: '#F3E5D0',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_neo`,
      name: 'Неоклассика',
      paletteLabel: 'Шёлк и шампань',
      accentHex: '#F6D28B',
      costStars: baseStars,
      altCoins,
    },
    {
      id: `${slotId}_luxe`,
      name: 'Тёмный Люкс',
      paletteLabel: 'Орех, бархат и латунь',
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
    title: 'Каминная Гостиная',
    subtitle: 'Сердце старого особняка с эркерным окном и камином',
    unlockRequirementText: 'Открыта с начала игры',
    beforeImage: '/assets/rooms/living_room/before.jpg',
    afterImages: {
      neo: '/assets/rooms/living_room/neo.jpg',
    },
    slots: [
      { id: 'floor', title: 'Паркетный пол', order: 1, styles: makeThreeStyles('floor', 1, 250) },
      { id: 'walls', title: 'Стены и молдинги', order: 2, styles: makeThreeStyles('walls', 1, 250) },
      { id: 'window', title: 'Эркерное окно и шторы', order: 3, styles: makeThreeStyles('window', 2, 350) },
      { id: 'fireplace', title: 'Мраморный камин', order: 4, styles: makeThreeStyles('fireplace', 2, 400) },
      { id: 'sofa', title: 'Главный диван', order: 5, styles: makeThreeStyles('sofa', 2, 450) },
      { id: 'rug', title: 'Ковёр и столик', order: 6, styles: makeThreeStyles('rug', 2, 350) },
      { id: 'chandelier', title: 'Хрустальная люстра', order: 7, styles: makeThreeStyles('chandelier', 3, 500) },
    ],
  },
  {
    id: 'bedroom',
    order: 2,
    title: 'Панорамная Спальня',
    subtitle: 'Уютная мансарда с видом на звёздный сад',
    unlockRequirementText: 'Откроется после ремонта Гостиной',
    slots: [
      { id: 'floor', title: 'Шумопоглощающий паркет', order: 1, styles: makeThreeStyles('bed_floor', 2, 300) },
      { id: 'walls', title: 'Декор стен и бра', order: 2, styles: makeThreeStyles('bed_walls', 2, 300) },
      { id: 'bed', title: 'Кровать с балдахином', order: 3, styles: makeThreeStyles('bed_main', 3, 550) },
      { id: 'curtains', title: 'Панорамные портьеры', order: 4, styles: makeThreeStyles('bed_curtains', 2, 400) },
      { id: 'vanity', title: 'Туалетный столик', order: 5, styles: makeThreeStyles('bed_vanity', 2, 450) },
      { id: 'rug', title: 'Мягкий прикроватный ковёр', order: 6, styles: makeThreeStyles('bed_rug', 2, 350) },
      { id: 'lamp', title: 'Дизайнерский светильник', order: 7, styles: makeThreeStyles('bed_lamp', 3, 500) },
    ],
  },
  {
    id: 'conservatory',
    order: 3,
    title: 'Зимний Сад и Терраса',
    subtitle: 'Стеклянный купол, фонтан и вечерняя лаунж-зона',
    unlockRequirementText: 'Откроется после ремонта Спальни',
    slots: [
      { id: 'tiles', title: 'Мозаичный пол', order: 1, styles: makeThreeStyles('con_tiles', 2, 350) },
      { id: 'dome', title: 'Стеклянный витраж купола', order: 2, styles: makeThreeStyles('con_dome', 3, 500) },
      { id: 'fountain', title: 'Мраморный мини-фонтан', order: 3, styles: makeThreeStyles('con_fountain', 3, 600) },
      { id: 'plants', title: 'Редкие растения и арка', order: 4, styles: makeThreeStyles('con_plants', 2, 400) },
      { id: 'swing', title: 'Подвесное кресло-кокон', order: 5, styles: makeThreeStyles('con_swing', 3, 500) },
      { id: 'tea', title: 'Стол для вечернего чая', order: 6, styles: makeThreeStyles('con_tea', 2, 450) },
      { id: 'lights', title: 'Огни и гирлянды сада', order: 7, styles: makeThreeStyles('con_lights', 3, 550) },
    ],
  },
];

export function getRoomBlueprint(roomId: string): RoomBlueprint {
  return (
    MANSION_ROOMS.find((room) => room.id === roomId) ?? MANSION_ROOMS[0]
  );
}
