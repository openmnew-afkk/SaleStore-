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
      subtitle="Бустеры, жизни и сундуки за Telegram Stars"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Balance Pills */}
        <div className="grid grid-cols-3 gap-2">
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-white">{profile.coins}</span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-amber-200">{profile.stars}</span>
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
              setTab('coins');
              setFeedback(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-all ${
              tab === 'coins' ? 'sn-btn-gold rounded-xl py-2' : 'text-cyan-100/75'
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
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-all ${
              tab === 'stars' ? 'sn-btn-blue rounded-xl py-2' : 'text-cyan-100/75'
            }`}
          >
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-4 w-4 object-contain" />
            <span>Telegram Stars</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-center text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-emerald-300/50 bg-emerald-500/20 text-emerald-100'
                : 'border-rose-300/50 bg-rose-500/20 text-rose-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* === PHOTO 4 WINDOW 4: 2-Column Gold-Framed Cards with Green Price Buttons === */}
        <div className="grid grid-cols-2 gap-2.5">
          {visibleItems.map((item, idx) => {
            const isBusy = busyId === item.id;
            const isStars = item.currency === 'stars';
            const cardBg =
              idx === 0
                ? 'from-[#2A7291]/92 via-[#1A4A70]/92 to-[#142F52]/95'
                : idx % 2 === 1
                ? 'from-[#6C3F99]/90 via-[#442A73]/92 to-[#211E50]/95'
                : 'from-[#25558C]/90 via-[#1C3764]/92 to-[#122446]/95';

            return (
              <div
                key={item.id}
                className={`relative flex flex-col justify-between gap-2 overflow-hidden rounded-2xl border-2 border-[#E5B95C] bg-gradient-to-b ${cardBg} p-2.5 text-center shadow-[0_6px_18px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,244,196,0.28)]`}
              >
                {item.badge && (
                  <span className="absolute right-1.5 top-1.5 z-10 rounded-full border border-[#FFF2B2] bg-gradient-to-b from-[#FFE684] to-[#C98012] px-1.5 py-0.5 text-[8px] font-black uppercase text-[#3A1E02] shadow">
                    {item.badge}
                  </span>
                )}

                <h4 className="line-clamp-1 pt-0.5 text-[11px] font-black uppercase tracking-tight text-amber-100">
                  {item.title}
                </h4>

                <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-amber-300/20 blur-md" />
                  <img
                    src={item.icon}
                    alt={item.title}
                    className="relative h-14 w-14 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
                  />
                </div>

                <p className="line-clamp-2 text-[9px] font-semibold leading-snug text-cyan-50/85">
                  {item.subtitle}
                </p>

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
                      <span>{item.priceCoins}</span>
                      <img src="/assets/ui/icon_coin.png" alt="М" className="h-3.5 w-3.5 object-contain" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Friendly Bron Peeking Footer Card (Exact Photo 4 Window 4!) */}
        <div className="sn-card-inset relative flex items-center gap-3 overflow-hidden rounded-2xl px-3 pt-2 pb-0">
          <img
            src="/assets/characters/bron_full.png"
            alt="Брон рекомендует"
            className="h-20 w-16 shrink-0 object-contain object-top drop-shadow"
          />
          <div className="min-w-0 flex-1 pb-2">
            <p className="text-[11px] font-black text-amber-200">
              Совет Брона
            </p>
            <p className="text-[10px] font-medium leading-snug text-cyan-100/80">
              {tab === 'stars' && !isTelegram
                ? 'В приложении Telegram покупки за Stars зачисляются мгновенно!'
                : 'Собери запас молотков и ракет — сложные уровни будут проходиться с первой попытки!'}
            </p>
          </div>
        </div>
      </div>
    </GameModalFrame>
  );
};
