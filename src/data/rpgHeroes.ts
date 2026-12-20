import { getEquipmentById } from './rpgItems';
import type { HeroId, OwnedEquipment, RpgHeroState, RpgSaveState, SkinId } from '../types/rpg';

export interface HeroSkinDef {
  id: SkinId;
  name: string;
  rarityLabel: string;
  bonusPct: number;
  auraColor: string;
  badgeBg: string;
  cssFilter: string;
  customSprite?: string;
}

export interface HeroBlueprint {
  id: HeroId;
  name: string;
  roleLabel: string;
  accentHex: string;
  portrait: string;
  fullBody: string;
  pirateFullBody: string;
  ultName: string;
  ultDesc: string;
  ultKind: 'shield_slam' | 'crit_barrage' | 'heal_nova' | 'energy_storm';
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseCritPct: number;
  atkSpeedMs: number;
  hpPerLevel: number;
  atkPerLevel: number;
  defPerLevel: number;
}

export const HERO_ORDER: HeroId[] = ['bron', 'kvint', 'sola', 'keks'];

export const RPG_SKINS: Record<SkinId, HeroSkinDef> = {
  base: {
    id: 'base',
    name: 'Базовый',
    rarityLabel: 'Старт',
    bonusPct: 0,
    auraColor: '#5CE7FF',
    badgeBg: 'from-slate-500 to-slate-700',
    cssFilter: 'none',
  },
  pirate: {
    id: 'pirate',
    name: 'Космо-Пират',
    rarityLabel: 'Эпик',
    bonusPct: 6,
    auraColor: '#F59E0B',
    badgeBg: 'from-amber-500 to-orange-700',
    cssFilter: 'saturate(1.18) contrast(1.06)',
  },
  noir: {
    id: 'noir',
    name: 'Нуар-Мафия',
    rarityLabel: 'Эпик',
    bonusPct: 8,
    auraColor: '#E5B95C',
    badgeBg: 'from-zinc-700 to-amber-800',
    cssFilter: 'contrast(1.16) sepia(0.22) brightness(0.96)',
  },
  winter: {
    id: 'winter',
    name: 'Зимний Страж',
    rarityLabel: 'Легендарный',
    bonusPct: 11,
    auraColor: '#7DD3FC',
    badgeBg: 'from-sky-400 to-indigo-700',
    cssFilter: 'hue-rotate(12deg) saturate(1.12) brightness(1.08)',
  },
  cosmic: {
    id: 'cosmic',
    name: 'Звёздная Легенда',
    rarityLabel: 'Мифический',
    bonusPct: 16,
    auraColor: '#C084FC',
    badgeBg: 'from-fuchsia-500 via-violet-600 to-cyan-500',
    cssFilter: 'saturate(1.28) brightness(1.1) drop-shadow(0 0 12px rgba(192,132,252,0.75))',
  },
};

export const SKIN_ORDER: SkinId[] = ['base', 'pirate', 'noir', 'winter', 'cosmic'];

