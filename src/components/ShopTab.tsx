import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SpriteButton } from './SpriteButton';
import { useBobGame } from '../context/BobGameContext';
import { getEquipmentDef, RARITY_STYLE } from '../data/bobData';
import type { ChestTier, OwnedEquipment } from '../types/bobGame';

const CHEST_OPEN_IMG: Record<ChestTier, string> = {
  common: '/assets/bob/ult/chests/chest_common_open.png',
  rare: '/assets/bob/ult/chests/chest_rare_open.png',
  legendary: '/assets/bob/ult/chests/chest_legendary_open.png',
};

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
  const [openedState, setOpenedState] = useState<{ item: OwnedEquipment; tier: ChestTier } | null>(null);

  const handleOpenChest = (tier: ChestTier) => {
    const dropped = buyChest(tier);
    if (dropped) setOpenedState({ item: dropped, tier });
  };

  const droppedDef = openedState ? getEquipmentDef(openedState.item.itemId) : undefined;
  const droppedStyle = droppedDef ? RARITY_STYLE[droppedDef.rarity] : undefined;

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 66px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 128px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0E69B8] via-[#1B4EA3] to-[#0D2E6B] no-scrollbar"
    >
      <div className="pointer-events-none sticky top-0 z-10 flex w-full">
        <div className="bob-awning-left h-5 flex-1 rounded-br-2xl" />
        <div className="bob-awning-right h-5 flex-1 rounded-bl-2xl" />
      </div>

      <div className="mx-auto max-w-[468px] space-y-2.5 px-2.5 pt-2">
        {/* Title in Studio Gold Banner (#39) */}
        <div className="relative mx-auto flex h-[48px] max-w-[360px] items-center justify-center">
          <img src="/assets/bob/ult/chrome/banner_gold.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <h2 className="bob-font relative z-10 text-sm font-black uppercase text-[#3D1C02]">
            {t('shop_market_title')}
          </h2>
        </div>

        {/* Daily Lucky Wheel Banner */}
        <div
          onClick={openWheelModal}
          className="bob-panel flex w-full cursor-pointer items-center justify-between gap-2 bg-gradient-to-r from-[#FDE047] via-[#F97316] to-[#EC4899] px-3 py-2 active:scale-[0.98]"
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
          <SpriteButton variant="green" onClick={openWheelModal} className="h-8 px-3 text-[10px] uppercase">
            {t('slot_spin')}
          </SpriteButton>
        </div>

        {/* LUCKY CHESTS (3 Studio PNG card frames + closed chest sprites #29) */}
        <section className="space-y-1.5">
          <div className="relative flex h-8 items-center justify-center">
            <img src="/assets/bob/ult/chrome/bar_cyan.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
            <p className="bob-font relative z-10 text-xs font-black uppercase text-[#0E3675]">{t('shop_chests')}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { tier: 'common', titleKey: 'shop_chest_common', rarityKey: 'rarity_common', icon: '/assets/bob/ult/chests/chest_common_closed.png', card: '/assets/bob/ult/chrome/card_blue.png', price: t('shop_buy_coins', { n: '5,000' }), btn: 'green' as const },
              { tier: 'rare', titleKey: 'shop_chest_rare', rarityKey: 'rarity_rare', icon: '/assets/bob/ult/chests/chest_rare_closed.png', card: '/assets/bob/ult/chrome/card_purple.png', price: t('shop_buy_gems', { n: 120 }), btn: 'blue' as const },
              { tier: 'legendary', titleKey: 'shop_chest_legendary', rarityKey: 'rarity_legendary', icon: '/assets/bob/ult/chests/chest_legendary_closed.png', card: '/assets/bob/ult/chrome/card_gold.png', price: t('shop_buy_gems', { n: 320 }), btn: 'gold' as const },
            ] as const).map((c) => (
              <div key={c.tier} className={`relative flex min-h-[192px] flex-col items-center justify-between px-4 py-5 text-center ${c.tier === 'legendary' ? 'drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]' : ''}`}>
                <img src={c.card} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
                {c.tier === 'legendary' && (
                  <img src="/assets/bob/ui/medal_star.png" alt="" className="absolute -right-2 -top-2 z-20 h-7 w-7 object-contain drop-shadow" />
                )}
                <span className="bob-font relative z-10 text-[7.5px] font-black uppercase leading-tight text-[#101E42]">
                  {t(c.titleKey)}
                </span>
                <img src={c.icon} alt="" className="relative z-10 h-[56px] w-[56px] object-contain drop-shadow" />
                <span className="relative z-10 rounded-full bg-[#101E42]/15 px-1.5 py-[1px] text-[7px] font-black uppercase text-[#101E42]">
                  {t(c.rarityKey)}
                </span>
                <SpriteButton variant={c.btn} onClick={() => handleOpenChest(c.tier)} className="z-10 h-7 w-full text-[7.5px] uppercase">
                  {c.price}
                </SpriteButton>
              </div>
            ))}
          </div>
        </section>

        {/* DIAMOND PACKS */}
        <section className="space-y-1.5">
          <div className="relative flex h-8 items-center justify-center">
            <img src="/assets/bob/ult/chrome/bar_cyan.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
            <p className="bob-font relative z-10 text-xs font-black uppercase text-[#0E3675]">{t('shop_gems')}</p>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {([
              { id: 's', titleKey: 'shop_gem_s', subKey: 'shop_pack_s_sub', amt: 100, icon: '/assets/bob/shop/gems_handful.png', card: '/assets/bob/ult/chrome/card_blue.png' },
              { id: 'm', titleKey: 'shop_gem_m', subKey: 'shop_pack_m_sub', amt: 300, icon: '/assets/bob/shop/gems_sack.png', badgeKey: 'shop_badge_hot', card: '/assets/bob/ult/chrome/card_purple.png' },
              { id: 'l', titleKey: 'shop_gem_l', subKey: 'shop_pack_l_sub', amt: 750, icon: '/assets/bob/shop/gems_vault.png', badgeKey: 'shop_badge_best', card: '/assets/bob/ult/chrome/card_gold.png' },
            ] as Array<{ id: string; titleKey: string; subKey: string; amt: number; icon: string; badgeKey?: string; card: string }>).map((p) => (
              <div key={p.id} className="relative flex min-h-[188px] flex-col items-center justify-between px-4 py-5 text-center">
                <img src={p.card} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
                {p.badgeKey && (
                  <span className="absolute -top-3 z-20 whitespace-nowrap rounded-full border-2 border-[#101E42] bg-[#EF4444] px-1.5 py-[1px] text-[6.5px] font-black text-white shadow">
                    {t(p.badgeKey)}
                  </span>
                )}
                <span className="bob-font relative z-10 text-[7.5px] font-black uppercase leading-tight text-[#101E42]">
                  {t(p.titleKey)}
                </span>
                <img src={p.icon} alt="" className="relative z-10 h-[56px] w-[56px] object-contain drop-shadow" />
                <span className="relative z-10 text-[8px] font-black text-[#0E3675]">{t(p.subKey)}</span>
                <SpriteButton variant="green" onClick={() => buyGemPack(p.amt)} className="z-10 h-7 w-full whitespace-nowrap text-[8.5px] uppercase">
                  {t('shop_pack_btn', { n: p.amt })}
                </SpriteButton>
              </div>
            ))}
          </div>
        </section>

        {/* ENERGY REFILLS */}
        <section className="space-y-1.5 pb-2">
          <div className="relative flex h-8 items-center justify-center">
            <img src="/assets/bob/ult/chrome/bar_cyan.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
            <p className="bob-font relative z-10 text-xs font-black uppercase text-[#0E3675]">{t('shop_energy')}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="relative flex min-h-[188px] flex-col items-center justify-between px-5 py-5 text-center">
              <img src="/assets/bob/ult/chrome/card_blue.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
              <span className="relative z-10 text-[8px] font-black uppercase text-[#0E3675]">{t('shop_energy_25_sub')}</span>
              <img src="/assets/bob/shop/energy_can.png" alt="" className="relative z-10 h-[60px] w-[60px] object-contain drop-shadow" />
              <p className="bob-font relative z-10 text-xs font-black text-[#101E42]">{t('shop_energy_25')}</p>
              <SpriteButton variant="green" onClick={() => buyEnergyRefill('25')} className="z-10 h-8 w-full text-[9.5px] uppercase">
                {t('shop_buy_gems', { n: 20 })}
              </SpriteButton>
            </div>
            <div className="relative flex min-h-[188px] flex-col items-center justify-between px-5 py-5 text-center">
              <img src="/assets/bob/ult/chrome/card_green.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
              <span className="relative z-10 text-[8px] font-black uppercase text-[#065F46]">{t('shop_energy_full_sub')}</span>
              <img src="/assets/bob/shop/energy_battery.png" alt="" className="relative z-10 h-[60px] w-[60px] object-contain drop-shadow" />
              <p className="bob-font relative z-10 text-xs font-black text-[#101E42]">{t('shop_energy_full')}</p>
              <SpriteButton variant="green" onClick={() => buyEnergyRefill('full')} className="z-10 h-8 w-full text-[9.5px] uppercase">
                {t('shop_buy_gems', { n: 50 })}
              </SpriteButton>
            </div>
          </div>
        </section>
      </div>

      {/* Chest Open Reveal Overlay using open chest PNG + modal_frame.png */}
      {openedState && droppedDef && droppedStyle && (
        <div
          onClick={() => setOpenedState(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/84 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative aspect-[760/854] w-full max-w-[336px]"
          >
            <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
            <div className="bob-rays opacity-45" />
            <button
              type="button"
              onClick={() => setOpenedState(null)}
              className="absolute right-0.5 top-2 z-30 h-9 w-9 active:scale-90"
            >
              <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain" />
            </button>
            <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
              <p className="bob-font truncate text-sm font-black uppercase text-[#3D1C02]">
                {t('shop_chest_opened')}
              </p>
            </div>
            <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
              <div className="flex items-center justify-center gap-1">
                <img src={CHEST_OPEN_IMG[openedState.tier]} alt="" className="h-20 w-20 object-contain drop-shadow" />
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <img src={droppedStyle.frameImg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
                  <img src={droppedDef.icon} alt="" className="relative z-10 h-14 w-14 object-contain drop-shadow" />
                </div>
              </div>
              <div>
                <span className={`inline-block rounded-full border border-[#101E42] px-2.5 py-0.5 text-[9.5px] font-black uppercase ${droppedStyle.badge}`}>
                  {t(droppedStyle.labelKey)}
                </span>
                <p className="bob-font bob-outline-sm mt-1 text-base font-black text-white">{t(droppedDef.nameKey)}</p>
                <p className="text-xs font-extrabold text-amber-200">
                  {t('stat_atk', { n: droppedDef.baseAtk })} · {t('stat_hp', { n: droppedDef.baseHp })}
                </p>
              </div>
              <SpriteButton variant="wide_gold" onClick={() => setOpenedState(null)} className="h-11 w-[92%] text-sm uppercase">
                {t('ok')}
              </SpriteButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
