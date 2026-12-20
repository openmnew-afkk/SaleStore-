import type {
  EquipSlot,
  GachaDropResult,
  HeroId,
  ItemRarity,
  RpgDailyReward,
  RpgEquipmentDef,
  SkinId,
} from '../types/rpg';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Оружие',
  armor: 'Одежда',
  hat: 'Шлем / Шляпа',
  artifact: 'Артефакт',
};

export const SLOT_ORDER: EquipSlot[] = ['weapon', 'armor', 'hat', 'artifact'];

export const RARITY_META: Record<
  ItemRarity,
  { label: string; color: string; border: string; bg: string; glow: string; rank: number }
> = {
  common: {
    label: 'Обычный',
    color: '#CBD5E1',
    border: '#64748B',
    bg: 'from-slate-700/80 to-slate-900/90',
    glow: 'rgba(148,163,184,0.28)',
    rank: 1,
  },
  rare: {
    label: 'Редкий',
    color: '#5CE7FF',
    border: '#38BDF8',
    bg: 'from-sky-900/85 to-slate-900/95',
    glow: 'rgba(92,231,255,0.42)',
    rank: 2,
  },
  epic: {
    label: 'Эпик',
    color: '#D8B4FE',
    border: '#A855F7',
    bg: 'from-purple-900/85 to-indigo-950/95',
    glow: 'rgba(168,85,247,0.52)',
    rank: 3,
  },
  legendary: {
    label: 'Легендарный',
    color: '#FDE68A',
    border: '#E5B95C',
    bg: 'from-amber-800/85 to-stone-950/95',
    glow: 'rgba(229,185,92,0.62)',
    rank: 4,
  },
  mythic: {
    label: 'Мифический',
    color: '#FDA4AF',
    border: '#F43F5E',
    bg: 'from-rose-900/90 via-purple-900/90 to-indigo-950/95',
    glow: 'rgba(244,63,94,0.68)',
    rank: 5,
  },
};