export const HERO_BLUEPRINTS: Record<HeroId, HeroBlueprint> = {
  bron: {
    id: 'bron',
    name: 'Брон',
    roleLabel: 'Танк / Буканьер',
    accentHex: '#B06EFF',
    portrait: '/assets/characters/medallion_bron.png',
    fullBody: '/assets/rpg/heroes_pirates/bron_buccaneer_tank.png',
    pirateFullBody: '/assets/rpg/heroes_pirates/bron_buccaneer_tank.png',
    ultName: 'Аметистовый Бастион',
    ultDesc: 'Щит всему отряду (32% ХП) и мощный удар по всем врагам',
    ultKind: 'shield_slam',
    baseHp: 980,
    baseAtk: 74,
    baseDef: 36,
    baseCritPct: 10,
    atkSpeedMs: 1450,
    hpPerLevel: 120,
    atkPerLevel: 9,
    defPerLevel: 5,
  },
  kvint: {
    id: 'kvint',
    name: 'Квинт',
    roleLabel: 'Стрелок / Капитан',
    accentHex: '#FF7A59',
    portrait: '/assets/characters/medallion_kvint.png',
    fullBody: '/assets/rpg/heroes_pirates/kvint_pirate_captain.png',
    pirateFullBody: '/assets/rpg/heroes_pirates/kvint_pirate_captain.png',
    ultName: 'Шквал Бластеров',
    ultDesc: '3 быстрых выстрела с двойным крит-уроном по врагу',
    ultKind: 'crit_barrage',
    baseHp: 640,
    baseAtk: 118,
    baseDef: 18,
    baseCritPct: 24,
    atkSpeedMs: 1050,
    hpPerLevel: 76,
    atkPerLevel: 16,
    defPerLevel: 3,
  },
  sola: {
    id: 'sola',
    name: 'Сола',
    roleLabel: 'Дуэлянт / Адмирал',
    accentHex: '#E5B95C',
    portrait: '/assets/characters/medallion_sola.png',
    fullBody: '/assets/rpg/heroes_pirates/sola_corsair_admiral.png',
    pirateFullBody: '/assets/rpg/heroes_pirates/sola_corsair_admiral.png',
    ultName: 'Сияние Авроры',
    ultDesc: 'Лечит весь отряд на 36% ХП и бьёт врагов лучом света',
    ultKind: 'heal_nova',
    baseHp: 710,
    baseAtk: 96,
    baseDef: 22,
    baseCritPct: 15,
    atkSpeedMs: 1280,
    hpPerLevel: 85,
    atkPerLevel: 12,
    defPerLevel: 4,
  },
  keks: {
    id: 'keks',
    name: 'Кекс',
    roleLabel: 'Талисман / Баффер',
    accentHex: '#5CE7FF',
    portrait: '/assets/characters/medallion_keks.png',
    fullBody: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png',
    pirateFullBody: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png',
    ultName: 'Звёздный Вихрь',
    ultDesc: 'Заливает +35% энергии союзникам и обрушивает волну на врагов',
    ultKind: 'energy_storm',
    baseHp: 680,
    baseAtk: 88,
    baseDef: 20,
    baseCritPct: 18,
    atkSpeedMs: 1180,
    hpPerLevel: 80,
    atkPerLevel: 11,
    defPerLevel: 3,
  },
};

export function getHeroFullBodySprite(heroId: HeroId, _activeSkin: SkinId): string {
  return HERO_BLUEPRINTS[heroId].pirateFullBody;
}

export interface ComputedHeroStats {
  maxHp: number;
  atk: number;
  def: number;
  critPct: number;
  power: number;
  skinBonusPct: number;
}

export function getHeroLevelUpCost(level: number): number {
  return Math.round(120 + level * level * 35);
}

export function getHeroXpRequired(level: number): number {
  return Math.round(100 + level * 55);
}

export function computeHeroStats(
  heroId: HeroId,
  heroState: RpgHeroState,
  inventory: OwnedEquipment[]
): ComputedHeroStats {
  const bp = HERO_BLUEPRINTS[heroId];
  const lvl = Math.max(1, heroState.level);

  let hp = bp.baseHp + (lvl - 1) * bp.hpPerLevel;
  let atk = bp.baseAtk + (lvl - 1) * bp.atkPerLevel;
  let def = bp.baseDef + (lvl - 1) * bp.defPerLevel;
  let critPct = bp.baseCritPct;

  const invByUid = new Map<string, OwnedEquipment>();
  for (const ow of inventory) invByUid.set(ow.uid, ow);

  for (const uid of Object.values(heroState.equipped || {})) {
    if (!uid) continue;
    const owned = invByUid.get(uid);
    if (!owned) continue;
    const defItem = getEquipmentById(owned.itemId);
    if (!defItem) continue;
    const mult = 1 + owned.upgradeLevel * 0.14;
    hp += Math.round(defItem.hp * mult);
    atk += Math.round(defItem.atk * mult);
    def += Math.round(defItem.def * mult);
    critPct += defItem.critPct + Math.floor(owned.upgradeLevel / 3);
  }

  const skin = RPG_SKINS[heroState.activeSkin] ?? RPG_SKINS.base;
  const skinMult = 1 + skin.bonusPct / 100;
  hp = Math.round(hp * skinMult);
  atk = Math.round(atk * skinMult);
  def = Math.round(def * skinMult);
  critPct = Math.min(75, Math.round(critPct));

  const power = Math.round(hp * 0.48 + atk * 4.2 + def * 3.5 + critPct * 9);

  return {
    maxHp: hp,
    atk,
    def,
    critPct,
    power,
    skinBonusPct: skin.bonusPct,
  };
}

export function computeSquadPower(rpg: RpgSaveState): number {
  return HERO_ORDER.reduce(
    (sum, id) => sum + computeHeroStats(id, rpg.heroes[id], rpg.inventory).power,
    0
  );
}
