import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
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
      setFeedback({ type: 'err', text: res.error || 'Не удалось выполнить покупку' });
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3.5 pt-8 backdrop-blur-md">
      <div className="game-panel relative flex max-h-[86dvh] w-full max-w-[420px] flex-col rounded-[32px] px-4 pb-4 pt-7">
        {/* Top Overlapping Sculpted Ribbon */}
        <div className="pointer-events-none absolute inset-x-0 -top-5 flex justify-center">
          <div className="game-ribbon text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>Магазин STAR NEST</span>
          </div>
        </div>

        {/* Glossy Ruby Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть магазин"
          className="game-close-btn absolute -right-2 -top-2 z-20"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {/* Current Balances Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="game-stat-tile flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-white">{profile.coins}</span>
          </div>
          <div className="game-stat-tile flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#F6D28B]">{profile.stars}</span>
          </div>
          <div className="game-stat-tile flex items-center justify-center gap-1.5 rounded-2xl py-2">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-rose-200">{profile.lives}/5</span>
          </div>
        </div>

        {/* Currency Switcher Tabs */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-black/45 p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('coins');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all ${
              tab === 'coins'
                ? 'game-btn-gold'
                : 'text-white/75 hover:text-white'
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
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all ${
              tab === 'stars'
                ? 'game-btn-violet'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <span>⭐ Telegram Stars</span>
          </button>
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`mt-2.5 rounded-2xl border px-3 py-2 text-center text-xs font-extrabold ${
              feedback.type === 'ok'
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Shop Cards */}
        <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-0.5 no-scrollbar">
          {visibleItems.map((item) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';

            return (
              <div
                key={item.id}
                className="game-stat-tile flex items-center justify-between gap-2.5 rounded-2xl p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#F6D28B]/35 bg-black/40">
                    <img
                      src={item.icon}
                      alt={item.title}
                      className="h-9 w-9 object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-xs font-black text-white">
                        {item.title}
                      </h3>
                      {item.badge && (
                        <span className="rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#241202]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/75">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => void handleBuy(item)}
                  className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-black disabled:opacity-60 ${
                    isStars ? 'game-btn-violet' : 'game-btn-gold'
                  }`}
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
                </button>
              </div>
            );
          })}

          {tab === 'stars' && !isTelegram && (
            <p className="rounded-2xl border border-white/10 bg-black/35 p-2.5 text-center text-[10px] leading-relaxed text-white/70">
              Оплата в Telegram Stars открывается в официальном приложении Telegram и мгновенно зачисляет награды в облачный профиль.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
