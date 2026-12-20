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
  armor: 'Броня',
  hat: 'Голова',
  artifact: 'Артефакт',
};

export const SLOT_ORDER: EquipSlot[] = ['weapon', 'armor', 'hat', 'artifact'];

export const RARITY_META: Record<
  ItemRarity,
  { label: string; color: string; border: string; bg: string; glow: string; rank: number }
> = {
  common: {
    label: 'Обычный',
    color: '#94A3B8',
    border: '#94A3B8',
    bg: 'from-slate-700/80 to-slate-900/90',
    glow: 'rgba(148,163,184,0.28)',
    rank: 1,
  },
  rare: {
    label: 'Редкий',
    color: '#5CE7FF',
    border: '#5CE7FF',
    bg: 'from-sky-900/85 to-slate-900/95',
    glow: 'rgba(92,231,255,0.42)',
    rank: 2,
  },
  epic: {
    label: 'Эпический',
    color: '#B06EFF',
    border: '#B06EFF',
    bg: 'from-purple-900/85 to-indigo-950/95',
    glow: 'rgba(176,110,255,0.52)',
    rank: 3,
  },
  legendary: {
    label: 'Легендарный',
    color: '#E5B95C',
    border: '#E5B95C',
    bg: 'from-amber-800/85 to-stone-950/95',
    glow: 'rgba(229,185,92,0.62)',
    rank: 4,
  },
  mythic: {
    label: 'Мифический',
    color: '#FF6EC7',
    border: '#FF6EC7',
    bg: 'from-rose-900/90 via-purple-900/90 to-indigo-950/95',
    glow: 'rgba(255,110,199,0.68)',
    rank: 5,
  },
};

