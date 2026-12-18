import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
import { SHOP_ITEMS, type ShopItem } from '../data/shop';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';

interface ShopModalProps {
  initialTab?: 'coins' | 'stars';
  onClose: () => void;
}

function getRewardChips(item: ShopItem): string[] {
  const chips: string[] = [];
  if (item.rewards.coins) chips.push(`+${item.rewards.coins} монет`);
  if (item.rewards.stars) chips.push(`+${item.rewards.stars} ★`);
  if (item.rewards.refillLives) chips.push('5/5 жизней');
  if (item.rewards.hammer) chips.push(`+${item.rewards.hammer} молоток`);
  if (item.rewards.glove) chips.push(`+${item.rewards.glove} перчатка`);
  if (item.rewards.shuffle) chips.push(`+${item.rewards.shuffle} микс`);
  return chips;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  initialTab = 'coins',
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
  const featuredId = tab === 'stars' ? 'stars_chest' : 'pack_mechanic';
  const featuredItem =
    visibleItems.find((it) => it.id === featuredId) ?? visibleItems[0];
  const gridItems = visibleItems.filter((it) => it.id !== featuredItem?.id);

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
      title="Магазин STAR NEST"
      subtitle="Бустеры, жизни и наборы за Telegram Stars"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Sleek Balance Pills */}
        <div className="grid grid-cols-3 gap-2">
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-white">{profile.coins}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-amber-200">{profile.stars}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-rose-300">{profile.lives}/5</span>
          </div>
        </div>

        {/* Glass Segmented Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('coins');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
              tab === 'coins'
                ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                : 'text-violet-200/70 hover:text-white'
            }`}
          >
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span>За монеты</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('stars');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition-all ${
              tab === 'stars'
                ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                : 'text-violet-200/70 hover:text-white'
            }`}
          >
            <span>⭐ Telegram Stars</span>
          </button>
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-center text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Hero Featured Showcase Card */}
        {featuredItem && (
          <div className="relative overflow-hidden rounded-[24px] border border-violet-300/30 bg-gradient-to-br from-[#372172]/90 via-[#22164D]/92 to-[#14204A]/92 p-4 shadow-[0_18px_40px_-14px_rgba(124,58,237,0.55)]">
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-violet-500/35 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-cyan-400/20 blur-3xl" />

            <div className="relative flex items-center gap-3.5">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[22px] border border-white/15 bg-white/5 shadow-inner">
                <div className="pointer-events-none absolute inset-1 rounded-full bg-violet-400/25 blur-md" />
                <img
                  src={featuredItem.icon}
                  alt={featuredItem.title}
                  className="hero-podium-float relative h-16 w-16 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-bold uppercase text-amber-200 ring-1 ring-amber-300/40">
                    <Sparkles className="h-2.5 w-2.5" />
                    {featuredItem.badge || 'Хит'}
                  </span>
                </div>
                <h3 className="text-[15px] font-bold leading-tight text-white">
                  {featuredItem.title}
                </h3>
                <p className="text-[10.5px] font-medium leading-snug text-violet-100/75">
                  {featuredItem.subtitle}
                </p>
              </div>
            </div>

            <div className="relative mt-3 flex flex-wrap gap-1.5">
              {getRewardChips(featuredItem).map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-white/12 bg-white/8 px-2 py-0.5 text-[9.5px] font-semibold text-violet-100"
                >
                  {chip}
                </span>
              ))}
            </div>

            <GameButton
              type="button"
              disabled={Boolean(busyId)}
              variant={featuredItem.currency === 'stars' ? 'violet' : 'amber'}
              onClick={() => void handleBuy(featuredItem)}
              className="relative mt-3 flex h-11 w-full items-center justify-center gap-1.5 text-xs font-bold disabled:opacity-60"
            >
              {busyId === featuredItem.id ? (
                <span>Обработка...</span>
              ) : featuredItem.currency === 'stars' ? (
                <span>Купить за {featuredItem.priceStars} ⭐</span>
              ) : (
                <>
                  <span>Купить за {featuredItem.priceCoins}</span>
                  <img
                    src="/assets/ui/icon_coin.png"
                    alt="М"
                    className="h-4 w-4 object-contain"
                  />
                </>
              )}
            </GameButton>
          </div>
        )}

        {/* 2-Column Showcase Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {gridItems.map((item) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';

            return (
              <div
                key={item.id}
                className="playrix-card-inset relative flex flex-col justify-between gap-2.5 overflow-hidden rounded-[22px] p-3 text-center"
              >
                {item.badge && (
                  <span className="absolute right-2 top-2 rounded-full bg-violet-500/30 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-violet-100 ring-1 ring-violet-300/35">
                    {item.badge}
                  </span>
                )}

                <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                  <div
                    className={`pointer-events-none absolute inset-1 rounded-full blur-lg ${
                      isStars ? 'bg-violet-500/40' : 'bg-amber-400/25'
                    }`}
                  />
                  <img
                    src={item.icon}
                    alt={item.title}
                    className="relative h-14 w-14 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
                  />
                </div>

                <div className="space-y-1">
                  <h4 className="line-clamp-1 text-xs font-bold text-white">
                    {item.title}
                  </h4>
                  <p className="line-clamp-2 text-[9.5px] font-medium leading-snug text-violet-200/70">
                    {item.subtitle}
                  </p>
                </div>

                <GameButton
                  type="button"
                  disabled={Boolean(busyId)}
                  variant={isStars ? 'violet' : 'amber'}
                  onClick={() => void handleBuy(item)}
                  className="flex h-9 w-full items-center justify-center gap-1 rounded-xl text-[11px] font-bold disabled:opacity-60"
                >
                  {isBusy ? (
                    <span>...</span>
                  ) : isStars ? (
                    <span>{item.priceStars} ⭐</span>
                  ) : (
                    <>
                      <span>{item.priceCoins}</span>
                      <img
                        src="/assets/ui/icon_coin.png"
                        alt="М"
                        className="h-3.5 w-3.5 object-contain"
                      />
                    </>
                  )}
                </GameButton>
              </div>
            );
          })}
        </div>

        {tab === 'stars' && !isTelegram && (
          <p className="playrix-card-inset rounded-2xl p-2.5 text-center text-[10px] font-medium leading-relaxed text-violet-200/75">
            Оплата в Telegram Stars открывается в приложении Telegram и мгновенно зачисляет награды в облачный профиль.
          </p>
        )}
      </div>
    </GameModalFrame>
  );
};