export const RPG_EQUIPMENT_CATALOG: RpgEquipmentDef[] = [
  // === WEAPONS (6) ===
  {
    id: 'wpn_blaster',
    name: 'Плазма-бластер',
    slot: 'weapon',
    rarity: 'common',
    icon: '/assets/match3/star_booster_rocket.png',
    atk: 26,
    hp: 40,
    def: 0,
    critPct: 3,
    description: 'Надёжный пистолет исследователей космоса.',
  },
  {
    id: 'wpn_wrench',
    name: 'Молот Брона',
    slot: 'weapon',
    rarity: 'rare',
    icon: '/assets/ui/icon_hammer.png',
    atk: 46,
    hp: 110,
    def: 6,
    critPct: 5,
    description: 'Пробивает кристаллы и вражеские щиты.',
  },
  {
    id: 'wpn_corsair',
    name: 'Пиратский Пульсар',
    slot: 'weapon',
    rarity: 'epic',
    icon: '/assets/match3/star_booster_rocket.png',
    atk: 82,
    hp: 120,
    def: 4,
    critPct: 10,
    description: 'Стреляет двойным зарядом астероидной плазмы.',
  },
  {
    id: 'wpn_staff',
    name: 'Посох Авроры',
    slot: 'weapon',
    rarity: 'epic',
    icon: '/assets/match3/star_booster_rainbow.png',
    atk: 76,
    hp: 180,
    def: 8,
    critPct: 7,
    description: 'Усиливает магию света и лечение Солы.',
  },
  {
    id: 'wpn_nova_hammer',
    name: 'Титан-Кувалда',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '/assets/ui/icon_hammer.png',
    atk: 138,
    hp: 260,
    def: 16,
    critPct: 12,
    description: 'Выкована в сердце погибшей звезды.',
  },
  {
    id: 'wpn_mythic_blade',
    name: 'Клинок Пустоты',
    slot: 'weapon',
    rarity: 'mythic',
    icon: '/assets/match3/star_booster_rainbow.png',
    atk: 215,
    hp: 360,
    def: 20,
    critPct: 18,
    description: 'Абсолютное оружие для победы над Кракеном.',
  },

  // === ARMOR / OUTFITS (6) ===
  {
    id: 'armor_leather',
    name: 'Куртка Пилота',
    slot: 'armor',
    rarity: 'common',
    icon: '/assets/ui/nav_clans.png',
    atk: 4,
    hp: 145,
    def: 10,
    critPct: 0,
    description: 'Лёгкая защита для первых вылазок.',
  },
  {
    id: 'armor_sapphire',
    name: 'Кираса Сапфира',
    slot: 'armor',
    rarity: 'rare',
    icon: '/assets/ui/nav_clans.png',
    atk: 10,
    hp: 280,
    def: 18,
    critPct: 2,
    description: 'Пластины из очищенного звёздного кварца.',
  },
  {
    id: 'armor_noir',
    name: 'Смокинг Нуар',
    slot: 'armor',
    rarity: 'epic',
    icon: '/assets/ui/icon_clans.png',
    atk: 24,
    hp: 460,
    def: 28,
    critPct: 7,
    description: 'Стильный костюм космо-мафии с кевларовой подкладкой.',
  },
  {
    id: 'armor_winter',
    name: 'Плащ Бурана',
    slot: 'armor',
    rarity: 'epic',
    icon: '/assets/match3/star_gem_blue.png',
    atk: 18,
    hp: 520,
    def: 34,
    critPct: 3,
    description: 'Выдерживает удары Ледяного Титана.',
  },
  {
    id: 'armor_gold_paladin',
    name: 'Доспех Архитектора',
    slot: 'armor',
    rarity: 'legendary',
    icon: '/assets/ui/nav_clans.png',
    atk: 42,
    hp: 860,
    def: 52,
    critPct: 6,
    description: 'Золотая броня с силовым куполом авроры.',
  },
  {
    id: 'armor_mythic_aegis',
    name: 'Эгида Туманности',
    slot: 'armor',
    rarity: 'mythic',
    icon: '/assets/ui/icon_clans.png',
    atk: 64,
    hp: 1320,
    def: 82,
    critPct: 9,
    description: 'Непробиваемый покров из энергии галактики.',
  },

  // === HATS / HELMETS (6) ===
  {
    id: 'hat_beret',
    name: 'Берет Капитана',
    slot: 'hat',
    rarity: 'common',
    icon: '/assets/ui/nav_pass.png',
    atk: 6,
    hp: 95,
    def: 6,
    critPct: 2,
    description: 'Символ экипажа STAR NEST.',
  },
  {
    id: 'hat_bandana',
    name: 'Бандана Авроры',
    slot: 'hat',
    rarity: 'rare',
    icon: '/assets/match3/star_gem_pink.png',
    atk: 14,
    hp: 190,
    def: 11,
    critPct: 4,
    description: 'Улучшает реакцию и точность прицела.',
  },
  {
    id: 'hat_fedora',
    name: 'Федора Синдиката',
    slot: 'hat',
    rarity: 'epic',
    icon: '/assets/ui/nav_pass.png',
    atk: 28,
    hp: 290,
    def: 18,
    critPct: 9,
    description: 'Шляпа детектива из квартала «Нуар».',
  },
  {
    id: 'hat_tricorne',
    name: 'Треуголка Корсара',
    slot: 'hat',
    rarity: 'epic',
    icon: '/assets/ui/nav_pass.png',
    atk: 32,
    hp: 270,
    def: 16,
    critPct: 11,
    description: 'Освящена ветрами космического океана.',
  },
  {
    id: 'hat_crown',
    name: 'Корона Созвездий',
    slot: 'hat',
    rarity: 'legendary',
    icon: '/assets/ui/nav_pass.png',
    atk: 54,
    hp: 510,
    def: 30,
    critPct: 12,
    description: 'Наделяет владельца мощью древней династии.',
  },
  {
    id: 'hat_mythic_helm',
    name: 'Визор Вечности',
    slot: 'hat',
    rarity: 'mythic',
    icon: '/assets/ui/icon_star.png',
    atk: 88,
    hp: 760,
    def: 46,
    critPct: 16,
    description: 'Предугадывает движения любого босса.',
  },

  // === ARTIFACTS (6) ===
  {
    id: 'art_amulet',
    name: 'Амулет Искры',
    slot: 'artifact',
    rarity: 'common',
    icon: '/assets/ui/icon_gem.png',
    atk: 8,
    hp: 80,
    def: 4,
    critPct: 3,
    description: 'Тёплый осколок путеводного кристалла.',
  },
  {
    id: 'art_emerald',
    name: 'Био-Талисман',
    slot: 'artifact',
    rarity: 'rare',
    icon: '/assets/match3/star_gem_green.png',
    atk: 16,
    hp: 195,
    def: 10,
    critPct: 5,
    description: 'Мягко подпитывает жизненные силы героя.',
  },
  {
    id: 'art_watch',
    name: 'Часы Хроноса',
    slot: 'artifact',
    rarity: 'epic',
    icon: '/assets/match3/star_booster_bomb.png',
    atk: 34,
    hp: 295,
    def: 16,
    critPct: 9,
    description: 'Синхронизирует удары отряда в нужный миг.',
  },
  {
    id: 'art_ring',
    name: 'Перстень Небулы',
    slot: 'artifact',
    rarity: 'epic',
    icon: '/assets/match3/star_gem_purple.png',
    atk: 42,
    hp: 250,
    def: 12,
    critPct: 12,
    description: 'Дар таинственной Леди Нимбы.',
  },
  {
    id: 'art_solar',
    name: 'Ядро Солнца',
    slot: 'artifact',
    rarity: 'legendary',
    icon: '/assets/match3/star_gem_gold.png',
    atk: 68,
    hp: 520,
    def: 26,
    critPct: 14,
    description: 'Пылающий артефакт с огромным зарядом.',
  },
  {
    id: 'art_mythic_orb',
    name: 'Сфера Галактики',
    slot: 'artifact',
    rarity: 'mythic',
    icon: '/assets/match3/star_booster_rainbow.png',
    atk: 112,
    hp: 780,
    def: 42,
    critPct: 20,
    description: 'Содержит энергию целой звёздной системы.',
  },
];

