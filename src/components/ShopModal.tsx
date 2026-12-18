import React, { useState } from 'react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
import { SHOP_ITEMS, type ShopItem } from '../data/shop';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';

interface ShopModalProps {
  initialTab?: 'coins' | 'stars';
  onClose: () => void;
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
    <GameModalFrame title="Магазин STAR NEST" onClose={onClose}>
      <div className="space-y-3">
        {/* Current Balances Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2.5">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-white">{profile.coins}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2.5">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-amber-200">{profile.stars}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2.5">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-rose-300">{profile.lives}/5</span>
          </div>
        </div>

        {/* Sleek Glass Segmented Switcher */}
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

        {/* Shop Cards */}
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';

            return (
              <div
                key={item.id}
                className="playrix-card-inset flex items-center justify-between gap-2.5 rounded-2xl p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                    <img
                      src={item.icon}
                      alt={item.title}
                      className="h-9 w-9 object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-xs font-bold text-white">
                        {item.title}
                      </h3>
                      {item.badge && (
                        <span className="rounded-full bg-violet-500/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-violet-200 ring-1 ring-violet-300/30">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[10.5px] font-medium leading-snug text-violet-200/70">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <GameButton
                  type="button"
                  disabled={Boolean(busyId)}
                  variant={isStars ? 'violet' : 'amber'}
                  onClick={() => void handleBuy(item)}
                  className="flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-60"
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

          {tab === 'stars' && !isTelegram && (
            <p className="playrix-card-inset rounded-2xl p-2.5 text-center text-[10.5px] font-medium leading-relaxed text-violet-200/75">
              Оплата в Telegram Stars открывается в приложении Telegram и мгновенно зачисляет награды в облачный профиль.
            </p>
          )}
        </div>
      </div>
    </GameModalFrame>
  );
};
