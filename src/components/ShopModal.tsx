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
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#2C1D48]">{profile.coins}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#B45309]">{profile.stars}</span>
          </div>
          <div className="playrix-card-inset flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-rose-600">{profile.lives}/5</span>
          </div>
        </div>

        {/* Glossy Tab Switcher */}
        <div className="grid grid-cols-2 gap-2">
          <GameButton
            type="button"
            variant={tab === 'coins' ? 'amber' : 'blue'}
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('coins');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-black ${
              tab === 'coins' ? '' : 'opacity-65'
            }`}
          >
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span>За монеты</span>
          </GameButton>

          <GameButton
            type="button"
            variant={tab === 'stars' ? 'violet' : 'blue'}
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('stars');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1 rounded-2xl py-2 text-xs font-black ${
              tab === 'stars' ? '' : 'opacity-65'
            }`}
          >
            <span>⭐ Telegram Stars</span>
          </GameButton>
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-center text-xs font-extrabold ${
              feedback.type === 'ok'
                ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                : 'border-rose-300 bg-rose-100 text-rose-800'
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
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E2CFA9] bg-[#F5E8CE]">
                    <img
                      src={item.icon}
                      alt={item.title}
                      className="h-9 w-9 object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-xs font-black text-[#2C1D48]">
                        {item.title}
                      </h3>
                      {item.badge && (
                        <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#3B1C03]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[10px] font-semibold leading-snug text-[#6E5C8A]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <GameButton
                  type="button"
                  disabled={Boolean(busyId)}
                  variant={isStars ? 'violet' : 'amber'}
                  onClick={() => void handleBuy(item)}
                  className="flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-black disabled:opacity-60"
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
            <p className="playrix-card-inset rounded-2xl p-2.5 text-center text-[10px] font-bold leading-relaxed text-[#6E5C8A]">
              Оплата в Telegram Stars открывается в приложении Telegram и мгновенно зачисляет награды в облачный профиль.
            </p>
          )}
        </div>
      </div>
    </GameModalFrame>
  );
};
