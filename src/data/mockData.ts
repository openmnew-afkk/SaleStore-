import type { Giveaway, GiveawayWinner, UserProfile } from '../types';

export const BOT_USERNAME =
  (import.meta.env.VITE_BOT_USERNAME as string | undefined) || 'salestore_giveaway_bot';

export const PRESET_COVERS: Array<{ label: string; url: string }> = [
  { label: 'iPhone 16 Pro', url: '/prizes/iphone-16-pro.svg' },
  { label: 'MacBook Air', url: '/prizes/macbook-air.svg' },
  { label: 'AirPods Max', url: '/prizes/airpods-max.svg' },
  { label: 'Telegram Premium', url: '/prizes/tg-premium.svg' },
  { label: 'PlayStation 5 Pro', url: '/prizes/ps5-pro.svg' },
  { label: 'Dyson Airwrap', url: '/prizes/dyson-airwrap.svg' },
];

export const MOCK_CURRENT_USER: UserProfile = {
  id: 'usr-current-001',
  telegram_id: 718492034,
  username: 'alex_volkov',
  first_name: 'Алексей Волков',
  photo_url: null,
  role: 'creator',
  created_at: new Date(Date.now() - 45 * 86_400_000).toISOString(),
};

const now = Date.now();
const hoursFromNow = (h: number) => new Date(now + h * 3_600_000).toISOString();
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();

export const INITIAL_MOCK_GIVEAWAYS: Giveaway[] = [
  {
    id: 'gw-iphone-16-pro',
    creator_id: 'usr-blogger-101',
    creatorName: 'Wylsa Tech Hub',
    creatorUsername: 'wylsa_hub',
    title: 'iPhone 16 Pro 256GB Desert Titanium',
    description:
      'Разыгрываем новый запечатанный iPhone 16 Pro среди подписчиков технологического комьюнити. Проверка подписок автоматическая, победитель выбирается криптографически случайным образом.',
    image_url: '/prizes/iphone-16-pro.svg',
    channels: [
      {
        id: 'ch-1',
        title: 'Tech Insider RU',
        username: 'tech_insider_ru',
        url: 'https://t.me/tech_insider_ru',
        subscribed: true,
      },
      {
        id: 'ch-2',
        title: 'SaleStore Official',
        username: 'salestore_official',
        url: 'https://t.me/salestore_official',
        subscribed: false,
      },
    ],
    ends_at: hoursFromNow(54),
    winners_count: 1,
    allow_referrals: true,
    status: 'active',
    created_at: hoursAgo(36),
    participantsCount: 1428,
    totalTickets: 2390,
    userJoined: true,
    userTickets: 3,
    userReferrals: 2,
    winners: [],
  },
  {
    id: 'gw-macbook-air',
    creator_id: 'usr-current-001',
    creatorName: 'Алексей Волков',
    creatorUsername: 'alex_volkov',
    title: 'MacBook Air 13" M3 Midnight',
    description:
      'Большой розыгрыш для моих подписчиков в честь 50 000 в канале! Лёгкий и мощный ноутбук для работы, дизайна и разработки с доставкой по всей стране.',
    image_url: '/prizes/macbook-air.svg',
    channels: [
      {
        id: 'ch-3',
        title: 'Volkov Dev & Design',
        username: 'volkov_design',
        url: 'https://t.me/volkov_design',
        subscribed: true,
      },
      {
        id: 'ch-4',
        title: 'UI/UX Сундук',
        username: 'uiux_sunduk',
        url: 'https://t.me/uiux_sunduk',
        subscribed: true,
      },
    ],
    ends_at: hoursFromNow(92),
    winners_count: 1,
    allow_referrals: true,
    status: 'active',
    created_at: hoursAgo(20),
    participantsCount: 864,
    totalTickets: 1315,
    userJoined: false,
    userTickets: 0,
    userReferrals: 0,
    winners: [],
  },
  {
    id: 'gw-tg-premium',
    creator_id: 'usr-blogger-102',
    creatorName: 'Crypto & Product',
    creatorUsername: 'product_wave',
    title: '10 подписок Telegram Premium на год',
    description:
      'Дарим сразу 10 годовых подписок Telegram Premium. Чем больше друзей пригласишь по своей ссылке, тем выше шанс забрать подписку.',
    image_url: '/prizes/tg-premium.svg',
    channels: [
      {
        id: 'ch-5',
        title: 'Product Wave',
        username: 'product_wave',
        url: 'https://t.me/product_wave',
        subscribed: false,
      },
    ],
    ends_at: hoursFromNow(18),
    winners_count: 10,
    allow_referrals: true,
    status: 'active',
    created_at: hoursAgo(48),
    participantsCount: 2150,
    totalTickets: 3820,
    userJoined: true,
    userTickets: 2,
    userReferrals: 1,
    winners: [],
  },
  {
    id: 'gw-airpods-max',
    creator_id: 'usr-blogger-103',
    creatorName: 'Sound Lab',
    creatorUsername: 'sound_lab_tg',
    title: 'Apple AirPods Max USB-C',
    description:
      'Обновлённые AirPods Max с портом USB-C и пространственным звуком. Участие занимает 15 секунд — просто подпишись на каналы-спонсоры.',
    image_url: '/prizes/airpods-max.svg',
    channels: [
      {
        id: 'ch-6',
        title: 'Sound Lab',
        username: 'sound_lab_tg',
        url: 'https://t.me/sound_lab_tg',
        subscribed: false,
      },
      {
        id: 'ch-7',
        title: 'Minimal Setup',
        username: 'minimal_setup',
        url: 'https://t.me/minimal_setup',
        subscribed: true,
      },
    ],
    ends_at: hoursFromNow(124),
    winners_count: 1,
    allow_referrals: false,
    status: 'active',
    created_at: hoursAgo(10),
    participantsCount: 519,
    totalTickets: 519,
    userJoined: false,
    userTickets: 0,
    userReferrals: 0,
    winners: [],
  },
  {
    id: 'gw-ps5-pro',
    creator_id: 'usr-current-001',
    creatorName: 'Алексей Волков',
    creatorUsername: 'alex_volkov',
    title: 'Sony PlayStation 5 Pro + 2 DualSense',
    description:
      'Итоги подведены! Победитель получил уведомление в боте, а хэш честного розыгрыша зафиксирован в протоколе.',
    image_url: '/prizes/ps5-pro.svg',
    channels: [
      {
        id: 'ch-8',
        title: 'Volkov Dev & Design',
        username: 'volkov_design',
        url: 'https://t.me/volkov_design',
        subscribed: true,
      },
    ],
    ends_at: hoursAgo(12),
    winners_count: 1,
    allow_referrals: true,
    status: 'ended',
    created_at: hoursAgo(160),
    participantsCount: 1940,
    totalTickets: 2985,
    userJoined: true,
    userTickets: 1,
    userReferrals: 0,
    drawHash: '8f3c91a4d7e02b61a9e4107b5d2c84ef',
    winners: [
      {
        userId: 'usr-pool-4',
        firstName: 'Марина Соколова',
        username: 'marina_sok',
        tickets: 4,
        pickedAt: hoursAgo(12),
      },
    ],
  },
  {
    id: 'gw-dyson-airwrap',
    creator_id: 'usr-blogger-104',
    creatorName: 'Beauty Radar',
    creatorUsername: 'beauty_radar',
    title: 'Dyson Airwrap Complete Long',
    description:
      'Весенний розыгрыш стайлера Dyson. Итоги уже опубликованы, поздравляем победителя!',
    image_url: '/prizes/dyson-airwrap.svg',
    channels: [
      {
        id: 'ch-9',
        title: 'Beauty Radar',
        username: 'beauty_radar',
        url: 'https://t.me/beauty_radar',
        subscribed: true,
      },
    ],
    ends_at: hoursAgo(44),
    winners_count: 1,
    allow_referrals: true,
    status: 'ended',
    created_at: hoursAgo(200),
    participantsCount: 3110,
    totalTickets: 4820,
    userJoined: true,
    userTickets: 2,
    userReferrals: 1,
    drawHash: 'c421ab9078e5f13209a8e71f23b69c11',
    winners: [
      {
        userId: 'usr-current-001',
        firstName: 'Алексей Волков',
        username: 'alex_volkov',
        tickets: 2,
        pickedAt: hoursAgo(44),
      },
    ],
  },
];

