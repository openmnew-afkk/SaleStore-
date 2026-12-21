import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Check, Lock, Shield, Sparkles, Sword, X } from 'lucide-react';
import { useRpg } from '../context/RpgContext';
import {
  computeHeroStats,
  getHeroFullBodySprite,
  getHeroLevelUpCost,
  HERO_BLUEPRINTS,
  HERO_ORDER,
  RPG_SKINS,
  SKIN_ORDER,
} from '../data/rpgHeroes';
import { getEquipmentById, getUpgradeCost, RARITY_META, SLOT_LABELS, SLOT_ORDER } from '../data/rpgItems';
import { soundEngine } from '../game/soundEngine';
import type { EquipSlot, HeroId } from '../types/rpg';

interface RpgHeroesScreenProps {
  onOpenGacha: () => void;
}

export const RpgHeroesScreen: React.FC<RpgHeroesScreenProps> = ({ onOpenGacha }) => {
  const { rpg, squadPower, isAdmin, equipItem, unequipSlot, upgradeItem, levelUpHero, selectHeroSkin } = useRpg();
  const [selectedHeroId, setSelectedHeroId] = useState<HeroId>('bron');
  const [subTab, setSubTab] = useState<'gear' | 'skins'>('gear');
  const [pickingSlot, setPickingSlot] = useState<EquipSlot | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2200);
  };

  const bp = HERO_BLUEPRINTS[selectedHeroId];
  const heroState = rpg.heroes[selectedHeroId];
  const stats = useMemo(
    () => computeHeroStats(selectedHeroId, heroState, rpg.inventory),
    [heroState, rpg.inventory, selectedHeroId]
  );
  const activeSkin = RPG_SKINS[heroState.activeSkin] ?? RPG_SKINS.base;
  const lvlCost = getHeroLevelUpCost(heroState.level);

  const invForSlot = useMemo(() => {
    if (!pickingSlot) return [];
    return rpg.inventory
      .map((owned) => ({ owned, def: getEquipmentById(owned.itemId) }))
      .filter((x) => x.def?.slot === pickingSlot)
      .sort((a, b) => (RARITY_META[b.def!.rarity].rank - RARITY_META[a.def!.rarity].rank) || b.owned.upgradeLevel - a.owned.upgradeLevel);
  }, [pickingSlot, rpg.inventory]);

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 52px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 88px)',
      }}
      className="h-[100dvh] w-full overflow-y-auto bg-[#090D21] px-3 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-3">
        {/* Squad Power Banner + 4 Hero Selector Strip */}
        <div className="sn-window space-y-2.5 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sword className="h-4 w-4 text-[#E5B95C]" />
              <span className="text-xs font-black uppercase text-[#FFF0B3]">
                Мощь отряда (БМ)
              </span>
            </div>
            <span className="rounded-full border border-[#5CE7FF]/60 bg-[#0D2140] px-3 py-0.5 text-sm font-black text-[#5CE7FF]">
              {squadPower.toLocaleString('ru-RU')}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {HERO_ORDER.map((hid) => {
              const hbp = HERO_BLUEPRINTS[hid];
              const active = hid === selectedHeroId;
              return (
                <button
                  key={hid}
                  type="button"
                  onClick={() => {
                    soundEngine.play('ui_click');
                    setSelectedHeroId(hid);
                    setPickingSlot(null);
                  }}
                  className={`relative flex flex-col items-center gap-0.5 rounded-2xl border-2 p-1.5 transition-transform active:scale-95 ${
                    active
                      ? 'border-[#FFF0B3] bg-gradient-to-b from-[#23437D] to-[#132248] shadow-[0_0_16px_rgba(92,231,255,0.45)]'
                      : 'border-white/12 bg-[#0B122A]/85 opacity-80'
                  }`}
                >
                  <img src={hbp.portrait} alt={hbp.name} className="h-12 w-12 object-contain" />
                  <span className="text-[9.5px] font-black text-white">{hbp.name}</span>
                  <span className="absolute right-1 top-1 rounded-full bg-[#090D21]/90 px-1 text-[8px] font-black text-[#FFF0B3]">
                    {rpg.heroes[hid].level}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Hero Podium + Live Stats */}
        <div className="sn-window relative overflow-hidden p-3.5">
          <div
            className="pointer-events-none absolute left-1/2 top-16 h-40 w-40 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: activeSkin.auraColor }}
          />
          <div className="relative flex items-center gap-3">
            <div className="relative flex h-32 w-28 shrink-0 flex-col items-center justify-end">
              <img
                src={getHeroFullBodySprite(selectedHeroId, heroState.activeSkin)}
                alt={bp.name}
                style={{ filter: activeSkin.cssFilter }}
                className="rpg-unit h-28 w-auto drop-shadow-[0_10px_20px_rgba(0,0,0,0.75)]"
              />
              <span
                className={`-mt-2 rounded-full border border-white/40 bg-gradient-to-r px-2 py-0.5 text-[8px] font-black uppercase text-white shadow ${activeSkin.badgeBg}`}
              >
                {activeSkin.name}
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h3 className="text-base font-black text-[#FFF0B3]">
                  {bp.name} · Ур. {heroState.level}
                </h3>
                <p className="text-[10.5px] font-bold text-[#5CE7FF]">{bp.roleLabel}</p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="sn-card-inset rounded-xl px-2 py-1">
                  <span className="text-[#B6C8EA]">АТК</span>{' '}
                  <strong className="text-white">{stats.atk}</strong>
                </div>
                <div className="sn-card-inset rounded-xl px-2 py-1">
                  <span className="text-[#B6C8EA]">ХП</span>{' '}
                  <strong className="text-emerald-300">{stats.maxHp}</strong>
                </div>
                <div className="sn-card-inset rounded-xl px-2 py-1">
                  <span className="text-[#B6C8EA]">ЗАЩ</span>{' '}
                  <strong className="text-[#5CE7FF]">{stats.def}</strong>
                </div>
                <div className="sn-card-inset rounded-xl px-2 py-1">
                  <span className="text-[#B6C8EA]">КРИТ</span>{' '}
                  <strong className="text-amber-300">{stats.critPct}%</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  const res = levelUpHero(selectedHeroId);
                  if (res.ok) {
                    soundEngine.play('renovate');
                    showToast(`${bp.name} повышен до ур. ${heroState.level + 1}!`);
                  } else {
                    soundEngine.play('invalid');
                    showToast(res.error || 'Недостаточно золота');
                  }
                }}
                className="sn-btn-gold flex h-9 w-full items-center justify-center gap-1.5 text-[10.5px] uppercase"
              >
                <ArrowUpCircle className="h-3.5 w-3.5" />
                <span>Ур.+1 · {isAdmin ? 'ADMIN' : lvlCost}</span>
                {!isAdmin && <img src="/assets/ui/icon_coin.png" alt="М" className="h-3.5 w-3.5 object-contain" />}
              </button>
            </div>
          </div>

          <div className="sn-card-inset mt-2.5 flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[10px]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E5B95C]" />
            <p className="truncate text-[#D6E4FF]">
              <strong className="text-[#FFF0B3]">Ульта «{bp.ultName}»:</strong> {bp.ultDesc}
            </p>
          </div>
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-300/50 bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-bold text-emerald-100">
            {toast}
          </div>
        )}

        {/* Sub-Tabs: Экипировка | Костюмы */}
        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setSubTab('gear');
            }}
            className={`py-2 text-xs font-extrabold ${subTab === 'gear' ? 'sn-tab-gold' : 'text-[#B6C8EA]'}`}
          >
            Экипировка (4 слота)
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setSubTab('skins');
            }}
            className={`py-2 text-xs font-extrabold ${subTab === 'skins' ? 'sn-tab-blue' : 'text-[#B6C8EA]'}`}
          >
            Костюмы и скины
          </button>
        </div>

        {/* 4 Equipment Slots */}
        {subTab === 'gear' && (
          <div className="grid grid-cols-2 gap-2.5">
            {SLOT_ORDER.map((slot) => {
              const uid = heroState.equipped[slot];
              const owned = uid ? rpg.inventory.find((i) => i.uid === uid) : undefined;
              const def = owned ? getEquipmentById(owned.itemId) : undefined;
              const meta = def ? RARITY_META[def.rarity] : null;
              const upgCost = def && owned ? getUpgradeCost(def.rarity, owned.upgradeLevel) : 0;

              return (
                <div
                  key={slot}
                  data-rarity={def ? def.rarity : 'common'}
                  className={`rpg-equip-slot flex flex-col justify-between gap-2 bg-gradient-to-b p-2.5 ${
                    meta ? meta.bg : 'from-[#162146]/90 to-[#0B1028]/95'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      setPickingSlot(slot);
                    }}
                    className="flex flex-col items-center gap-1.5 text-center"
                  >
                    <span className="text-[9px] font-black uppercase tracking-wider text-[#B6C8EA]">
                      {SLOT_LABELS[slot]}
                    </span>
                    {def && owned ? (
                      <>
                        <img src={def.icon} alt={def.name} className="h-12 w-12 object-contain drop-shadow" />
                        <p className="line-clamp-1 text-[11px] font-black text-white">
                          {def.name} {owned.upgradeLevel > 0 ? `+${owned.upgradeLevel}` : ''}
                        </p>
                        <p className="text-[9px] font-bold" style={{ color: meta!.color }}>
                          {meta!.label} · +{def.atk} АТК · +{def.hp} ХП
                        </p>
                      </>
                    ) : (
                      <div className="flex h-20 flex-col items-center justify-center gap-1 text-[#B6C8EA]/70">
                        <Shield className="h-7 w-7 opacity-50" />
                        <span className="text-[10px] font-bold">Нажмите, чтобы надеть</span>
                      </div>
                    )}
                  </button>

                  {def && owned ? (
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const res = upgradeItem(owned.uid);
                          if (res.ok) {
                            soundEngine.play('renovate');
                            showToast(`${def.name} усилен до +${owned.upgradeLevel + 1}!`);
                          } else {
                            soundEngine.play('invalid');
                            showToast(res.error || 'Недостаточно золота');
                          }
                        }}
                        className="sn-btn-green flex h-8 items-center justify-center gap-0.5 text-[9.5px] uppercase"
                      >
                        +1 · {isAdmin ? 'FREE' : upgCost}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.play('ui_click');
                          setPickingSlot(slot);
                        }}
                        className="sn-btn-blue flex h-8 items-center justify-center text-[9.5px] uppercase"
                      >
                        Сменить
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPickingSlot(slot)}
                      className="sn-btn-blue flex h-8 w-full items-center justify-center text-[9.5px] uppercase"
                    >
                      Выбрать
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Collectible Hero Skins Gallery */}
        {subTab === 'skins' && (
          <div className="grid grid-cols-2 gap-2.5">
            {SKIN_ORDER.map((sid) => {
              const sk = RPG_SKINS[sid];
              const unlocked = (rpg.unlockedSkins[selectedHeroId] || []).includes(sid);
              const active = heroState.activeSkin === sid;

              return (
                <div
                  key={sid}
                  className={`flex flex-col items-center gap-2 rounded-[20px] border-2 bg-gradient-to-b from-[#172452]/95 to-[#0D132E]/95 p-2.5 text-center ${
                    active ? 'border-[#FFF0B3] shadow-[0_0_18px_rgba(229,185,92,0.45)]' : 'border-[#E5B95C]/35'
                  }`}
                >
                  <span className={`rounded-full bg-gradient-to-r px-2 py-0.5 text-[8.5px] font-black uppercase text-white ${sk.badgeBg}`}>
                    {sk.rarityLabel}
                  </span>
                  <div className="relative flex h-20 w-20 items-center justify-center">
                    <img
                      src={getHeroFullBodySprite(selectedHeroId, sid)}
                      alt={sk.name}
                      style={{ filter: unlocked ? sk.cssFilter : 'grayscale(1) brightness(0.45)' }}
                      className="h-20 w-auto rounded-xl object-contain"
                    />
                    {!unlocked && <Lock className="absolute h-6 w-6 text-[#FFF0B3] drop-shadow" />}
                  </div>
                  <div>
                    <p className="text-[11px] font-black text-white">{sk.name}</p>
                    <p className="text-[9.5px] font-bold text-[#5CE7FF]">
                      {sk.bonusPct > 0 ? `+${sk.bonusPct}% ко всем статам` : 'Базовый облик'}
                    </p>
                  </div>
                  {active ? (
                    <span className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-full bg-emerald-500/25 text-[10px] font-black text-emerald-300">
                      <Check className="h-3.5 w-3.5" /> Надет
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.play('renovate');
                        selectHeroSkin(selectedHeroId, sid);
                        showToast(`Костюм «${sk.name}» надет!`);
                      }}
                      className="sn-btn-gold flex h-8 w-full items-center justify-center text-[10px] uppercase"
                    >
                      Надеть
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.play('ui_click');
                        onOpenGacha();
                      }}
                      className="sn-btn-blue flex h-8 w-full items-center justify-center text-[9.5px] uppercase"
                    >
                      В Рулетку
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inventory Slot Picker Drawer */}
      {pickingSlot && (
        <div
          onClick={() => setPickingSlot(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#05081A]/78 px-3 pb-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sn-window relative max-h-[68vh] w-full max-w-[440px] space-y-3 overflow-y-auto p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="sn-gold-text text-sm font-black uppercase">
                Выбрать: {SLOT_LABELS[pickingSlot]}
              </h3>
              <button
                type="button"
                onClick={() => setPickingSlot(null)}
                className="sn-circle-btn sn-circle-red h-7 w-7"
              >
                <X className="h-3.5 w-3.5 stroke-[3]" />
              </button>
            </div>

            {heroState.equipped[pickingSlot] && (
              <button
                type="button"
                onClick={() => {
                  unequipSlot(selectedHeroId, pickingSlot);
                  setPickingSlot(null);
                }}
                className="sn-btn-red flex h-9 w-full items-center justify-center text-[11px] uppercase"
              >
                Снять текущий предмет
              </button>
            )}

            {invForSlot.length === 0 ? (
              <div className="sn-card-inset space-y-2 rounded-2xl p-4 text-center">
                <p className="text-xs font-semibold text-[#B6C8EA]">
                  В сумке пока нет предметов для этого слота.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPickingSlot(null);
                    onOpenGacha();
                  }}
                  className="sn-btn-gold h-9 px-4 text-xs uppercase"
                >
                  Выбить в Рулетке
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {invForSlot.map(({ owned, def }) => {
                  if (!def) return null;
                  const meta = RARITY_META[def.rarity];
                  const isEquippedHere = heroState.equipped[pickingSlot] === owned.uid;
                  return (
                    <button
                      key={owned.uid}
                      type="button"
                      onClick={() => {
                        soundEngine.play('renovate');
                        equipItem(selectedHeroId, owned.uid);
                        setPickingSlot(null);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 bg-gradient-to-r p-2.5 text-left transition-transform active:scale-95 ${meta.bg}`}
                      style={{ borderColor: isEquippedHere ? '#FFF0B3' : meta.border }}
                    >
                      <img src={def.icon} alt={def.name} className="h-11 w-11 shrink-0 object-contain" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-black text-white">
                          {def.name} {owned.upgradeLevel > 0 ? `+${owned.upgradeLevel}` : ''}
                        </p>
                        <p className="text-[10px] font-bold" style={{ color: meta.color }}>
                          {meta.label} · АТК +{def.atk} · ХП +{def.hp} · ЗАЩ +{def.def}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-black/45 px-2.5 py-1 text-[9.5px] font-black text-[#FFF0B3]">
                        {isEquippedHere ? 'Надет' : 'Надеть'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
