export interface HeistShopItem {
  id: string;
  currency: 'coins' | 'stars';
  title: string;
  subtitle: string;
  badge?: string;
  featured?: boolean;
  icon: string;
  priceCoins?: number;
  priceStars?: number;
  rewards: {
    energy?: number;
    gold?: number;
    crystals?: number;
    dust?: number;
    shards?: number;
    breakVault?: boolean;
  };
}

export const HEIST_SHOP_ITEMS: HeistShopItem[] = [
  {
    id: 'heist_energy_coins',
    currency: 'coins',
    title: 'Батарея ×25',
    subtitle: 'Мгновенно +25 энергии для спинов',
    icon: '/assets/neon/slot/sym_energy.png',
    priceCoins: 800,
    rewards: { energy: 25 },
  },
  {
    id: 'heist_dust_crystals',
    currency: 'coins',
    title: 'Синдикат-Кейс',
    subtitle: '+450 звёздной пыли и +12 чипов банды',
    badge: 'ХИТ',
    icon: '/assets/neon/slot/sym_dust.png',
    priceCoins: 1200,
    rewards: { dust: 450, shards: 12 },
  },
  {
    id: 'heist_energy_pack_s',
    currency: 'stars',
    title: 'Форсаж ×60',
    subtitle: '+60 энергии и +180 звёздной пыли',
    icon: '/assets/neon/slot/sym_energy.png',
    priceStars: 15,
    rewards: { energy: 60, dust: 180 },
  },
  {
    id: 'heist_vault_break',
    currency: 'stars',
    title: 'Разбить Копилку!',
    subtitle: 'Забери весь накопленный куш (мин. 2500🪙 / 350💎 / 350✨)',
    badge: '×4 ВЫГОДА',
    icon: '/assets/neon/slot/sym_safe.png',
    priceStars: 29,
    rewards: { breakVault: true },
  },
  {
    id: 'heist_starter_mega',
    currency: 'stars',
    title: 'Неоновый Куш',
    subtitle: '+150 ⚡ · +1 200 💎 · +800 ✨ · +5 000 🪙',
    badge: 'ТОП ВЫБОР',
    featured: true,
    icon: '/assets/neon/slot/sym_jackpot.png',
    priceStars: 49,
    rewards: { energy: 150, crystals: 1200, dust: 800, gold: 5000 },
  },
  {
    id: 'heist_vip_whale',
    currency: 'stars',
    title: 'Король Вегаса',
    subtitle: '+500 ⚡ · +4 500 💎 · +3 000 ✨ · +25 000 🪙',
    badge: 'VIP',
    icon: '/assets/neon/slot/sym_wheel.png',
    priceStars: 149,
    rewards: { energy: 500, crystals: 4500, dust: 3000, gold: 25000 },
  },
];

export function getHeistShopItemById(id: string): HeistShopItem | undefined {
  return HEIST_SHOP_ITEMS.find((item) => item.id === id);
}
