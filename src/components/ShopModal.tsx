import React, { useState } from 'react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useRpg } from '../context/RpgContext';
import { SHOP_ITEMS, type ShopItem } from '../data/shop';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';

interface ShopModalProps {
  initialTab?: 'coins' | 'stars';
  onClose: () => void;
}

function buildRewardChips(item: ShopItem): Array<{ icon: string; label: string }> {
  const chips: Array<{ icon: string; label: string }> = [];
  if (item.rewards.coins) {
    chips.push({ icon: '/assets/ui/icon_coin.png', label: item.rewards.coins.toLocaleString('ru-RU') });
  }
  if (item.rewards.stars) {
    chips.push({ icon: '/assets/ui/icon_gem.png', label: `+${item.rewards.stars.toLocaleString('ru-RU')}` });
  }
  if (item.rewards.refillLives) {
    chips.push({ icon: '/assets/ui/icon_heart.png', label: '5/5' });
  }
  return chips;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  initialTab = 'stars',
  onClose,
}) => {
  const { profile, isTelegram, buyShopItem } = useRpg();
  const [tab, setTab] = useState<'coins' | 'stars'>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visibleItems = SHOP_ITEMS.filter((item) => item.currency === tab);
  const featuredItem = visibleItems.find((i) => i.featured) ?? null;
  const gridItems = visibleItems.filter((i) => !i.featured);

  const handleBuy = async (item: ShopItem) => {
    if (busyId) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    hapticImpact('light', profile.settings_json.haptics);
    setBusyId(item.id);
    setFeedback(null);
    const res = await buyShopItem(item.id);
    setBusyId(null);

    if (res.ok) {
      soundEngine.play('renovate');
      setFeedback({ type: 'ok', text: res.message || `${item.title} получен!` });
    } else {
      soundEngine.play('invalid');
      setFeedback({ type: 'err', text: res.error || 'Не удалось выполнить покупку' });
    }
  };

  return (
    <GameModalFrame
      title="ЗВЁЗДНЫЙ МАГАЗИН"
      subtitle="Кристаллы для рулетки, золото и энергия"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_coin.png" alt="Золото" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-white">{profile.coins.toLocaleString('ru-RU')}</span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_gem.png" alt="Кристаллы" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-[#5CE7FF]">{profile.stars.toLocaleString('ru-RU')}</span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_heart.png" alt="Энергия" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-rose-200">{profile.lives}/5</span>
          </div>
        </div>

        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('stars');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'stars' ? 'sn-tab-blue' : 'text-[#B6C8EA]/75'
            }`}
          >
            <img src="/assets/ui/icon_star.png" alt="Stars" className="h-4 w-4 object-contain" />
            <span>Telegram Stars</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('coins');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'coins' ? 'sn-tab-gold' : 'text-[#B6C8EA]/75'
            }`}
          >
            <img src="/assets/ui/icon_coin.png" alt="Золото" className="h-4 w-4 object-contain" />
            <span>За золото</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-center text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-emerald-300/55 bg-emerald-500/20 text-emerald-100'
                : 'border-rose-300/55 bg-rose-500/20 text-rose-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {featuredItem && (() => {
          const isBusy = busyId === featuredItem.id;
          const isStars = featuredItem.currency === 'stars';
          const chips = buildRewardChips(featuredItem);
          return (
            <div className="relative overflow-hidden rounded-[22px] border-2 border-[#E5B95C] bg-gradient-to-br from-[#3C226B]/95 via-[#172858]/95 to-[#0D4963]/95 p-3 shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="rounded-full bg-gradient-to-r from-[#E5B95C] to-[#F59E0B] px-2.5 py-0.5 text-[9px] font-black uppercase text-[#261202]">
                  {featuredItem.badge}
                </span>
                {featuredItem.oldPriceLabel && (
                  <span className="text-[10px] font-bold text-[#B6C8EA]/75 line-through">
                    {featuredItem.oldPriceLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <img src={featuredItem.icon} alt={featuredItem.title} className="hero-podium-float h-16 w-16 shrink-0 object-contain" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h4 className="text-sm font-black uppercase text-[#FFF0B3]">{featuredItem.title}</h4>
                  <p className="text-[10px] font-semibold text-[#D6E4FF]">{featuredItem.subtitle}</p>
                  <div className="flex flex-wrap gap-1">
                    {chips.map((ch, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 rounded-full border border-[#5CE7FF]/40 bg-[#090D21]/75 px-1.5 py-0.5 text-[9.5px] font-black text-white">
                        <img src={ch.icon} alt="" className="h-3 w-3 object-contain" />
                        {ch.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => void handleBuy(featuredItem)}
                className="sn-btn-gold mt-3 flex h-10 w-full items-center justify-center gap-1.5 text-sm uppercase disabled:opacity-60"
              >
                {isBusy ? '...' : isStars ? `КУПИТЬ ЗА ${featuredItem.priceStars} ⭐` : `${featuredItem.priceCoins?.toLocaleString('ru-RU')} 🪙`}
              </button>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 gap-2.5">
          {gridItems.map((item) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';
            const chips = buildRewardChips(item);
            return (
              <div
                key={item.id}
                className="relative flex flex-col justify-between gap-2 rounded-[20px] border-2 border-[#E5B95C]/80 bg-gradient-to-b from-[#1F3A6E]/92 to-[#0E1838]/96 p-2.5 text-center"
              >
                {item.badge && (
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-[#E5B95C] px-1.5 py-0.5 text-[7.5px] font-black uppercase text-[#261202]">
                    {item.badge}
                  </span>
                )}
                <h4 className="line-clamp-1 pt-0.5 text-[10.5px] font-black uppercase text-[#FFF0B3]">
                  {item.title}
                </h4>
                <img src={item.icon} alt={item.title} className="mx-auto h-12 w-12 object-contain" />
                <div className="flex flex-wrap justify-center gap-1">
                  {chips.map((ch, i) => (
                    <span key={i} className="inline-flex items-center gap-0.5 rounded-full bg-[#090D21]/75 px-1.5 py-[1px] text-[8.5px] font-black text-white">
                      <img src={ch.icon} alt="" className="h-2.5 w-2.5 object-contain" />
                      {ch.label}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => void handleBuy(item)}
                  className="sn-btn-green flex h-9 w-full items-center justify-center gap-1 text-xs uppercase disabled:opacity-60"
                >
                  {isBusy ? '...' : isStars ? `${item.priceStars} ⭐` : `${item.priceCoins} 🪙`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="sn-card-inset flex items-center gap-2.5 rounded-2xl px-3 py-2">
          <img src="/assets/characters/medallion_bron.png" alt="Брон" className="h-11 w-11 shrink-0 object-contain" />
          <p className="text-[9.5px] font-medium leading-snug text-[#B6C8EA]">
            {tab === 'stars' && !isTelegram
              ? 'В приложении Telegram покупки за Stars зачисляются мгновенно!'
              : 'Кристаллы открывают костюмы, эпическую броню и мифические клинки в Звёздной Рулетке!'}
          </p>
        </div>
      </div>
    </GameModalFrame>
  );
};
