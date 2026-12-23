import React, { useState } from 'react';
import { Heart, Plus, Sparkles, Star, Sword, X } from 'lucide-react';
import { PaperDollBob } from './PaperDollBob';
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

  const renderSlotCard = (slot: EquipSlot) => {
    const uid = state.equipped[slot];
    const owned = uid ? state.inventory.find((i) => i.uid === uid) : undefined;
    const def = owned ? getEquipmentDef(owned.itemId) : undefined;
    const rs = def ? RARITY_STYLE[def.rarity] : null;

    return (
      <button
        key={slot}
        type="button"
        onClick={() => owned && setSelectedItem(owned)}
        className="flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
      >
        <div
          style={rs ? { borderColor: rs.border, boxShadow: `0 4px 0 #101E42, ${rs.glow}` } : undefined}
          className={`relative flex h-[66px] w-[66px] items-center justify-center rounded-2xl border-[3px] bg-gradient-to-b ${
            rs ? rs.bg : 'border-[#101E42] from-slate-200 to-slate-400'
          }`}
        >
          {def ? (
            <img
              src={def.icon}
              alt={t(def.nameKey)}
              style={def.tintFilter ? { filter: def.tintFilter } : undefined}
              className="h-12 w-12 object-contain drop-shadow"
            />
          ) : (
            <span className="text-[9px] font-black text-slate-700">{t('gear_empty')}</span>
          )}
          <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#101E42] bg-[#A855F7] text-white">
            <Plus className="h-3 w-3 stroke-[3]" />
          </span>
        </div>
        <span className="bob-outline-sm text-[9px] font-black uppercase text-white">
          {t(`gear_slot_${slot}`)}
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
        paddingTop: 'calc(var(--app-safe-top) + 48px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
      }}
      className="bob-sunburst-gear h-[100dvh] w-full overflow-y-auto px-2.5 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-2.5 pt-1">
        {/* Title */}
        <h2 className="bob-font bob-outline-text text-center text-xl font-black uppercase text-white">
          {t('gear_title')}
        </h2>

        {/* Pedestal + 5 Equipment Slots */}
        <div className="relative grid grid-cols-[72px_1fr_72px] items-center gap-1 pt-1">
          <div className="flex flex-col items-center gap-3">
            {renderSlotCard('head')}
            {renderSlotCard('body')}
          </div>

          <div className="relative flex flex-col items-center justify-end pb-1">
            <PaperDollBob equipped={state.equipped} inventory={state.inventory} size="pedestal" />
            {/* Golden Pedestal Disc */}
            <div className="-mt-4 h-7 w-40 rounded-full border-[3px] border-[#101E42] bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#B45309] shadow-[0_6px_0_#78350F]" />
            <div className="mt-2">{renderSlotCard('accessory')}</div>
          </div>

          <div className="flex flex-col items-center gap-3">
            {renderSlotCard('weapon')}
            {renderSlotCard('companion')}
          </div>
        </div>

        {/* Battle Power Banner */}
        <div className="mx-auto flex max-w-[290px] items-center justify-center gap-1.5 rounded-full border-[3px] border-[#101E42] bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#FB923C] py-1.5 shadow-[0_4px_0_#78350F]">
          <Star className="h-5 w-5 fill-white text-[#101E42]" />
          <span className="bob-font bob-outline-sm text-sm font-black uppercase text-white">
            {t('gear_power', { p: stats.power.toLocaleString() })}
          </span>
        </div>

        {/* Skill Upgrades Section (3 Colored Cards) */}
        <div className="bob-panel bg-[#1E3A8A]/90 p-2.5">
          <p className="bob-font bob-outline-sm mb-2 text-center text-xs font-black uppercase text-white">
            {t('gear_skills_header')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'atk', labelKey: 'gear_skill_atk', val: `+${stats.atk}`, lv: state.skills.atk, bg: 'from-[#F87171] to-[#DC2626]', icon: <Sword className="h-6 w-6 text-white" /> },
              { id: 'hp', labelKey: 'gear_skill_hp', val: `+${stats.maxHp}`, lv: state.skills.hp, bg: 'from-[#4ADE80] to-[#15803D]', icon: <Heart className="h-6 w-6 fill-white text-white" /> },
              { id: 'crit', labelKey: 'gear_skill_crit', val: `${stats.crit}%`, lv: state.skills.crit, bg: 'from-[#FDE047] to-[#D97706]', icon: <Sparkles className="h-6 w-6 text-white" /> },
            ] as const).map((sk) => {
              const cost = getSkillUpgradeCost(sk.lv);
              return (
                <div key={sk.id} className={`flex flex-col items-center rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b p-2 text-center ${sk.bg}`}>
                  <span className="bob-outline-sm text-[9.5px] font-black uppercase text-white">{t(sk.labelKey)}</span>
                  <div className="my-1">{sk.icon}</div>
                  <span className="text-[9px] font-black text-white/90">{t('gear_lvl', { n: sk.lv })}</span>
                  <span className="bob-font bob-outline-sm text-xs font-black text-white">{sk.val}</span>
                  <button
                    type="button"
                    onClick={() => upgradeSkill(sk.id)}
                    className="bob-btn bob-btn-green mt-1.5 w-full py-1 text-[9.5px] uppercase"
                  >
                    {t('gear_upgrade')}
                    <span className="block text-[8px] font-extrabold">{cost.toLocaleString()}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inventory Grid */}
        <div className="bob-panel bg-[#0E4A8E]/95 p-2.5">
          <p className="bob-font bob-outline-sm mb-2 text-xs font-black uppercase text-white">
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
                  style={{ borderColor: rs.border }}
                  className={`relative flex flex-col items-center rounded-2xl border-[3px] bg-gradient-to-b p-1.5 active:scale-95 ${rs.bg}`}
                >
                  <img
                    src={def.icon}
                    alt={t(def.nameKey)}
                    style={def.tintFilter ? { filter: def.tintFilter } : undefined}
                    className="h-11 w-11 object-contain drop-shadow"
                  />
                  <span className="text-[8px] font-black text-[#101E42]">+{owned.upgradeLevel}</span>
                  {isEq && (
                    <span className="absolute right-0.5 top-0.5 rounded-full bg-emerald-500 px-1 text-[6.5px] font-black text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Item Action Modal */}
      {selectedItem && selDef && selStyle && (
        <div
          onClick={() => setSelectedItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/80 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bob-panel relative w-full max-w-[340px] space-y-3 bg-gradient-to-b from-[#1D8FF2] to-[#0B3B85] p-4 text-center"
          >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="bob-btn bob-btn-red absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full p-0"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-[#101E42] bg-gradient-to-b ${selStyle.bg}`}>
              <img
                src={selDef.icon}
                alt={t(selDef.nameKey)}
                style={selDef.tintFilter ? { filter: selDef.tintFilter } : undefined}
                className="h-20 w-20 object-contain drop-shadow"
              />
            </div>

            <div>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[9.5px] font-black uppercase ${selStyle.badge}`}>
                {t(selStyle.labelKey)}
              </span>
              <h3 className="bob-font bob-outline-sm mt-1 text-lg font-black text-white">
                {t(selDef.nameKey)} {selectedItem.upgradeLevel > 0 ? `+${selectedItem.upgradeLevel}` : ''}
              </h3>
              <p className="text-xs font-extrabold text-amber-200">
                {t('stat_atk', { n: Math.round(selDef.baseAtk * (1 + selectedItem.upgradeLevel * 0.16)) })} ·{' '}
                {t('stat_hp', { n: Math.round(selDef.baseHp * (1 + selectedItem.upgradeLevel * 0.16)) })} ·{' '}
                {t('stat_crit', { n: selDef.baseCrit })}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {isSelEquipped ? (
                <button
                  type="button"
                  onClick={() => {
                    unequipSlot(selDef.slot);
                    setSelectedItem(null);
                  }}
                  className="bob-btn bob-btn-orange h-11 text-xs uppercase"
                >
                  {t('gear_unequip')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    equipItem(selectedItem.uid);
                    setSelectedItem(null);
                  }}
                  className="bob-btn bob-btn-blue h-11 text-xs uppercase"
                >
                  {t('gear_equip')}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const ok = upgradeItem(selectedItem.uid);
                  if (ok) {
                    setSelectedItem((cur) => (cur ? { ...cur, upgradeLevel: cur.upgradeLevel + 1 } : null));
                  }
                }}
                className="bob-btn bob-btn-green h-11 text-[10.5px] uppercase leading-tight"
              >
                {t('gear_upgrade')}
                <span className="block text-[9px]">
                  {getItemUpgradeCost(selDef.rarity, selectedItem.upgradeLevel).toLocaleString()}
                </span>
              </button>
            </div>

            {EQUIP_SLOTS.includes(selDef.slot) && (
              <button
                type="button"
                onClick={() => {
                  sellItem(selectedItem.uid);
                  setSelectedItem(null);
                }}
                className="bob-btn bob-btn-red h-9 w-full text-[11px] uppercase"
              >
                {t('gear_sell', { amt: Math.round(selDef.sellCoins * (1 + selectedItem.upgradeLevel * 0.4)).toLocaleString() })}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
