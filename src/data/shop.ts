export interface ShopItem {
  id: string;
  currency: 'coins' | 'stars';
  title: string;
  subtitle: string;
  priceCoins?: number;
  priceStars?: number;
  oldPriceLabel?: string;
  badge?: string;
  featured?: boolean;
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
    subtitle: 'Мгновенный заряд всех 5 сердец без ожидания',
    priceCoins: 280,
    icon: '/assets/ui/icon_heart.png',
    rewards: { refillLives: true },
  },
  {
    id: 'pack_hammer',
    currency: 'coins',
    title: 'Золотой Молоток ×2',
    subtitle: 'Ломает любой кристалл, лёд или ящик без хода',
    priceCoins: 260,
    icon: '/assets/ui/icon_hammer.png',
    rewards: { hammer: 2 },
  },
  {
    id: 'pack_glove',
    currency: 'coins',
    title: 'Перчатка Солы ×2',
    subtitle: 'Меняет две соседние фишки без траты хода',
    priceCoins: 260,
    icon: '/assets/ui/icon_glove.png',
    rewards: { glove: 2 },
  },
  {
    id: 'pack_shuffle',
    currency: 'coins',
    title: 'Звёздный Микс ×3',
    subtitle: 'Перемешивает поле, открывая супер-комбо',
    priceCoins: 200,
    icon: '/assets/ui/icon_shuffle.png',
    rewards: { shuffle: 3 },
  },
  {
    id: 'pack_mechanic',
    currency: 'coins',
    title: 'Набор Механика',
    subtitle: '+2 Молотка, +2 Перчатки и +2 Микса одним паком',
    priceCoins: 590,
    oldPriceLabel: '780',
    badge: '−25%',
    icon: '/assets/ui/shop_boosters_kit.png',
    rewards: { hammer: 2, glove: 2, shuffle: 2 },
  },
  {
    id: 'pack_boss_kit',
    currency: 'coins',
    title: 'Комплект Штурма',
    subtitle: '+4 Молотка, +3 Перчатки, +3 Микса и 5/5 жизней',
    priceCoins: 980,
    oldPriceLabel: '1 390',
    badge: 'ШТУРМ БОССА',
    featured: true,
    icon: '/assets/ui/shop_chest.png',
    rewards: { hammer: 4, glove: 3, shuffle: 3, refillLives: true },
  },

  // === TELEGRAM STARS ITEMS ===
  {
    id: 'stars_super_start',
    currency: 'stars',
    title: 'Стартовый Импульс',
    subtitle: 'Лучший старт: 600 монет, 5/5 жизней и по +2 бустера',
    priceStars: 19,
    oldPriceLabel: '49 ⭐',
    badge: 'ХИТ −60%',
    featured: true,
    icon: '/assets/ui/shop_boosters_kit.png',
    rewards: {
      coins: 600,
      refillLives: true,
      hammer: 2,
      glove: 2,
      shuffle: 2,
    },
  },
  {
    id: 'stars_starter',
    currency: 'stars',
    title: 'Набор Капитана',
    subtitle: '1 500 монет, +2★ энергии, 5/5 жизней и по +3 бустера',
    priceStars: 49,
    badge: 'Выгодно',
    icon: '/assets/ui/shop_coins_vault.png',
    rewards: {
      coins: 1500,
      stars: 2,
      refillLives: true,
      hammer: 3,
      glove: 3,
      shuffle: 3,
    },
  },
  {
    id: 'stars_boosters_pro',
    currency: 'stars',
    title: 'Арсенал Героя',
    subtitle: '1 200 монет и мощный запас: по +6 каждого бустера',
    priceStars: 79,
    badge: 'Против Босса',
    icon: '/assets/ui/icon_hammer.png',
    rewards: {
      coins: 1200,
      hammer: 6,
      glove: 6,
      shuffle: 6,
    },
  },
  {
    id: 'stars_chest',
    currency: 'stars',
    title: 'Звёздный Сундук',
    subtitle: '4 000 монет, +5★ энергии, 5/5 жизней и по +6 бустеров',
    priceStars: 119,
    badge: 'Популярно',
    icon: '/assets/ui/shop_chest.png',
    rewards: {
      coins: 4000,
      stars: 5,
      refillLives: true,
      hammer: 6,
      glove: 6,
      shuffle: 6,
    },
  },
  {
    id: 'stars_vip',
    currency: 'stars',
    title: 'Император STAR NEST',
    subtitle: '10 000 монет, +12★ энергии, 5/5 жизней и по +12 бустеров',
    priceStars: 249,
    badge: 'ЛЕГЕНДА VIP',
    icon: '/assets/ui/chest_open_gold.png',
    rewards: {
      coins: 10000,
      stars: 12,
      refillLives: true,
      hammer: 12,
      glove: 12,
      shuffle: 12,
    },
  },
];

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
