export interface ShopItem {
  id: string;
  currency: 'coins' | 'stars';
  title: string;
  subtitle: string;
  priceCoins?: number;
  priceStars?: number;
  badge?: string;
  icon: string;
  rewards: {
    coins?: number;
    stars?: number;
    refillLives?: boolean;
    hammer?: number;
    glove?: number;
    shuffle?: number;
  };
}

export const SHOP_ITEMS: ShopItem[] = [
  // === COINS ITEMS ===
  {
    id: 'refill_lives',
    currency: 'coins',
    title: 'Полные жизни (5/5)',
    subtitle: 'Восстанови все 5 сердец и играй без ожидания',
    priceCoins: 250,
    icon: '/assets/ui/icon_heart.png',
    rewards: { refillLives: true },
  },
  {
    id: 'pack_hammer',
    currency: 'coins',
    title: 'Молоток ×2',
    subtitle: 'Ломает любой кристалл, лёд или ящик без траты хода',
    priceCoins: 220,
    icon: '/assets/ui/icon_hammer.png',
    rewards: { hammer: 2 },
  },
  {
    id: 'pack_glove',
    currency: 'coins',
    title: 'Перчатка ×2',
    subtitle: 'Меняет две соседние фишки без расхода хода',
    priceCoins: 220,
    icon: '/assets/ui/icon_glove.png',
    rewards: { glove: 2 },
  },
  {
    id: 'pack_shuffle',
    currency: 'coins',
    title: 'Микс ×3',
    subtitle: 'Перемешивает поле, открывая новые супер-комбо',
    priceCoins: 180,
    icon: '/assets/ui/icon_shuffle.png',
    rewards: { shuffle: 3 },
  },
  {
    id: 'pack_mechanic',
    currency: 'coins',
    title: 'Набор Механика',
    subtitle: '+2 Молотка, +2 Перчатки и +2 Микса одним паком',
    priceCoins: 490,
    badge: 'Хит −25%',
    icon: '/assets/match3/star_booster_bomb.png',
    rewards: { hammer: 2, glove: 2, shuffle: 2 },
  },

  // === TELEGRAM STARS ITEMS ===
  {
    id: 'stars_starter',
    currency: 'stars',
    title: 'Набор Капитана',
    subtitle: '1 000 монет, +2★ ремонта, по +3 бустера и 5/5 жизней',
    priceStars: 49,
    badge: 'Выгодно',
    icon: '/assets/ui/icon_star.png',
    rewards: {
      coins: 1000,
      stars: 2,
      refillLives: true,
      hammer: 3,
      glove: 3,
      shuffle: 3,
    },
  },
  {
    id: 'stars_chest',
    currency: 'stars',
    title: 'Звёздный Сундук',
    subtitle: '3 000 монет, +5★ ремонта и по +5 бустеров каждого вида',
    priceStars: 99,
    badge: 'Популярно',
    icon: '/assets/match3/star_booster_rainbow.png',
    rewards: {
      coins: 3000,
      stars: 5,
      hammer: 5,
      glove: 5,
      shuffle: 5,
    },
  },
  {
    id: 'stars_vip',
    currency: 'stars',
    title: 'Мега-Пак STAR NEST',
    subtitle: '6 500 монет, +10★ ремонта, по +8 бустеров и 5/5 жизней',
    priceStars: 199,
    badge: 'VIP',
    icon: '/assets/ui/icon_rooms.png',
    rewards: {
      coins: 6500,
      stars: 10,
      refillLives: true,
      hammer: 8,
      glove: 8,
      shuffle: 8,
    },
  },
];

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