export const RPG_EQUIPMENT_CATALOG: RpgEquipmentDef[] = [
  // === WEAPONS ===
  {
    id: 'wpn_blaster',
    name: 'Пиратский плазменный бластер',
    slot: 'weapon',
    rarity: 'common',
    icon: '/assets/rpg/equipment/weapons/pirate_plasma_blaster.png',
    atk: 26,
    hp: 40,
    def: 0,
    critPct: 3,
    description: 'Надёжный бластер космических корсаров.',
  },
  {
    id: 'wpn_wrench',
    name: 'Золотой кристальный молот',
    slot: 'weapon',
    rarity: 'rare',
    icon: '/assets/rpg/equipment/weapons/golden_crystal_hammer.png',
    atk: 46,
    hp: 110,
    def: 6,
    critPct: 5,
    description: 'Пробивает кристаллы и вражеские щиты.',
  },
  {
    id: 'wpn_corsair',
    name: 'Пиратский плазменный бластер II',
    slot: 'weapon',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/weapons/pirate_plasma_blaster.png',
    atk: 82,
    hp: 120,
    def: 4,
    critPct: 10,
    description: 'Усиленная модель с двойным зарядом плазмы.',
  },
  {
    id: 'wpn_staff',
    name: 'Сапфировый посох мага',
    slot: 'weapon',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/weapons/sapphire_mage_staff.png',
    atk: 76,
    hp: 180,
    def: 8,
    critPct: 7,
    description: 'Усиливает магию света и лечение Солы.',
  },
  {
    id: 'wpn_nova_hammer',
    name: 'Золотой кристальный молот II',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '/assets/rpg/equipment/weapons/golden_crystal_hammer.png',
    atk: 138,
    hp: 260,
    def: 16,
    critPct: 12,
    description: 'Выкован в сердце погибшей звезды.',
  },
  {
    id: 'wpn_mythic_blade',
    name: 'Плазменный меч северного сияния',
    slot: 'weapon',
    rarity: 'mythic',
    icon: '/assets/rpg/equipment/weapons/aurora_plasma_sword.png',
    atk: 215,
    hp: 360,
    def: 20,
    critPct: 18,
    description: 'Абсолютный клинок для победы над Капитаном Пустоты.',
  },

  // === ARMOR / OUTFITS ===
  {
    id: 'armor_leather',
    name: 'Куртка космического искателя',
    slot: 'armor',
    rarity: 'common',
    icon: '/assets/rpg/equipment/outfits/adventurer_leather_jacket.png',
    atk: 4,
    hp: 145,
    def: 10,
    critPct: 0,
    description: 'Лёгкая неоновая защита для первых вылазок.',
  },
  {
    id: 'armor_sapphire',
    name: 'Куртка космического искателя II',
    slot: 'armor',
    rarity: 'rare',
    icon: '/assets/rpg/equipment/outfits/adventurer_leather_jacket.png',
    atk: 10,
    hp: 280,
    def: 18,
    critPct: 2,
    description: 'Укреплена пластинами очищенного кварца.',
  },
  {
    id: 'armor_noir',
    name: 'Смокинг мафии с золотым лацканом',
    slot: 'armor',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/outfits/mafia_pinstripe_tuxedo.png',
    atk: 24,
    hp: 460,
    def: 28,
    critPct: 7,
    description: 'Стильный костюм космо-мафии с защитной подкладкой.',
  },
  {
    id: 'armor_winter',
    name: 'Морозный меховой плащ',
    slot: 'armor',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/outfits/frost_fur_cloak.png',
    atk: 18,
    hp: 520,
    def: 34,
    critPct: 3,
    description: 'Выдерживает ледяные удары Титана.',
  },
  {
    id: 'armor_gold_paladin',
    name: 'Броня космического паладина',
    slot: 'armor',
    rarity: 'legendary',
    icon: '/assets/rpg/equipment/outfits/cosmic_paladin_armor.png',
    atk: 42,
    hp: 860,
    def: 52,
    critPct: 6,
    description: 'Золотой доспех с силовым щитом авроры.',
  },
  {
    id: 'armor_mythic_aegis',
    name: 'Броня космического паладина EX',
    slot: 'armor',
    rarity: 'mythic',
    icon: '/assets/rpg/equipment/outfits/cosmic_paladin_armor.png',
    atk: 64,
    hp: 1320,
    def: 82,
    critPct: 9,
    description: 'Непробиваемый покров из энергии галактики.',
  },

  // === HELMETS / HATS ===
  {
    id: 'hat_beret',
    name: 'Пиратская треуголка с кристаллом',
    slot: 'hat',
    rarity: 'common',
    icon: '/assets/rpg/equipment/helmets/pirate_tricorne_hat.png',
    atk: 6,
    hp: 95,
    def: 6,
    critPct: 2,
    description: 'Символ экипажа космических пиратов STAR NEST.',
  },
  {
    id: 'hat_bandana',
    name: 'Пиратская треуголка капитана',
    slot: 'hat',
    rarity: 'rare',
    icon: '/assets/rpg/equipment/helmets/pirate_tricorne_hat.png',
    atk: 14,
    hp: 190,
    def: 11,
    critPct: 4,
    description: 'Улучшает реакцию и точность прицела.',
  },
  {
    id: 'hat_fedora',
    name: 'Нуар-федора со светящейся лентой',
    slot: 'hat',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/helmets/noir_detective_fedora.png',
    atk: 28,
    hp: 290,
    def: 18,
    critPct: 9,
    description: 'Шляпа детектива из квартала космо-мафии.',
  },
  {
    id: 'hat_tricorne',
    name: 'Королевская корона мага',
    slot: 'hat',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/helmets/royal_mage_crown.png',
    atk: 32,
    hp: 270,
    def: 16,
    critPct: 11,
    description: 'Пробуждает скрытую мощь звёздных кристаллов.',
  },
  {
    id: 'hat_crown',
    name: 'Королевская корона мага II',
    slot: 'hat',
    rarity: 'legendary',
    icon: '/assets/rpg/equipment/helmets/royal_mage_crown.png',
    atk: 54,
    hp: 510,
    def: 30,
    critPct: 12,
    description: 'Наделяет владельца властью древней династии.',
  },
  {
    id: 'hat_mythic_helm',
    name: 'Шлем со звёздным визором',
    slot: 'hat',
    rarity: 'mythic',
    icon: '/assets/rpg/equipment/helmets/starlight_visor_helmet.png',
    atk: 88,
    hp: 760,
    def: 46,
    critPct: 16,
    description: 'Предугадывает атаки любого босса.',
  },

  // === ARTIFACTS ===
  {
    id: 'art_amulet',
    name: 'Сапфировый звёздный амулет',
    slot: 'artifact',
    rarity: 'common',
    icon: '/assets/rpg/equipment/artifacts/sapphire_star_amulet.png',
    atk: 8,
    hp: 80,
    def: 4,
    critPct: 3,
    description: 'Тёплый осколок путеводного кристалла.',
  },
  {
    id: 'art_emerald',
    name: 'Сапфировый звёздный амулет II',
    slot: 'artifact',
    rarity: 'rare',
    icon: '/assets/rpg/equipment/artifacts/sapphire_star_amulet.png',
    atk: 16,
    hp: 195,
    def: 10,
    critPct: 5,
    description: 'Мягко подпитывает жизненные силы героя.',
  },
  {
    id: 'art_watch',
    name: 'Космические карманные часы',
    slot: 'artifact',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/artifacts/cosmic_pocket_watch.png',
    atk: 34,
    hp: 295,
    def: 16,
    critPct: 9,
    description: 'Синхронизирует удары отряда в нужный миг.',
  },
  {
    id: 'art_ring',
    name: 'Кольцо с фиолетовой туманностью',
    slot: 'artifact',
    rarity: 'epic',
    icon: '/assets/rpg/equipment/artifacts/purple_nebula_ring.png',
    atk: 42,
    hp: 250,
    def: 12,
    critPct: 12,
    description: 'Редкий дар из недр звёздного архипелага.',
  },
  {
    id: 'art_solar',
    name: 'Кольцо с фиолетовой туманностью II',
    slot: 'artifact',
    rarity: 'legendary',
    icon: '/assets/rpg/equipment/artifacts/purple_nebula_ring.png',
    atk: 68,
    hp: 520,
    def: 26,
    critPct: 14,
    description: 'Концентрирует мощь целой туманности.',
  },
  {
    id: 'art_mythic_orb',
    name: 'Мифическая сфера галактики',
    slot: 'artifact',
    rarity: 'mythic',
    icon: '/assets/rpg/equipment/artifacts/rainbow_galaxy_orb.png',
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
  { heroId: 'kvint', skinId: 'pirate', rarity: 'epic', title: 'Квинт · Космо-Пират', icon: '/assets/rpg/heroes_pirates/kvint_pirate_captain.png' },
  { heroId: 'bron', skinId: 'noir', rarity: 'epic', title: 'Брон · Нуар-Мафия', icon: '/assets/characters/medallion_bron.png' },
  { heroId: 'sola', skinId: 'winter', rarity: 'legendary', title: 'Сола · Зимний Страж', icon: '/assets/characters/medallion_sola.png' },
  { heroId: 'keks', skinId: 'pirate', rarity: 'epic', title: 'Кекс · Космо-Пират', icon: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png' },
  { heroId: 'kvint', skinId: 'noir', rarity: 'legendary', title: 'Квинт · Нуар-Мафия', icon: '/assets/characters/medallion_kvint.png' },
  { heroId: 'sola', skinId: 'cosmic', rarity: 'mythic', title: 'Сола · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/sola_corsair_admiral.png' },
  { heroId: 'bron', skinId: 'cosmic', rarity: 'mythic', title: 'Брон · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/bron_buccaneer_tank.png' },
  { heroId: 'keks', skinId: 'cosmic', rarity: 'mythic', title: 'Кекс · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png' },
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
    title: 'Смокинг мафии + 300 💎',
    icon: '/assets/rpg/equipment/outfits/mafia_pinstripe_tuxedo.png',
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