export function getEquipmentById(id: string): RpgEquipmentDef | undefined {
  return RPG_EQUIPMENT_CATALOG.find((item) => item.id === id);
}

export function getUpgradeCost(rarity: ItemRarity, currentUpgradeLevel: number): number {
  const base =
    rarity === 'mythic'
      ? 260
      : rarity === 'legendary'
      ? 180
      : rarity === 'epic'
      ? 125
      : rarity === 'rare'
      ? 85
      : 55;
  return Math.round(base * Math.pow(1.42, currentUpgradeLevel));
}

export const GACHA_SKIN_POOL: Array<{
  heroId: HeroId;
  skinId: SkinId;
  rarity: ItemRarity;
  title: string;
  icon: string;
}> = [
  { heroId: 'kvint', skinId: 'pirate', rarity: 'epic', title: 'Квинт · Космо-Пират', icon: '/assets/characters/medallion_kvint.png' },
  { heroId: 'bron', skinId: 'noir', rarity: 'epic', title: 'Брон · Нуар-Мафия', icon: '/assets/characters/medallion_bron.png' },
  { heroId: 'sola', skinId: 'winter', rarity: 'legendary', title: 'Сола · Зимний Страж', icon: '/assets/characters/medallion_sola.png' },
  { heroId: 'keks', skinId: 'pirate', rarity: 'epic', title: 'Кекс · Космо-Пират', icon: '/assets/characters/medallion_keks.png' },
  { heroId: 'kvint', skinId: 'noir', rarity: 'legendary', title: 'Квинт · Нуар-Мафия', icon: '/assets/characters/medallion_kvint.png' },
  { heroId: 'sola', skinId: 'cosmic', rarity: 'mythic', title: 'Сола · Звёздная Легенда', icon: '/assets/characters/medallion_sola.png' },
  { heroId: 'bron', skinId: 'cosmic', rarity: 'mythic', title: 'Брон · Звёздная Легенда', icon: '/assets/characters/medallion_bron.png' },
  { heroId: 'keks', skinId: 'cosmic', rarity: 'mythic', title: 'Кекс · Звёздная Легенда', icon: '/assets/characters/medallion_keks.png' },
];

