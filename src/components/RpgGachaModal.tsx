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
  const [rotationDeg, setRotationDeg] = useState(0);
  const [showFlare, setShowFlare] = useState(false);
  const [drops, setDrops] = useState<GachaDropResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSpin = async (count: 1 | 10) => {
    if (spinning) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    setError(null);
    setDrops([]);
    setShowFlare(false);
    setSpinning(true);

    // Smooth 360° golden wheel spin: 5+ full turns + random landing angle
    const extraTurns = 360 * (5 + Math.floor(Math.random() * 2));
    const landingOffset = Math.floor(Math.random() * 360);
    setRotationDeg((prev) => prev + extraTurns + landingOffset);

    const [res] = await Promise.all([
      spinGacha(count),
      new Promise((r) => window.setTimeout(r, 2800)),
    ]);

    setSpinning(false);
    if (!res.ok) {
      soundEngine.play('invalid');
      setError(res.error || 'Недостаточно билетов или кристаллов');
      return;
    }

    const hasTop = res.drops.some(
      (d) => d.rarity === 'legendary' || d.rarity === 'mythic' || d.kind === 'skin'
    );
    soundEngine.play(hasTop ? 'win' : 'renovate');
    setShowFlare(true);
    setDrops(res.drops);
    window.setTimeout(() => setShowFlare(false), 700);
  };

  return (
    <GameModalFrame
      title="ЗВЁЗДНАЯ РУЛЕТКА"
      subtitle="Крути колесо и забирай элитные костюмы, оружие и кристаллы!"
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

        {/* Real 360° Spinning Golden Roulette Wheel */}
        <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-[24px] border-2 border-[#E5B95C] bg-gradient-to-b from-[#1D154E] via-[#101C42] to-[#090D21] px-4 pb-3 pt-5 shadow-[0_0_30px_rgba(229,185,92,0.28)]">
          {/* Top Golden Pointer Arrow */}
          <div className="pointer-events-none relative z-20 -mb-2 flex justify-center">
            <svg
              viewBox="0 0 32 28"
              className="h-7 w-7 drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
            >
              <polygon
                points="16,26 2,3 30,3"
                fill="#FFE684"
                stroke="#693D04"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="relative flex h-[220px] w-[220px] items-center justify-center">
            <div className="star-ray-burst sn-sunbeam-spin pointer-events-none absolute inset-[-18%] rounded-full opacity-55" />
            <img
              src="/assets/rpg/ui/roulette_wheel.png"
              alt="Колесо Фортуны"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning ? 'transform 2.8s cubic-bezier(0.12, 0.88, 0.2, 1)' : 'none',
              }}
              className="relative z-10 h-full w-full rounded-full object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)]"
            />
            {showFlare && (
              <img
                src="/assets/rpg/vfx/star_flare_gold.png"
                alt=""
                style={{ left: '50%', top: '50%', width: 220, height: 220 }}
                className="sn-vfx-additive ludus-vfx-burst pointer-events-none absolute z-30 object-contain"
              />
            )}
          </div>

          <div className="relative z-10 mt-3 grid w-full grid-cols-2 gap-1.5 text-center text-[9.5px] font-black">
            <div className="rounded-full border border-purple-400/50 bg-[#090D21]/85 px-2 py-1 text-purple-200">
              До Эпика+: {Math.max(1, 10 - rpg.pityEpic)}
            </div>
            <div className="rounded-full border border-[#E5B95C]/65 bg-[#090D21]/85 px-2 py-1 text-[#FFF0B3]">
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
        <div className="grid grid-cols-2 items-center gap-2.5">
          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin(1)}
            className="flex flex-col items-center gap-0.5 transition-transform active:scale-95 disabled:opacity-55"
          >
            <img
              src="/assets/rpg/ui/btn_mega_spin.png"
              alt="КРУТИТЬ!"
              className="h-12 w-auto object-contain"
            />
            <span className="text-[9.5px] font-black text-[#FFF0B3]">
              ×1 · {isAdmin ? 'ADMIN' : rpg.tickets >= 1 ? '1 Билет' : '150 💎'}
            </span>
          </button>

          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin(10)}
            className="sn-btn-gold flex h-12 flex-col items-center justify-center leading-tight disabled:opacity-55"
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase">
              <Sparkles className="h-3.5 w-3.5" /> ×10 ГАРАНТ ЭПИК+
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
