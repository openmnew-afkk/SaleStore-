import React, { useEffect, useState } from 'react';
import { Clock, Map as MapIcon, Palette, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { LivingRoomScene } from './LivingRoomScene';
import { getRoomBlueprint } from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import {
  BASE_GENERATORS,
  formatCooldownShort,
  getGeneratorRemainingMs,
  type BaseGeneratorId,
  type RetentionState,
} from '../lib/retentionState';
import type { RoomSlotBlueprint, RoomStateRecord } from '../types/game';

interface BaseHubScreenProps {
  activeLocation: BaseGeneratorId;
  onChangeLocation: (loc: BaseGeneratorId) => void;
  sanctuaryState: RoomStateRecord | undefined;
  playerStars: number;
  isAdmin: boolean;
  hapticsEnabled: boolean;
  focusSlotId: string | null;
  previewSlot: { slotId: string; styleId: string } | null;
  recentRenovatedSlotId: string | null;
  zoomMode: 'overview' | 'closeup';
  designMode: boolean;
  hideChrome: boolean;
  retention: RetentionState;
  onToggleZoom: () => void;
  onToggleDesign: () => void;
  onSelectSlot: (slot: RoomSlotBlueprint) => void;
  onClaimGenerator: (id: BaseGeneratorId) => void;
  onBackToMap: () => void;
}

const AMBIENT_SPORES = [
  { left: '14%', top: '34%', delay: '0s', size: 6, color: '#6EE7B7' },
  { left: '32%', top: '52%', delay: '1.1s', size: 5, color: '#FDE68A' },
  { left: '56%', top: '28%', delay: '0.6s', size: 7, color: '#67E8F9' },
  { left: '74%', top: '46%', delay: '2.0s', size: 5, color: '#F472B6' },
  { left: '84%', top: '30%', delay: '1.6s', size: 6, color: '#FDE68A' },
  { left: '22%', top: '66%', delay: '2.5s', size: 6, color: '#34D399' },
  { left: '65%', top: '62%', delay: '0.8s', size: 5, color: '#A78BFA' },
];

export const BaseHubScreen: React.FC<BaseHubScreenProps> = ({
  activeLocation,
  onChangeLocation,
  sanctuaryState,
  playerStars,
  isAdmin,
  hapticsEnabled,
  focusSlotId,
  previewSlot,
  recentRenovatedSlotId,
  zoomMode,
  designMode,
  hideChrome,
  retention,
  onToggleZoom,
  onToggleDesign,
  onSelectSlot,
  onClaimGenerator,
  onBackToMap,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sanctuaryMeta = getRoomBlueprint('living_room');
  const activeGen =
    BASE_GENERATORS.find((g) => g.id === activeLocation) ?? BASE_GENERATORS[0];
  const remainingMs = getGeneratorRemainingMs(retention, activeGen.id, nowMs);
  const isReady = remainingMs === 0;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#090B22]">
      {/* === 1. UNIFIED OPEN FULLSCREEN 3D WORLD (ALL 3 LOCATIONS UNLOCKED!) === */}
      {activeLocation === 'sanctuary' && (
        <LivingRoomScene
          room={sanctuaryMeta}
          roomState={sanctuaryState}
          playerStars={playerStars}
          isAdmin={isAdmin}
          hapticsEnabled={hapticsEnabled}
          focusSlotId={focusSlotId}
          previewSlot={previewSlot}
          recentRenovatedSlotId={recentRenovatedSlotId}
          zoomMode={zoomMode}
          designMode={designMode}
          transitionDir={0}
          isLockedPreview={false}
          onZoomModeChange={() => onToggleZoom()}
          onSelectSlot={onSelectSlot}
        />
      )}

      {activeLocation === 'greenhouse' && (
        <div className="relative h-full w-full overflow-hidden">
          <img
            src="/assets/rooms/bio_greenhouse_3d.jpg"
            alt="Био-Оранжерея"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071824]/45 via-transparent to-[#071422]/78" />
          {/* Floating Healing Bio-Spores */}
          {AMBIENT_SPORES.map((s, idx) => (
            <span
              key={idx}
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                backgroundColor: s.color,
                boxShadow: `0 0 12px ${s.color}`,
                animationDelay: s.delay,
              }}
              className="sn-orb-float pointer-events-none absolute rounded-full"
            />
          ))}
          {/* Welcoming Doctor Oktav */}
          <div className="pointer-events-none fixed bottom-[168px] left-3 z-10 flex items-end gap-1">
            <img
              src="/assets/characters/guest_oktav.png"
              alt="Доктор Октав"
              className="sn-keks-hover h-36 w-auto object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
            />
            <div className="sn-card-inset mb-14 max-w-[165px] rounded-2xl rounded-bl-sm px-2.5 py-1.5">
              <p className="text-[9.5px] font-black text-emerald-300">Доктор Октав</p>
              <p className="text-[9.5px] font-semibold leading-snug text-white">
                Источник Жизней полон! Забирай 5/5 сердец.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeLocation === 'observatory' && (
        <div className="relative h-full w-full overflow-hidden">
          <img
            src="/assets/rooms/lunar_observatory_3d.jpg"
            alt="Лунная Обсерватория"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090C28]/45 via-transparent to-[#080C26]/78" />
          {/* Rotating Golden Holographic Constellation Ring */}
          <div className="pointer-events-none absolute left-1/2 top-[34%] h-56 w-56 -translate-x-1/2 -translate-y-1/2 opacity-55">
            <svg viewBox="0 0 200 200" className="sn-sunbeam-spin h-full w-full">
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#F6D28B"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <circle
                cx="100"
                cy="100"
                r="66"
                fill="none"
                stroke="#38E0F0"
                strokeWidth="1"
                strokeDasharray="3 6"
              />
            </svg>
          </div>
          {AMBIENT_SPORES.map((s, idx) => (
            <span
              key={idx}
              style={{
                left: s.left,
                top: s.top,
                width: s.size - 1,
                height: s.size - 1,
                backgroundColor: idx % 2 === 0 ? '#FDE68A' : '#38E0F0',
                boxShadow: '0 0 12px #FDE68A',
                animationDelay: s.delay,
              }}
              className="sn-twinkle pointer-events-none absolute rounded-full"
            />
          ))}
          {/* Welcoming Lady Nimba */}
          <div className="pointer-events-none fixed bottom-[168px] right-3 z-10 flex items-end gap-1">
            <div className="sn-card-inset mb-16 max-w-[165px] rounded-2xl rounded-br-sm px-2.5 py-1.5 text-right">
              <p className="text-[9.5px] font-black text-fuchsia-300">Леди Нимба</p>
              <p className="text-[9.5px] font-semibold leading-snug text-white">
                Звёзды сошлись! Забери +1★ и бесплатный спин.
              </p>
            </div>
            <img
              src="/assets/characters/guest_nimba.png"
              alt="Леди Нимба"
              className="sn-keks-hover h-40 w-auto object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
            />
          </div>
        </div>
      )}

      {/* === 2. TOP UNIFIED 3-LOCATION SWITCHER + BACK TO MAP === */}
      {!hideChrome && (
        <div
          style={{ top: 'calc(var(--app-safe-top) + 52px)' }}
          className="pointer-events-none fixed inset-x-0 z-20 mx-auto max-w-[480px] space-y-1.5 px-2.5"
        >
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                onBackToMap();
              }}
              className="sn-hud-pill pointer-events-auto h-8 gap-1 px-2.5"
            >
              <MapIcon className="h-3.5 w-3.5 text-amber-200" />
              <span className="text-[10px] font-black text-white">Карта</span>
            </button>

            {/* All 3 Open Locations Tabs */}
            <div className="sn-card-inset pointer-events-auto flex flex-1 items-center gap-0.5 rounded-full p-0.5">
              {BASE_GENERATORS.map((gen) => {
                const active = gen.id === activeLocation;
                const ready = getGeneratorRemainingMs(retention, gen.id, nowMs) === 0;
                return (
                  <button
                    key={gen.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      onChangeLocation(gen.id);
                    }}
                    className={`relative flex-1 truncate rounded-full py-1.5 text-[9.5px] font-black transition-all ${
                      active
                        ? 'bg-gradient-to-b from-[#FFE684] to-[#D99018] text-[#2B1702] shadow'
                        : 'text-cyan-100/80'
                    }`}
                  >
                    {gen.tabLabel}
                    {ready && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                    )}
                  </button>
                );
              })}
            </div>

            {activeLocation === 'sanctuary' && (
              <div className="pointer-events-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleZoom}
                  aria-label="Масштаб"
                  className="sn-circle-btn sn-circle-teal h-8 w-8"
                >
                  {zoomMode === 'overview' ? (
                    <ZoomIn className="h-3.5 w-3.5" />
                  ) : (
                    <ZoomOut className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleDesign}
                  aria-label="Стили"
                  className={`sn-circle-btn h-8 w-8 ${
                    designMode ? 'sn-circle-purple ring-2 ring-amber-200' : 'sn-circle-teal'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* === 3. FLOATING PASSIVE BONUS GENERATOR CARD === */}
      {!hideChrome && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 84px)' }}
          className="pointer-events-none fixed inset-x-0 z-20 mx-auto max-w-[440px] px-3"
        >
          <div className="sn-window pointer-events-auto flex items-center justify-between gap-2.5 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F0C76B]/70 bg-[#0B223B]">
                <img
                  src={activeGen.icon}
                  alt={activeGen.title}
                  className="h-8 w-8 object-contain drop-shadow"
                />
                {isReady && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[#052e16] shadow">
                    <Sparkles className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-black text-amber-200">
                  {activeGen.title}
                </p>
                <p className="truncate text-[9.5px] font-bold text-cyan-100/85">
                  {activeGen.rewardBadge}
                </p>
              </div>
            </div>

            {isReady ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('win');
                  onClaimGenerator(activeGen.id);
                }}
                aria-label="Забрать бонус"
                className="sn-btn-img shrink-0"
              >
                <img
                  src="/assets/ui/btn_ru_claim.png"
                  alt="ЗАБРАТЬ"
                  className="h-10 w-auto object-contain"
                />
              </button>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-300/35 bg-[#081A30] px-2.5 py-1.5 text-[10.5px] font-black text-cyan-200">
                <Clock className="h-3 w-3" />
                {formatCooldownShort(remainingMs)}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
