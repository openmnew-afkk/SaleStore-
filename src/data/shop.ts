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
  // === GOLD COINS ITEMS ===
  {
    id: 'rpg_energy_refill',
    currency: 'coins',
    title: 'Полная энергия (5/5)',
    subtitle: 'Мгновенный заряд всех 5 молний для боёв',
    priceCoins: 300,
    icon: '/assets/ui/icon_heart.png',
    rewards: { refillLives: true },
  },
  {
    id: 'rpg_ticket_1',
    currency: 'coins',
    title: 'Кристаллы Гачи ×150',
    subtitle: 'Хватает на 1 крутку Звёздной Рулетки',
    priceCoins: 450,
    icon: '/assets/ui/icon_gem.png',
    rewards: { stars: 150 },
  },
  {
    id: 'rpg_ticket_5',
    currency: 'coins',
    title: 'Набор 750 Кристаллов',
    subtitle: 'Сразу 5 круток Звёздной Рулетки со скидкой',
    priceCoins: 1990,
    oldPriceLabel: '2 250',
    badge: '−12%',
    featured: true,
    icon: '/assets/ui/shop_boosters_kit.png',
    rewards: { stars: 750 },
  },

  // === TELEGRAM STARS ITEMS ===
  {
    id: 'rpg_starter_pack',
    currency: 'stars',
    title: 'Стартовый Пак Героя',
    subtitle: '1 500 золота, 600 💎 кристаллов и 5/5 энергии',
    priceStars: 19,
    oldPriceLabel: '49 ⭐',
    badge: 'ХИТ −60%',
    featured: true,
    icon: '/assets/ui/shop_boosters_kit.png',
    rewards: {
      coins: 1500,
      stars: 600,
      refillLives: true,
    },
  },
  {
    id: 'rpg_crystals_s',
    currency: 'stars',
    title: 'Мешок Кристаллов',
    subtitle: '1 500 💎 кристаллов (10+ круток!) и 2 000 золота',
    priceStars: 49,
    badge: 'Выгодно',
    icon: '/assets/ui/shop_coins_vault.png',
    rewards: {
      coins: 2000,
      stars: 1500,
    },
  },
  {
    id: 'rpg_crystals_m',
    currency: 'stars',
    title: 'Сундук Гачи',
    subtitle: '3 500 💎 кристаллов, 5 000 золота и 5/5 энергии',
    priceStars: 99,
    badge: 'Популярно',
    icon: '/assets/ui/shop_chest.png',
    rewards: {
      coins: 5000,
      stars: 3500,
      refillLives: true,
    },
  },
  {
    id: 'rpg_vip_legend',
    currency: 'stars',
    title: 'Император STAR NEST',
    subtitle: '8 500 💎 кристаллов, 15 000 золота и 5/5 энергии',
    priceStars: 199,
    badge: 'ЛЕГЕНДА VIP',
    icon: '/assets/ui/chest_open_gold.png',
    rewards: {
      coins: 15000,
      stars: 8500,
      refillLives: true,
    },
  },
];

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