interface PoolCandidate {
  userId: string;
  firstName: string;
  username: string;
  tickets: number;
}

const PARTICIPANT_POOL: PoolCandidate[] = [
  { userId: 'usr-pool-1', firstName: 'Дмитрий Орлов', username: 'd_orlov', tickets: 3 },
  { userId: 'usr-pool-2', firstName: 'Алина Кравцова', username: 'alina_kr', tickets: 5 },
  { userId: 'usr-pool-3', firstName: 'Игорь Смирнов', username: 'smirnov_dev', tickets: 2 },
  { userId: 'usr-pool-4', firstName: 'Марина Соколова', username: 'marina_sok', tickets: 4 },
  { userId: 'usr-pool-5', firstName: 'Никита Лебедев', username: 'n_lebedev', tickets: 1 },
  { userId: 'usr-pool-6', firstName: 'Екатерина Белова', username: 'kate_belova', tickets: 6 },
  { userId: 'usr-pool-7', firstName: 'Артём Морозов', username: 'artem_mrz', tickets: 2 },
  { userId: 'usr-pool-8', firstName: 'София Кузнецова', username: 'sofia_kuz', tickets: 3 },
];

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
  let value = 0;
  do {
    crypto.getRandomValues(arr);
    value = arr[0];
  } while (value >= limit);
  return value % maxExclusive;
}

export function generateFairDrawHash(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function pickFairWinners(
  count: number,
  excludeUserIds: string[] = []
): GiveawayWinner[] {
  const available = PARTICIPANT_POOL.filter(
    (c) => !excludeUserIds.includes(c.userId)
  );
  const pool = available.length > 0 ? [...available] : [...PARTICIPANT_POOL];
  const winners: GiveawayWinner[] = [];
  const targetCount = Math.min(Math.max(1, count), pool.length);

  for (let i = 0; i < targetCount; i++) {
    const totalWeight = pool.reduce((sum, item) => sum + item.tickets, 0);
    let roll = secureRandomInt(totalWeight);
    let chosenIndex = 0;

    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].tickets;
      if (roll < 0) {
        chosenIndex = j;
        break;
      }
    }

    const [picked] = pool.splice(chosenIndex, 1);
    winners.push({
      userId: picked.userId,
      firstName: picked.firstName,
      username: picked.username,
      tickets: picked.tickets,
      pickedAt: new Date().toISOString(),
    });
  }

  return winners;
}
