import React, { useState } from 'react';
import { Sparkles, X, Zap } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import { getEquipmentDef, RARITY_STYLE } from '../data/bobData';
import type { ChestTier, OwnedEquipment } from '../types/bobGame';

export const ShopTab: React.FC = () => {
  const {
    t,
    wheelFreeReady,
    wheelCountdown,
    buyChest,
    buyGemPack,
    buyEnergyRefill,
    openWheelModal,
  } = useBobGame();
  const [openedItem, setOpenedItem] = useState<OwnedEquipment | null>(null);

  const handleOpenChest = (tier: ChestTier) => {
    const dropped = buyChest(tier);
    if (dropped) setOpenedItem(dropped);
  };

  const droppedDef = openedItem ? getEquipmentDef(openedItem.itemId) : undefined;
  const droppedStyle = droppedDef ? RARITY_STYLE[droppedDef.rarity] : undefined;

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 48px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
      }}
      className="h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0E69B8] via-[#1B4EA3] to-[#0D2E6B] px-2.5 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-3 pt-1">
        {/* Title Plaque */}
        <div className="mx-auto w-fit rounded-full border-[3px] border-[#101E42] bg-gradient-to-r from-[#A855F7] via-[#EC4899] to-[#A855F7] px-5 py-1 shadow-[0_4px_0_#101E42]">
          <h2 className="bob-font bob-outline-sm text-base font-black uppercase text-white">
            {t('shop_title')}
          </h2>
        </div>

        {/* Daily Lucky Wheel Banner */}
        <button
          type="button"
          onClick={openWheelModal}
          className="bob-panel flex w-full items-center justify-between gap-2 bg-gradient-to-r from-[#FDE047] via-[#F97316] to-[#EC4899] px-3 py-2 active:scale-[0.98]"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-7 w-7 text-white drop-shadow" />
            <div className="text-left leading-tight">
              <p className="bob-font bob-outline-sm text-sm font-black uppercase text-white">
                {t('shop_wheel_banner')}
              </p>
              <p className="text-[10px] font-black text-amber-100">
                {wheelFreeReady ? t('shop_wheel_ready') : t('shop_wheel_wait', { time: wheelCountdown || '' })}
              </p>
            </div>
          </div>
          <span className="bob-btn bob-btn-green px-3 py-1 text-[10px] uppercase">
            {t('slot_spin')}
          </span>
        </button>

        {/* Lucky Chests (3) */}
        <section className="space-y-1.5">
          <p className="bob-font bob-outline-sm text-center text-xs font-black uppercase text-[#FFE654]">
            {t('shop_chests')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { tier: 'common', titleKey: 'shop_chest_common', rarityKey: 'rarity_common', icon: '/assets/bob/extras/chest_common.png', bg: 'from-slate-200 to-slate-400', price: t('shop_buy_coins', { n: '5,000' }), btn: 'bob-btn-green' },
              { tier: 'rare', titleKey: 'shop_chest_rare', rarityKey: 'rarity_rare', icon: '/assets/bob/extras/chest_rare.png', bg: 'from-sky-300 to-blue-600', price: t('shop_buy_gems', { n: 120 }), btn: 'bob-btn-green' },
              { tier: 'legendary', titleKey: 'shop_chest_legendary', rarityKey: 'rarity_legendary', icon: '/assets/bob/extras/chest_legendary.png', bg: 'from-yellow-200 via-amber-400 to-orange-500', price: t('shop_buy_gems', { n: 320 }), btn: 'bob-btn-gold' },
            ] as const).map((c) => (
              <div
                key={c.tier}
                className={`bob-panel flex flex-col items-center justify-between bg-gradient-to-b p-2 text-center ${c.bg}`}
              >
                <span className="bob-outline-sm text-[9px] font-black uppercase leading-tight text-white">
                  {t(c.titleKey)}
                </span>
                <img src={c.icon} alt="" className="my-1.5 h-16 w-16 object-contain drop-shadow" />
                <span className="mb-1 text-[8px] font-black uppercase text-[#101E42]">{t(c.rarityKey)}</span>
                <button
                  type="button"
                  onClick={() => handleOpenChest(c.tier)}
                  className={`bob-btn w-full py-1.5 text-[9px] uppercase ${c.btn}`}
                >
                  {c.price}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Diamond Packs (3) */}
        <section className="space-y-1.5">
          <p className="bob-font bob-outline-sm text-center text-xs font-black uppercase text-[#FFE654]">
            {t('shop_gems')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 's', titleKey: 'shop_gem_s', amt: 100, bg: 'from-sky-300 to-cyan-600' },
              { id: 'm', titleKey: 'shop_gem_m', amt: 300, badgeKey: 'shop_badge_hot', bg: 'from-fuchsia-300 to-purple-700' },
              { id: 'l', titleKey: 'shop_gem_l', amt: 750, badgeKey: 'shop_badge_best', bg: 'from-purple-400 to-pink-600' },
            ] as Array<{ id: string; titleKey: string; amt: number; badgeKey?: string; bg: string }>).map((p) => (
              <div
                key={p.id}
                className={`bob-panel relative flex flex-col items-center justify-between bg-gradient-to-b p-2 text-center ${p.bg}`}
              >
                {p.badgeKey && (
                  <span className="absolute -top-2 rounded-full border-2 border-[#101E42] bg-[#EF4444] px-1.5 py-[1px] text-[7px] font-black text-white">
                    {t(p.badgeKey)}
                  </span>
                )}
                <span className="bob-outline-sm text-[8.5px] font-black uppercase leading-tight text-white">
                  {t(p.titleKey)}
                </span>
                <img src="/assets/bob/slot/gem.png" alt="" className="my-1.5 h-12 w-12 object-contain drop-shadow" />
                <button
                  type="button"
                  onClick={() => buyGemPack(p.amt)}
                  className="bob-btn bob-btn-green w-full py-1.5 text-[9px] uppercase"
                >
                  {t('shop_free_demo', { n: p.amt })}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Energy Refills (2) */}
        <section className="space-y-1.5">
          <p className="bob-font bob-outline-sm text-center text-xs font-black uppercase text-[#FFE654]">
            {t('shop_energy')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div className="bob-panel flex flex-col items-center bg-gradient-to-b from-[#38BDF8] to-[#0369A1] p-2.5 text-center">
              <Zap className="h-9 w-9 fill-amber-300 text-[#101E42]" />
              <p className="bob-font bob-outline-sm mt-1 text-xs font-black text-white">{t('shop_energy_25')}</p>
              <button
                type="button"
                onClick={() => buyEnergyRefill('25')}
                className="bob-btn bob-btn-green mt-2 w-full py-1.5 text-[10px] uppercase"
              >
                {t('shop_buy_gems', { n: 20 })}
              </button>
            </div>
            <div className="bob-panel flex flex-col items-center bg-gradient-to-b from-[#C084FC] to-[#6B21A8] p-2.5 text-center">
              <Zap className="h-9 w-9 fill-yellow-300 text-[#101E42]" />
              <p className="bob-font bob-outline-sm mt-1 text-xs font-black text-white">{t('shop_energy_full')}</p>
              <button
                type="button"
                onClick={() => buyEnergyRefill('full')}
                className="bob-btn bob-btn-green mt-2 w-full py-1.5 text-[10px] uppercase"
              >
                {t('shop_buy_gems', { n: 50 })}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Chest Open Reveal Overlay */}
      {openedItem && droppedDef && droppedStyle && (
        <div
          onClick={() => setOpenedItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/82 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bob-panel relative flex w-full max-w-[320px] flex-col items-center gap-3 overflow-hidden bg-gradient-to-b from-[#3B82F6] to-[#1E3A8A] p-5 text-center"
          >
            <div className="bob-rays opacity-60" />
            <button
              type="button"
              onClick={() => setOpenedItem(null)}
              className="bob-btn bob-btn-red absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full p-0"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>
            <p className="bob-font bob-outline-text relative z-10 text-lg font-black uppercase text-[#FFE654]">
              {t('shop_chest_opened')}
            </p>
            <div className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-[#101E42] bg-gradient-to-b ${droppedStyle.bg}`}>
              <img
                src={droppedDef.icon}
                alt={t(droppedDef.nameKey)}
                style={droppedDef.tintFilter ? { filter: droppedDef.tintFilter } : undefined}
                className="h-24 w-24 object-contain drop-shadow"
              />
            </div>
            <div className="relative z-10">
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${droppedStyle.badge}`}>
                {t(droppedStyle.labelKey)}
              </span>
              <p className="bob-font bob-outline-sm mt-1 text-lg font-black text-white">{t(droppedDef.nameKey)}</p>
              <p className="text-xs font-extrabold text-amber-200">
                {t('stat_atk', { n: droppedDef.baseAtk })} · {t('stat_hp', { n: droppedDef.baseHp })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenedItem(null)}
              className="bob-btn bob-btn-yellow relative z-10 h-11 w-full text-sm uppercase"
            >
              {t('ok')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
