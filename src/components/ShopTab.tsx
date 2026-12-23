import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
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
        paddingTop: 'calc(var(--app-safe-top) + 46px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 74px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0E69B8] via-[#1B4EA3] to-[#0D2E6B] no-scrollbar"
    >
      {/* Striped Carnival Awnings + Bunting Header (matching input_file_14.png) */}
      <div className="pointer-events-none sticky top-0 z-10 flex w-full">
        <div className="bob-awning-left h-5 flex-1 rounded-br-2xl" />
        <div className="bob-awning-right h-5 flex-1 rounded-bl-2xl" />
      </div>

      <div className="mx-auto max-w-[468px] space-y-2.5 px-2.5 pt-2">
        {/* Neon Magenta-Purple Plaque */}
        <div className="mx-auto w-fit rounded-full border-[3px] border-[#101E42] bg-gradient-to-r from-[#9333EA] via-[#EC4899] to-[#9333EA] px-5 py-1.5 shadow-[0_4px_0_#101E42,0_0_18px_rgba(236,72,153,0.55)]">
          <h2 className="bob-font bob-outline-sm text-center text-sm font-black uppercase tracking-wide text-white">
            {t('shop_market_title')}
          </h2>
        </div>

        {/* Daily Lucky Wheel Banner */}
        <button
          type="button"
          onClick={openWheelModal}
          className="bob-panel flex w-full items-center justify-between gap-2 bg-gradient-to-r from-[#FDE047] via-[#F97316] to-[#EC4899] px-3 py-2 active:scale-[0.98]"
        >
          <div className="flex items-center gap-2.5">
            <img src="/assets/bob/ui/medal_star.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
            <div className="text-left leading-tight">
              <p className="bob-font bob-outline-sm flex items-center gap-1 text-sm font-black uppercase text-white">
                <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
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

        {/* LUCKY CHESTS (3) */}
        <section className="space-y-1.5">
          <div className="flex items-center gap-2 px-1">
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
            <p className="bob-font bob-outline-sm text-xs font-black uppercase text-[#FFE654]">
              {t('shop_chests')}
            </p>
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { tier: 'common', titleKey: 'shop_chest_common', rarityKey: 'rarity_common', icon: '/assets/bob/extras/chest_common.png', bg: 'from-slate-200 via-slate-300 to-slate-500', price: t('shop_buy_coins', { n: '5,000' }), btn: 'bob-btn-green', glow: '' },
              { tier: 'rare', titleKey: 'shop_chest_rare', rarityKey: 'rarity_rare', icon: '/assets/bob/extras/chest_rare.png', bg: 'from-sky-300 via-sky-500 to-blue-700', price: t('shop_buy_gems', { n: 120 }), btn: 'bob-btn-green', glow: '' },
              { tier: 'legendary', titleKey: 'shop_chest_legendary', rarityKey: 'rarity_legendary', icon: '/assets/bob/extras/chest_legendary.png', bg: 'from-yellow-200 via-amber-400 to-orange-500', price: t('shop_buy_gems', { n: 320 }), btn: 'bob-btn-gold', glow: 'shadow-[0_0_20px_rgba(250,204,21,0.75)] ring-2 ring-[#FEF08A]' },
            ] as const).map((c) => (
              <div
                key={c.tier}
                className={`bob-panel relative flex flex-col items-center justify-between bg-gradient-to-b p-2 text-center ${c.bg} ${c.glow}`}
              >
                {c.tier === 'legendary' && (
                  <img src="/assets/bob/ui/medal_star.png" alt="" className="absolute -right-2 -top-2 h-7 w-7 object-contain drop-shadow" />
                )}
                <span className="bob-outline-sm text-[8.5px] font-black uppercase leading-tight text-white">
                  {t(c.titleKey)}
                </span>
                <img src={c.icon} alt="" className="my-1.5 h-[68px] w-[68px] object-contain drop-shadow" />
                <span className="mb-1 rounded-full bg-[#101E42]/20 px-2 py-[1px] text-[7.5px] font-black uppercase text-[#101E42]">
                  {t(c.rarityKey)}
                </span>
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

        {/* DIAMOND PACKS (3 — unique generated cartoon sprites!) */}
        <section className="space-y-1.5">
          <div className="flex items-center gap-2 px-1">
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
            <p className="bob-font bob-outline-sm text-xs font-black uppercase text-[#FFE654]">
              {t('shop_gems')}
            </p>
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 's', titleKey: 'shop_gem_s', subKey: 'shop_pack_s_sub', amt: 100, icon: '/assets/bob/shop/gems_handful.png', bg: 'from-sky-300 to-cyan-600' },
              { id: 'm', titleKey: 'shop_gem_m', subKey: 'shop_pack_m_sub', amt: 300, icon: '/assets/bob/shop/gems_sack.png', badgeKey: 'shop_badge_hot', bg: 'from-fuchsia-300 to-purple-700' },
              { id: 'l', titleKey: 'shop_gem_l', subKey: 'shop_pack_l_sub', amt: 750, icon: '/assets/bob/shop/gems_vault.png', badgeKey: 'shop_badge_best', bg: 'from-purple-400 to-pink-600' },
            ] as Array<{ id: string; titleKey: string; subKey: string; amt: number; icon: string; badgeKey?: string; bg: string }>).map((p) => (
              <div
                key={p.id}
                className={`bob-panel relative flex flex-col items-center justify-between bg-gradient-to-b p-2 text-center ${p.bg}`}
              >
                {p.badgeKey && (
                  <span className="absolute -top-2 z-10 whitespace-nowrap rounded-full border-2 border-[#101E42] bg-[#EF4444] px-1.5 py-[1px] text-[6.5px] font-black text-white shadow">
                    {t(p.badgeKey)}
                  </span>
                )}
                <span className="bob-outline-sm text-[8.5px] font-black uppercase leading-tight text-white">
                  {t(p.titleKey)}
                </span>
                <img src={p.icon} alt="" className="my-1 h-[64px] w-[64px] object-contain drop-shadow" />
                <span className="bob-outline-sm mb-1 text-[8.5px] font-black text-cyan-100">{t(p.subKey)}</span>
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

        {/* ENERGY REFILLS (2 — unique generated cartoon sprites!) */}
        <section className="space-y-1.5 pb-2">
          <div className="flex items-center gap-2 px-1">
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
            <p className="bob-font bob-outline-sm text-xs font-black uppercase text-[#FFE654]">
              {t('shop_energy')}
            </p>
            <div className="h-[2px] flex-1 rounded-full bg-white/40" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bob-panel flex flex-col items-center bg-gradient-to-b from-[#38BDF8] to-[#0369A1] p-2.5 text-center">
              <span className="text-[8px] font-black uppercase text-cyan-100">{t('shop_energy_25_sub')}</span>
              <img src="/assets/bob/shop/energy_can.png" alt="" className="my-1 h-[68px] w-[68px] object-contain drop-shadow" />
              <p className="bob-font bob-outline-sm text-xs font-black text-white">{t('shop_energy_25')}</p>
              <button
                type="button"
                onClick={() => buyEnergyRefill('25')}
                className="bob-btn bob-btn-green mt-2 w-full py-1.5 text-[10px] uppercase"
              >
                {t('shop_buy_gems', { n: 20 })}
              </button>
            </div>
            <div className="bob-panel flex flex-col items-center bg-gradient-to-b from-[#C084FC] to-[#6B21A8] p-2.5 text-center">
              <span className="text-[8px] font-black uppercase text-purple-100">{t('shop_energy_full_sub')}</span>
              <img src="/assets/bob/shop/energy_battery.png" alt="" className="my-1 h-[68px] w-[68px] object-contain drop-shadow" />
              <p className="bob-font bob-outline-sm text-xs font-black text-white">{t('shop_energy_full')}</p>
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
              className="absolute right-2 top-2 z-20 h-9 w-9 active:scale-90"
            >
              <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain drop-shadow" />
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
              <span className={`inline-block rounded-full border border-[#101E42] px-2.5 py-0.5 text-[10px] font-black uppercase ${droppedStyle.badge}`}>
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
              className="bob-btn bob-btn-yellow bob-chamfer relative z-10 h-11 w-full text-sm uppercase"
            >
              {t('ok')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
