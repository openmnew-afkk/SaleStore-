import React, { useState } from 'react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useHeist } from '../context/HeistContext';
import { HEIST_SHOP_ITEMS, type HeistShopItem } from '../data/heistShop';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';

interface ShopModalProps {
  initialTab?: 'coins' | 'stars';
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({ initialTab = 'stars', onClose }) => {
  const { profile, heist, isTelegram, buyShopItem } = useHeist();
  const [tab, setTab] = useState<'coins' | 'stars'>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const items = HEIST_SHOP_ITEMS.filter((i) => i.currency === tab);

  const handleBuy = async (item: HeistShopItem) => {
    if (busyId) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    hapticImpact('light', profile.settings_json.haptics);
    setBusyId(item.id);
    setFeedback(null);
    const res = await buyShopItem(item.id);
    setBusyId(null);
    if (res.ok) {
      soundEngine.play('jackpot');
      setFeedback({ type: 'ok', text: res.message || `${item.title} зачислен!` });
    } else {
      soundEngine.play('invalid');
      setFeedback({ type: 'err', text: res.error || 'Не удалось выполнить покупку' });
    }
  };

  return (
    <GameModalFrame
      title="НЕОНОВЫЙ МАГАЗИН"
      subtitle="Энергия, пыль, копилка джекпота и паки за Stars"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Live Balances */}
        <div className="grid grid-cols-4 gap-1.5 text-[10px] font-black">
          <div className="nh-glass flex items-center justify-center gap-1 rounded-full py-1 text-cyan-200">
            ⚡ {profile.lives}
          </div>
          <div className="nh-glass flex items-center justify-center gap-1 rounded-full py-1 text-amber-200">
            🪙 {profile.coins.toLocaleString('ru-RU')}
          </div>
          <div className="nh-glass flex items-center justify-center gap-1 rounded-full py-1 text-fuchsia-200">
            ✨ {heist.dust.toLocaleString('ru-RU')}
          </div>
          <div className="nh-glass flex items-center justify-center gap-1 rounded-full py-1 text-sky-200">
            💎 {profile.stars.toLocaleString('ru-RU')}
          </div>
        </div>

        <div className="nh-glass grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              setTab('stars');
              setFeedback(null);
            }}
            className={`rounded-xl py-2 text-xs font-black ${
              tab === 'stars' ? 'bg-amber-400 text-amber-950' : 'text-slate-300'
            }`}
          >
            ⭐ Telegram Stars
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('coins');
              setFeedback(null);
            }}
            className={`rounded-xl py-2 text-xs font-black ${
              tab === 'coins' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            🪙 За Золото
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-center text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                : 'border-rose-400/60 bg-rose-500/20 text-rose-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-2">
          {items.map((item) => {
            const isVault = Boolean(item.rewards.breakVault);
            const displaySub = isVault
              ? `В копилке: ${Math.max(2500, heist.vaultCoins).toLocaleString('ru-RU')}🪙 · ${Math.max(350, heist.vaultCrystals)}💎 · ${Math.max(350, heist.vaultDust)}✨`
              : item.subtitle;

            return (
              <div
                key={item.id}
                className={`nh-glass relative flex items-center gap-3 rounded-2xl p-3 ${
                  item.featured
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-cyan-500/15'
                    : isVault
                    ? 'border-emerald-400/70'
                    : ''
                }`}
              >
                {item.badge && (
                  <span className="absolute -top-2 right-3 rounded-full bg-amber-300 px-2 py-0.5 text-[8px] font-black uppercase text-amber-950">
                    {item.badge}
                  </span>
                )}
                <img src={item.icon} alt={item.title} className="h-12 w-12 shrink-0 object-contain" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-white">{item.title}</p>
                  <p className="text-[9.5px] font-semibold text-cyan-200">{displaySub}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleBuy(item)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-black transition-transform active:scale-95 disabled:opacity-55 ${
                    item.currency === 'stars'
                      ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-amber-950'
                      : 'bg-gradient-to-b from-cyan-400 to-blue-600 text-white'
                  }`}
                >
                  {busyId === item.id
                    ? '...'
                    : item.currency === 'stars'
                    ? `${item.priceStars} ⭐`
                    : `${item.priceCoins} 🪙`}
                </button>
              </div>
            );
          })}
        </div>

        {!isTelegram && (
          <p className="text-center text-[9.5px] font-semibold text-slate-400">
            В браузере Stars-паки работают в режиме превью.
          </p>
        )}
      </div>
    </GameModalFrame>
  );
};
