import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useRpg } from '../context/RpgContext';
import { RARITY_META } from '../data/rpgItems';
import { soundEngine } from '../game/soundEngine';
import type { GachaDropResult } from '../types/rpg';

interface RpgGachaModalProps {
  onClose: () => void;
  onOpenShop: () => void;
}

export const RpgGachaModal: React.FC<RpgGachaModalProps> = ({ onClose, onOpenShop }) => {
  const { rpg, profile, isAdmin, spinGacha } = useRpg();
  const [spinning, setSpinning] = useState(false);
  const [drops, setDrops] = useState<GachaDropResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSpin = async (count: 1 | 10) => {
    if (spinning) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    setError(null);
    setDrops([]);
    setSpinning(true);

    const [res] = await Promise.all([
      spinGacha(count),
      new Promise((r) => window.setTimeout(r, 1200)),
    ]);

    setSpinning(false);
    if (!res.ok) {
      soundEngine.play('invalid');
      setError(res.error || 'Недостаточно билетов или кристаллов');
      return;
    }
    const hasTop = res.drops.some((d) => d.rarity === 'legendary' || d.rarity === 'mythic' || d.kind === 'skin');
    soundEngine.play(hasTop ? 'win' : 'renovate');
    setDrops(res.drops);
  };

  return (
    <GameModalFrame
      title="ЗВЁЗДНАЯ РУЛЕТКА"
      subtitle="Выбивай костюмы, мифическое оружие и кристаллы!"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Currency Balance Bar */}
        <div className="grid grid-cols-2 gap-2">
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_calendar.png" alt="Билеты" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-[#FFF0B3]">Билеты: {rpg.tickets}</span>
          </div>
          <div className="sn-card-inset flex items-center justify-center gap-1.5 rounded-full py-1.5">
            <img src="/assets/ui/icon_gem.png" alt="Кристаллы" className="h-4 w-4 object-contain" />
            <span className="text-xs font-black text-[#5CE7FF]">
              {profile.stars.toLocaleString('ru-RU')}
            </span>
          </div>
        </div>

        {/* Spinning Cosmic Portal Display */}
        <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-[24px] border-2 border-[#E5B95C] bg-gradient-to-b from-[#1D154E] via-[#101C42] to-[#090D21] p-4 shadow-[0_0_28px_rgba(92,231,255,0.25)]">
          <div
            className={`star-ray-burst pointer-events-none h-36 w-36 rounded-full ${
              spinning ? 'animate-spin' : 'sn-sunbeam-spin'
            }`}
          />
          <img
            src="/assets/match3/star_booster_rainbow.png"
            alt="Портал"
            className={`absolute h-24 w-24 object-contain drop-shadow-[0_0_24px_rgba(92,231,255,0.85)] transition-transform duration-500 ${
              spinning ? 'scale-125 animate-spin' : 'hero-podium-float'
            }`}
          />

          <div className="relative z-10 mt-2 grid w-full grid-cols-2 gap-1.5 text-center text-[9.5px] font-black">
            <div className="rounded-full border border-purple-400/50 bg-[#090D21]/80 px-2 py-1 text-purple-200">
              До Эпика+: {Math.max(1, 10 - rpg.pityEpic)}
            </div>
            <div className="rounded-full border border-[#E5B95C]/65 bg-[#090D21]/80 px-2 py-1 text-[#FFF0B3]">
              До Легенд./Скина: {Math.max(1, 40 - rpg.pityLegendary)}
            </div>
          </div>
        </div>

        {error && (
          <div className="space-y-1.5 rounded-2xl border border-rose-400/55 bg-rose-500/20 px-3 py-2 text-center">
            <p className="text-xs font-bold text-rose-100">{error}</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShop();
              }}
              className="text-[11px] font-black text-[#FFF0B3] underline"
            >
              Пополнить кристаллы в Магазине ›
            </button>
          </div>
        )}

        {/* Reveal Grid */}
        {drops.length > 0 && (
          <div className="sn-card-inset space-y-2 rounded-2xl p-2.5">
            <p className="text-center text-[10px] font-black uppercase tracking-wider text-[#FFF0B3]">
              Твои награды ({drops.length})
            </p>
            <div className={`grid gap-1.5 ${drops.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {drops.map((d, i) => {
                const meta = RARITY_META[d.rarity];
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-2 rounded-xl border-2 bg-gradient-to-r p-2 ${meta.bg}`}
                    style={{
                      borderColor: meta.border,
                      boxShadow: `0 0 12px ${meta.glow}`,
                    }}
                  >
                    <img src={d.icon} alt={d.title} className="h-9 w-9 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[8.5px] font-black uppercase" style={{ color: meta.color }}>
                        {d.kind === 'skin' ? 'КОСТЮМ' : meta.label}
                      </p>
                      <p className="truncate text-[10.5px] font-black text-white">{d.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Spin CTAs */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin(1)}
            className="sn-btn-blue flex h-12 flex-col items-center justify-center leading-tight disabled:opacity-55"
          >
            <span className="text-xs font-black uppercase">×1 КРУТКА</span>
            <span className="text-[9.5px] font-bold text-[#FFF0B3]">
              {isAdmin ? 'ADMIN' : rpg.tickets >= 1 ? '1 Билет' : '150 💎'}
            </span>
          </button>

          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin(10)}
            className="sn-btn-gold flex h-12 flex-col items-center justify-center leading-tight disabled:opacity-55"
          >
            <span className="inline-flex items-center gap-1 text-xs font-black uppercase">
              <Sparkles className="h-3.5 w-3.5" /> ×10 ГАРАНТ
            </span>
            <span className="text-[9.5px] font-bold text-[#3A1E02]">
              {isAdmin ? 'ADMIN' : rpg.tickets >= 10 ? '10 Билетов' : '1 350 💎'}
            </span>
          </button>
        </div>

        <p className="text-center text-[9.5px] font-semibold text-[#B6C8EA]">
          Шансы: Мифик/Легендарный 2.2% · Эпик 15.8% · Редкий 34% · Обычный 48%
        </p>
      </div>
    </GameModalFrame>
  );
};
