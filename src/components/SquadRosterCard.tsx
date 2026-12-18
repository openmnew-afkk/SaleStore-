import React, { useMemo, useState } from 'react';
import {
  Cat,
  Compass,
  Dog,
  Lock,
  MessageCircle,
  Orbit,
  Radio,
  Sparkles,
} from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
import {
  ALIEN_PETS,
  SQUAD_HEROES,
  VISITING_GUESTS,
  type CharacterGroup,
  type CharacterId,
  type CharacterProfile,
} from '../data/characters';
import { hapticImpact, hapticSelection } from '../lib/telegram';

interface SquadRosterCardProps {
  onClose: () => void;
}

const GROUP_TABS: Array<{
  id: CharacterGroup;
  label: string;
  count: number;
}> = [
  { id: 'squad', label: 'Команда', count: SQUAD_HEROES.length },
  { id: 'pet', label: 'Питомцы', count: ALIEN_PETS.length },
  { id: 'guest', label: 'Гости', count: VISITING_GUESTS.length },
];

function renderPlaceholderIcon(
  id: CharacterId,
  hex: string,
  sizeClass = 'h-6 w-6'
): React.ReactNode {
  const style = { color: hex };
  if (id === 'lumi') return <Cat className={sizeClass} style={style} />;
  if (id === 'komet') return <Dog className={sizeClass} style={style} />;
  if (id === 'oktav') return <Orbit className={sizeClass} style={style} />;
  if (id === 'nimba') return <Sparkles className={sizeClass} style={style} />;
  return <Compass className={sizeClass} style={style} />;
}

