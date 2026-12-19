import React, { useState } from 'react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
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
    chips.push({
      icon: '/assets/ui/icon_coin.png',
      label: item.rewards.coins.toLocaleString('ru-RU'),
    });
  }
  if (item.rewards.stars) {
    chips.push({
      icon: '/assets/ui/icon_star.png',
      label: `+${item.rewards.stars}★`,
    });
  }
  if (item.rewards.refillLives) {
    chips.push({
      icon: '/assets/ui/icon_heart.png',
      label: '5/5',
    });
  }
  if (item.rewards.hammer) {
    chips.push({
      icon: '/assets/ui/icon_hammer.png',
      label: `×${item.rewards.hammer}`,
    });
  }
  if (item.rewards.glove) {
    chips.push({
      icon: '/assets/ui/icon_glove.png',
      label: `×${item.rewards.glove}`,
    });
  }
  if (item.rewards.shuffle) {
    chips.push({
      icon: '/assets/ui/icon_shuffle.png',
      label: `×${item.rewards.shuffle}`,
    });
  }
  return chips;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  initialTab = 'stars',
  onClose,
}) => {
  const { profile, isTelegram, buyShopItem } = useGame();
  const [tab, setTab] = useState<'coins' | 'stars'>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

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
      setFeedback({
        type: 'err',
        text: res.error || 'Не удалось выполнить покупку',
      });
    }
  };

  return (
    <GameModalFrame
      title="ЗВЁЗДНЫЙ МАГАЗИН"
      subtitle="Выгодные наборы, бустеры и VIP-сундуки"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Luxury Resource Pills */}
        <div className="grid grid-cols-3 gap-2">
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-white">
              {profile.coins.toLocaleString('ru-RU')}
            </span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-[#FFF0B3]">{profile.stars}</span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-rose-200">{profile.lives}/5</span>
          </div>
        </div>

        {/* Ornate Tab Switcher */}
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
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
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
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span>За монеты</span>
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

        {/* Featured Hero Bundle Banner */}
        {featuredItem && (() => {
          const isBusy = busyId === featuredItem.id;
          const isStars = featuredItem.currency === 'stars';
          const chips = buildRewardChips(featuredItem);
          return (
            <div className="relative overflow-hidden rounded-[22px] border-2 border-[#E5B95C] bg-gradient-to-br from-[#3C226B]/95 via-[#172858]/95 to-[#0D4963]/95 p-3 shadow-[0_12px_28px_rgba(0,0,0,0.6),0_0_24px_rgba(92,231,255,0.22),inset_0_1px_0_rgba(255,240,179,0.55)]">
              <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#5CE7FF]/20 blur-2xl" />
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="rounded-full border border-[#FFF0B3] bg-gradient-to-r from-[#E5B95C] to-[#F59E0B] px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#261202] shadow">
                  {featuredItem.badge || 'ПРЕДЛОЖЕНИЕ ДНЯ'}
                </span>
                {featuredItem.oldPriceLabel && (
                  <span className="text-[10px] font-bold text-[#B6C8EA]/75 line-through">
                    {featuredItem.oldPriceLabel}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-amber-300/25 blur-md" />
                  <img
                    src={featuredItem.icon}
                    alt={featuredItem.title}
                    className="hero-podium-float relative h-16 w-16 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h4 className="text-sm font-black uppercase tracking-tight text-[#FFF0B3]">
                    {featuredItem.title}
                  </h4>
                  <p className="text-[10px] font-semibold leading-snug text-[#D6E4FF]">
                    {featuredItem.subtitle}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {chips.map((ch, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full border border-[#5CE7FF]/40 bg-[#090D21]/75 px-1.5 py-0.5 text-[9.5px] font-black text-white"
                      >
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
                {isBusy ? (
                  <span>...</span>
                ) : isStars ? (
                  <span>ЗАБРАТЬ ЗА {featuredItem.priceStars} ⭐</span>
                ) : (
                  <>
                    <span>КУПИТЬ ЗА {featuredItem.priceCoins?.toLocaleString('ru-RU')}</span>
                    <img src="/assets/ui/icon_coin.png" alt="М" className="h-4 w-4 object-contain" />
                  </>
                )}
              </button>
            </div>
          );
        })()}

        {/* 2-Column Premium Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {gridItems.map((item, idx) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';
            const chips = buildRewardChips(item);
            const cardBg =
              idx % 2 === 0
                ? 'from-[#1F3A6E]/92 via-[#15264E]/94 to-[#0E1838]/96'
                : 'from-[#3E2468]/92 via-[#281A52]/94 to-[#12163A]/96';

            return (
              <div
                key={item.id}
                className={`relative flex flex-col justify-between gap-2 overflow-hidden rounded-[20px] border-2 border-[#E5B95C]/85 bg-gradient-to-b ${cardBg} p-2.5 text-center shadow-[0_8px_20px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,240,179,0.3)]`}
              >
                {item.badge && (
                  <span className="absolute right-1.5 top-1.5 z-10 rounded-full border border-[#FFF0B3] bg-gradient-to-b from-[#FFE684] to-[#C98012] px-1.5 py-0.5 text-[7.5px] font-black uppercase text-[#3A1E02] shadow">
                    {item.badge}
                  </span>
                )}

                <h4 className="line-clamp-1 pt-0.5 text-[10.5px] font-black uppercase tracking-tight text-[#FFF0B3]">
                  {item.title}
                </h4>

                <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-[#5CE7FF]/18 blur-md" />
                  <img
                    src={item.icon}
                    alt={item.title}
                    className="relative h-12 w-12 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
                  />
                </div>

                {/* Reward Chips */}
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {chips.slice(0, 4).map((ch, cIdx) => (
                    <span
                      key={cIdx}
                      className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-[#090D21]/70 px-1.5 py-[1px] text-[8.5px] font-black text-white"
                    >
                      <img src={ch.icon} alt="" className="h-2.5 w-2.5 object-contain" />
                      {ch.label}
                    </span>
                  ))}
                  {chips.length > 4 && (
                    <span className="rounded-full bg-[#5CE7FF]/20 px-1.5 py-[1px] text-[8px] font-black text-[#5CE7FF]">
                      +{chips.length - 4}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  {item.oldPriceLabel && (
                    <p className="text-[9px] font-bold text-[#B6C8EA]/65 line-through">
                      {item.oldPriceLabel}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => void handleBuy(item)}
                    className="sn-btn-green flex h-9 w-full items-center justify-center gap-1 text-xs uppercase disabled:opacity-60"
                  >
                    {isBusy ? (
                      <span>...</span>
                    ) : isStars ? (
                      <span>{item.priceStars} ⭐</span>
                    ) : (
                      <>
                        <span>{item.priceCoins?.toLocaleString('ru-RU')}</span>
                        <img src="/assets/ui/icon_coin.png" alt="М" className="h-3.5 w-3.5 object-contain" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bron's Tip Footer using New RU Pro Medallion */}
        <div className="sn-card-inset relative flex items-center gap-3 overflow-hidden rounded-2xl px-3 py-2">
          <img
            src="/assets/characters/medallion_bron.png"
            alt="Брон"
            className="h-12 w-12 shrink-0 object-contain drop-shadow"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black text-[#FFF0B3]">
              Совет Брона
            </p>
            <p className="text-[9.5px] font-medium leading-snug text-[#B6C8EA]">
              {tab === 'stars' && !isTelegram
                ? 'В приложении Telegram покупки за Stars зачисляются мгновенно!'
                : 'Перед боссами 40, 50, 60, 70 и 80 уровней держи запас молотков и перчаток!'}
            </p>
          </div>
        </div>
      </div>
    </GameModalFrame>
  );
};