export const DAILY_LOGIN_REWARDS: RpgDailyReward[] = [
  { day: 1, title: '400 золота', icon: '/assets/ui/icon_coin.png', gold: 400 },
  { day: 2, title: '150 кристаллов', icon: '/assets/ui/icon_gem.png', crystals: 150 },
  { day: 3, title: '2 билета рулетки', icon: '/assets/ui/icon_calendar.png', tickets: 2 },
  { day: 4, title: '800 золота', icon: '/assets/ui/icon_coin.png', gold: 800 },
  { day: 5, title: '250 кристаллов', icon: '/assets/ui/icon_gem.png', crystals: 250 },
  { day: 6, title: '3 билета рулетки', icon: '/assets/ui/icon_star.png', tickets: 3 },
  {
    day: 7,
    title: 'Эпик «Смокинг Нуар» + 300 💎',
    icon: '/assets/ui/shop_chest.png',
    crystals: 300,
    gold: 1000,
    itemId: 'armor_noir',
    isGrand: true,
  },
];

export function rollSingleGachaDrop(opts: {
  pityEpic: number;
  pityLegendary: number;
  unlockedSkins: Record<HeroId, SkinId[]>;
  uidPrefix?: string;
}): {
  drop: GachaDropResult;
  nextPityEpic: number;
  nextPityLegendary: number;
} {
  const { pityEpic, pityLegendary, unlockedSkins } = opts;
  const roll = Math.random() * 100;
  let rarity: ItemRarity = 'common';

  if (pityLegendary >= 39 || roll < 2.2) {
    rarity = roll < 0.55 ? 'mythic' : 'legendary';
  } else if (pityEpic >= 9 || roll < 18) {
    rarity = 'epic';
  } else if (roll < 52) {
    rarity = 'rare';
  } else {
    rarity = 'common';
  }

  const nextPityEpic =
    rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
      ? 0
      : pityEpic + 1;
  const nextPityLegendary =
    rarity === 'legendary' || rarity === 'mythic' ? 0 : pityLegendary + 1;

  // Chance to drop a Hero Skin when Epic+ hits
  if (
    (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') &&
    Math.random() < (rarity === 'mythic' ? 0.55 : rarity === 'legendary' ? 0.42 : 0.25)
  ) {
    const skinCandidates = GACHA_SKIN_POOL.filter((s) => s.rarity === rarity);
    if (skinCandidates.length > 0) {
      const picked = skinCandidates[Math.floor(Math.random() * skinCandidates.length)];
      const alreadyOwned = (unlockedSkins[picked.heroId] || []).includes(picked.skinId);
      if (!alreadyOwned) {
        return {
          drop: {
            kind: 'skin',
            rarity,
            title: picked.title,
            subtitle: 'Новый костюм героя!',
            icon: picked.icon,
            heroId: picked.heroId,
            skinId: picked.skinId,
            isDuplicateSkin: false,
          },
          nextPityEpic,
          nextPityLegendary,
        };
      }
      const compensation = rarity === 'mythic' ? 350 : rarity === 'legendary' ? 220 : 120;
      return {
        drop: {
          kind: 'crystals',
          rarity,
          title: `+${compensation} кристаллов`,
          subtitle: 'Повтор костюма → возврат 💎',
          icon: '/assets/ui/icon_gem.png',
          amount: compensation,
          isDuplicateSkin: true,
        },
        nextPityEpic,
        nextPityLegendary,
      };
    }
  }

  // Equipment drop matching rarity
  let pool = RPG_EQUIPMENT_CATALOG.filter((i) => i.rarity === rarity);
  if (pool.length === 0) {
    pool = RPG_EQUIPMENT_CATALOG.filter((i) => i.rarity === 'rare');
  }
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const uid = `${opts.uidPrefix || 'gacha'}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  return {
    drop: {
      kind: 'item',
      rarity: picked.rarity,
      title: picked.name,
      subtitle: SLOT_LABELS[picked.slot],
      icon: picked.icon,
      item: { uid, itemId: picked.id, upgradeLevel: 0 },
    },
    nextPityEpic,
    nextPityLegendary,
  };
}