export const SquadRosterCard: React.FC<SquadRosterCardProps> = ({ onClose }) => {
  const { profile } = useGame();
  const [group, setGroup] = useState<CharacterGroup>('squad');
  const [selectedId, setSelectedId] = useState<CharacterId>('sola');
  const [quoteIdx, setQuoteIdx] = useState(0);

  const visibleList: CharacterProfile[] = useMemo(() => {
    if (group === 'squad') return SQUAD_HEROES;
    if (group === 'pet') return ALIEN_PETS;
    return VISITING_GUESTS;
  }, [group]);

  const activeChar =
    visibleList.find((c) => c.id === selectedId) ?? visibleList[0];
  const currentQuote =
    activeChar.lobbyQuotes[quoteIdx % activeChar.lobbyQuotes.length];

  const handleGroupChange = (nextGroup: CharacterGroup) => {
    hapticSelection(profile.settings_json.haptics);
    setGroup(nextGroup);
    setQuoteIdx(0);
    if (nextGroup === 'squad') setSelectedId('sola');
    else if (nextGroup === 'pet') setSelectedId('lumi');
    else setSelectedId('oktav');
  };

  const handleSelectCharacter = (char: CharacterProfile) => {
    hapticImpact('light', profile.settings_json.haptics);
    if (char.id === activeChar.id) {
      setQuoteIdx((q) => q + 1);
    } else {
      setSelectedId(char.id);
      setQuoteIdx(0);
    }
  };

  return (
    <GameModalFrame
      title="Экипаж STAR NEST"
      subtitle="3D-герои, питомцы и сигналы будущих гостей"
      accent="cyan"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Holographic 3D Stage Podium (replaces static poster!) */}
        <div className="relative flex h-[214px] w-full flex-col items-center justify-end overflow-hidden rounded-[24px] border border-white/15 bg-gradient-to-b from-[#1B1242] via-[#120B2E] to-[#0A061A] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
          {/* Dynamic Accent Glow */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl transition-colors duration-500"
            style={{ backgroundColor: activeChar.accentHex }}
          />

          {/* Top Status & Role Pills */}
          <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold backdrop-blur-md ${
                activeChar.unlocked
                  ? 'border-emerald-300/35 bg-emerald-500/20 text-emerald-200'
                  : 'border-amber-300/35 bg-amber-500/15 text-amber-200'
              }`}
            >
              {activeChar.unlocked ? (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              ) : (
                <Radio className="h-2.5 w-2.5" />
              )}
              {activeChar.unlocked ? 'В экипаже' : 'В пути'}
            </span>

            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-semibold text-white backdrop-blur-md">
              {activeChar.badgeText}
            </span>
          </div>

          {/* Glowing Elliptical Holo-Podium */}
          <div
            className="pointer-events-none absolute bottom-3 left-1/2 h-10 w-44 -translate-x-1/2 rounded-full border opacity-85 blur-[0.4px]"
            style={{
              borderColor: activeChar.accentHex,
              background: `radial-gradient(ellipse at center, ${activeChar.accentHex}44 0%, transparent 72%)`,
              boxShadow: `0 0 28px ${activeChar.accentHex}55`,
            }}
          />

          {/* 3D Full-Body Character OR Holographic Incoming Guest Capsule */}
          {activeChar.fullBodySprite ? (
            <img
              key={activeChar.id}
              src={activeChar.fullBodySprite}
              alt={activeChar.name}
              onClick={() => handleSelectCharacter(activeChar)}
              className="hero-podium-float relative z-10 mb-3 h-[168px] cursor-pointer object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.68)] transition-transform active:scale-95"
            />
          ) : (
            <div
              key={activeChar.id}
              className="relative z-10 mb-7 flex flex-col items-center justify-center gap-2.5 text-center"
            >
              <div
                className="hero-podium-float relative flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-white/8 backdrop-blur-xl"
                style={{
                  boxShadow: `0 0 36px ${activeChar.accentHex}44, inset 0 1px 0 rgba(255,255,255,0.28)`,
                }}
              >
                <div
                  className="pointer-events-none absolute -inset-2.5 rounded-full border border-dashed opacity-50"
                  style={{ borderColor: activeChar.accentHex }}
                />
                {renderPlaceholderIcon(
                  activeChar.id,
                  activeChar.accentHex,
                  'h-10 w-10'
                )}
              </div>
              <span className="rounded-full border border-white/15 bg-white/8 px-3 py-0.5 text-[10px] font-semibold text-violet-100/90 backdrop-blur-md">
                Сигнал на орбите · Скоро прибудет
              </span>
            </div>
          )}
        </div>

        {/* Sleek Glass Category Switcher */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
          {GROUP_TABS.map((tab) => {
            const active = group === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleGroupChange(tab.id)}
                className={`rounded-xl py-2 text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                    : 'text-violet-200/70 hover:text-white'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Character Selector Pills */}
        <div className="grid grid-cols-3 gap-2">
          {visibleList.map((char) => {
            const selected = activeChar.id === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => handleSelectCharacter(char)}
                className={`playrix-card-inset flex flex-col items-center gap-1.5 rounded-2xl p-2 text-center transition-all active:scale-95 ${
                  selected
                    ? 'border-violet-400/75 shadow-[0_0_20px_rgba(167,139,250,0.45)]'
                    : 'opacity-75'
                }`}
              >
                <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/5">
                  {char.avatar ? (
                    <img
                      src={char.avatar}
                      alt={char.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    renderPlaceholderIcon(char.id, char.accentHex)
                  )}
                  {!char.unlocked && (
                    <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/75 p-0.5 text-amber-300">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>

                <span className="line-clamp-1 text-[11px] font-bold text-white">
                  {char.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Character Bio & Interactive Quote */}
        <div className="playrix-card-inset space-y-2.5 rounded-2xl p-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">{activeChar.name}</h3>
              <span className="text-[11px] font-semibold text-violet-300">
                · {activeChar.roleTitle}
              </span>
            </div>
            <p className="text-[11px] font-normal leading-relaxed text-violet-100/75">
              {activeChar.bio}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleSelectCharacter(activeChar)}
            className="flex w-full items-start gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
          >
            <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold leading-snug text-white">
                «{currentQuote}»
              </p>
              <p className="mt-0.5 text-[9.5px] font-medium text-violet-300/80">
                {activeChar.unlocked
                  ? 'Нажмите для новой реплики'
                  : activeChar.unlockHint}
              </p>
            </div>
          </button>
        </div>
      </div>
    </GameModalFrame>
  );
};
