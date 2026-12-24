import React, { useState } from 'react';
import { Heart, Sparkles, Sword } from 'lucide-react';
import { SpriteButton } from './SpriteButton';
import { useBobGame } from '../context/BobGameContext';
import {
  EQUIP_SLOTS,
  getEquipmentDef,
  getItemUpgradeCost,
  getSkillUpgradeCost,
  RARITY_STYLE,
} from '../data/bobData';
import type { EquipSlot, OwnedEquipment } from '../types/bobGame';

export const GearSkillsTab: React.FC = () => {
  const { state, stats, t, equipItem, unequipSlot, upgradeItem, sellItem, upgradeSkill } = useBobGame();
  const [selectedItem, setSelectedItem] = useState<OwnedEquipment | null>(null);
  const hasCompanion = Boolean(state.equipped.companion);

  const renderSlotCard = (slot: EquipSlot) => {
    const uid = state.equipped[slot];
    const owned = uid ? state.inventory.find((i) => i.uid === uid) : undefined;
    const def = owned ? getEquipmentDef(owned.itemId) : undefined;
    const rs = def ? RARITY_STYLE[def.rarity] : null;
    const frameImg = rs ? rs.frameImg : '/assets/bob/ult/frames/frame_common.png';

    return (
      <button
        key={slot}
        type="button"
        onClick={() => owned && setSelectedItem(owned)}
        className="flex w-[80px] flex-col items-center gap-0.5 transition-transform active:scale-95"
      >
        {/* Real Studio PNG Rarity Frame (#32) */}
        <div className="relative flex h-[68px] w-[68px] items-center justify-center">
          <img src={frameImg} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow" />
          {def ? (
            <img src={def.icon} alt={t(def.nameKey)} className="relative z-10 h-11 w-11 object-contain drop-shadow" />
          ) : (
            <span className="relative z-10 text-[8px] font-black uppercase text-slate-700">{t('gear_empty')}</span>
          )}
          <img
            src="/assets/bob/ui/icon_plus.png"
            alt="+"
            className="absolute -right-1.5 -top-1.5 z-20 h-6 w-6 object-contain drop-shadow"
          />
        </div>
        <span className="bob-outline-sm text-[8.5px] font-black uppercase leading-none text-white">
          {t(`gear_slot_${slot}`)}
        </span>
        <span className="line-clamp-1 max-w-[80px] text-center text-[7.5px] font-extrabold leading-tight text-amber-100">
          {def ? t(def.nameKey) : '—'}
        </span>
      </button>
    );
  };

  const selDef = selectedItem ? getEquipmentDef(selectedItem.itemId) : undefined;
  const selStyle = selDef ? RARITY_STYLE[selDef.rarity] : undefined;
  const isSelEquipped = Boolean(selectedItem && selDef && state.equipped[selDef.slot] === selectedItem.uid);

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 66px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 120px)',
      }}
      className="bob-gear-bg relative h-[100dvh] w-full overflow-y-auto px-2.5 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-2.5 pt-1">
        {/* Title in Studio Gold Banner (#39) */}
        <div className="relative mx-auto flex h-[54px] max-w-[340px] items-center justify-center px-8">
          <img src="/assets/bob/ult/chrome/banner_gold.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <h2 className="bob-font relative z-10 text-center text-[15px] font-black uppercase tracking-wide text-[#3D1C02]">
            {t('gear_title')}
          </h2>
        </div>

        {/* Hero Showcase (bob_warrior + Patrick companion) + 5 PNG Rarity Slots */}
        <div className="relative grid grid-cols-[80px_1fr_80px] items-center gap-1">
          <div className="flex flex-col items-center gap-2">
            {renderSlotCard('head')}
            {renderSlotCard('body')}
          </div>

          <div className="relative flex flex-col items-center justify-end">
            <div className="relative flex items-end justify-center">
              {hasCompanion && (
                <img
                  src="/assets/bob/ult/heroes/patrick_idle.png"
                  alt="Patrick"
                  className="bob-idle -mr-8 h-[82px] w-[82px] object-contain drop-shadow-[0_4px_8px_rgba(16,30,66,0.65)]"
                />
              )}
              <img
                src="/assets/bob/ult/heroes/bob_warrior.png"
                alt="Bob Warrior"
                className="bob-idle h-[168px] w-[168px] object-contain drop-shadow-[0_8px_14px_rgba(16,30,66,0.65)]"
              />
            </div>
            {/* 3-Tier Golden Pedestal */}
            <div className="-mt-4 flex flex-col items-center">
              <div className="h-3 w-28 rounded-full border-2 border-[#101E42] bg-gradient-to-b from-[#FEF9C3] to-[#FACC15]" />
              <div className="-mt-1 h-3.5 w-36 rounded-full border-2 border-[#101E42] bg-gradient-to-b from-[#FDE047] to-[#EAB308]" />
              <div className="-mt-1 h-4 w-44 rounded-full border-[2.5px] border-[#101E42] bg-gradient-to-b from-[#F59E0B] to-[#92400E] shadow-[0_4px_0_#451A03]" />
            </div>
            <div className="-mt-1">{renderSlotCard('accessory')}</div>
          </div>

          <div className="flex flex-col items-center gap-2">
            {renderSlotCard('weapon')}
            {renderSlotCard('companion')}
          </div>
        </div>

        {/* Section Divider */}
        <div className="flex items-center gap-2 px-2">
          <div className="h-[2px] flex-1 rounded-full bg-white/60" />
          <p className="bob-font bob-outline-sm whitespace-nowrap text-[10.5px] font-black uppercase text-white">
            {t('gear_skills_header')}
          </p>
          <div className="h-[2px] flex-1 rounded-full bg-white/60" />
        </div>

        {/* 3 Studio PNG Card Frames (#39) for Skill Upgrades */}
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'atk', labelKey: 'gear_skill_atk', val: `+${stats.atk}`, lv: state.skills.atk, card: '/assets/bob/ult/chrome/card_purple.png', icon: <Sword className="h-7 w-7 text-rose-500 drop-shadow" /> },
            { id: 'hp', labelKey: 'gear_skill_hp', val: `+${stats.maxHp}`, lv: state.skills.hp, card: '/assets/bob/ult/chrome/card_green.png', icon: <Heart className="h-7 w-7 fill-emerald-500 text-[#101E42] drop-shadow" /> },
            { id: 'crit', labelKey: 'gear_skill_crit', val: `${stats.crit}%`, lv: state.skills.crit, card: '/assets/bob/ult/chrome/card_gold.png', icon: <Sparkles className="h-7 w-7 text-amber-500 drop-shadow" /> },
          ] as const).map((sk) => {
            const cost = getSkillUpgradeCost(sk.lv);
            return (
              <div key={sk.id} className="relative flex min-h-[188px] flex-col items-center justify-between px-4 py-5 text-center">
                <img src={sk.card} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow" />
                <span className="bob-font relative z-10 text-[8.5px] font-black uppercase leading-tight text-[#101E42]">{t(sk.labelKey)}</span>
                <div className="relative z-10">{sk.icon}</div>
                <div className="relative z-10 leading-tight">
                  <span className="block text-[8px] font-black text-slate-700">{t('gear_lvl', { n: sk.lv })}</span>
                  <span className="bob-font text-[12px] font-black text-[#101E42]">{sk.val}</span>
                  <span className="block text-[7.5px] font-extrabold text-amber-700">{cost.toLocaleString()}</span>
                </div>
                <SpriteButton variant="green" onClick={() => upgradeSkill(sk.id)} className="z-10 h-7 w-full text-[8px] uppercase">
                  {t('gear_upgrade')}
                </SpriteButton>
              </div>
            );
          })}
        </div>

        {/* Battle Power Banner */}
        <div className="relative mx-auto flex h-[44px] max-w-[300px] items-center justify-center gap-1.5">
          <img src="/assets/bob/ult/chrome/banner_gold.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <img src="/assets/bob/ui/medal_star.png" alt="" className="relative z-10 h-6 w-6 object-contain" />
          <span className="bob-font relative z-10 text-[13px] font-black uppercase text-[#3D1C02]">
            {t('gear_power', { p: stats.power.toLocaleString() })}
          </span>
        </div>

        {/* Inventory Grid using Real PNG Rarity Frames (#32) */}
        <div className="relative p-3">
          <img src="/assets/bob/ult/chrome/bar_cyan.png" alt="" className="pointer-events-none absolute inset-x-0 top-0 h-9 w-full object-fill" />
          <p className="bob-font relative z-10 mb-3 text-center text-xs font-black uppercase text-[#0E3675]">
            {t('gear_inventory', { n: state.inventory.length })}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {state.inventory.map((owned) => {
              const def = getEquipmentDef(owned.itemId);
              if (!def) return null;
              const rs = RARITY_STYLE[def.rarity];
              const isEq = state.equipped[def.slot] === owned.uid;
              return (
                <button
                  key={owned.uid}
                  type="button"
                  onClick={() => setSelectedItem(owned)}
                  className="relative flex aspect-square flex-col items-center justify-center p-1.5 transition-transform active:scale-95"
                >
                  <img src={rs.frameImg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow" />
                  <img src={def.icon} alt={t(def.nameKey)} className="relative z-10 h-11 w-11 object-contain drop-shadow" />
                  <span className="bob-outline-sm relative z-10 text-[7.5px] font-black text-white">+{owned.upgradeLevel}</span>
                  {isEq && (
                    <span className="absolute right-1 top-1 z-20 rounded-full border border-[#101E42] bg-emerald-500 px-1 text-[6.5px] font-black text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Item Action Modal inside Real Ornate modal_frame.png (#48) */}
      {selectedItem && selDef && selStyle && (
        <div
          onClick={() => setSelectedItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/84 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative aspect-[760/854] w-full max-w-[346px]"
          >
            <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="absolute right-0.5 top-2 z-30 h-9 w-9 active:scale-90"
            >
              <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain" />
            </button>

            <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
              <h3 className="bob-font truncate text-xs font-black uppercase text-[#3D1C02]">
                {t(selDef.nameKey)} {selectedItem.upgradeLevel > 0 ? `+${selectedItem.upgradeLevel}` : ''}
              </h3>
            </div>

            <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <img src={selStyle.frameImg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
                <img src={selDef.icon} alt="" className="relative z-10 h-16 w-16 object-contain drop-shadow" />
              </div>

              <div>
                <span className={`inline-block rounded-full border border-[#101E42] px-2.5 py-0.5 text-[9.5px] font-black uppercase ${selStyle.badge}`}>
                  {t(selStyle.labelKey)}
                </span>
                <p className="mt-1 text-[11px] font-extrabold text-amber-200">
                  {t('stat_atk', { n: Math.round(selDef.baseAtk * (1 + selectedItem.upgradeLevel * 0.16)) })} ·{' '}
                  {t('stat_hp', { n: Math.round(selDef.baseHp * (1 + selectedItem.upgradeLevel * 0.16)) })} ·{' '}
                  {t('stat_crit', { n: selDef.baseCrit })}
                </p>
              </div>

              <div className="grid w-full max-w-[92%] grid-cols-2 gap-2">
                {isSelEquipped ? (
                  <SpriteButton
                    variant="red"
                    onClick={() => {
                      unequipSlot(selDef.slot);
                      setSelectedItem(null);
                    }}
                    className="h-10 w-full text-[10px] uppercase"
                  >
                    {t('gear_unequip')}
                  </SpriteButton>
                ) : (
                  <SpriteButton
                    variant="blue"
                    onClick={() => {
                      equipItem(selectedItem.uid);
                      setSelectedItem(null);
                    }}
                    className="h-10 w-full text-[10px] uppercase"
                  >
                    {t('gear_equip')}
                  </SpriteButton>
                )}

                <SpriteButton
                  variant="green"
                  onClick={() => {
                    const ok = upgradeItem(selectedItem.uid);
                    if (ok) {
                      setSelectedItem((cur) => (cur ? { ...cur, upgradeLevel: cur.upgradeLevel + 1 } : null));
                    }
                  }}
                  className="h-10 w-full text-[9px] uppercase"
                >
                  <span>{t('gear_upgrade')}</span>
                  <span className="text-[8px]">
                    {getItemUpgradeCost(selDef.rarity, selectedItem.upgradeLevel).toLocaleString()}
                  </span>
                </SpriteButton>
              </div>

              {EQUIP_SLOTS.includes(selDef.slot) && (
                <SpriteButton
                  variant="red"
                  onClick={() => {
                    sellItem(selectedItem.uid);
                    setSelectedItem(null);
                  }}
                  className="h-8 w-[92%] text-[9.5px] uppercase"
                >
                  {t('gear_sell', { amt: Math.round(selDef.sellCoins * (1 + selectedItem.upgradeLevel * 0.4)).toLocaleString() })}
                </SpriteButton>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
