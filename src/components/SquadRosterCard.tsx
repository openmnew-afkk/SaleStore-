import React, { useMemo, useState } from 'react';
import {
  Cat,
  Compass,
  Dog,
  Lock,
  MessageCircle,
  Orbit,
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

function renderPlaceholderIcon(id: CharacterId, hex: string): React.ReactNode {
  const style = { color: hex };
  if (id === 'lumi') return <Cat className="h-6 w-6" style={style} />;
  if (id === 'komet') return <Dog className="h-6 w-6" style={style} />;
  if (id === 'oktav') return <Orbit className="h-6 w-6" style={style} />;
  if (id === 'nimba') return <Sparkles className="h-6 w-6" style={style} />;
  return <Compass className="h-6 w-6" style={style} />;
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
    <GameModalFrame title="Экипаж STAR NEST" onClose={onClose}>
      <div className="space-y-3">
        {/* Squad Promo Banner */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/15 shadow-lg">
          <img
            src="/assets/characters/squad_poster.jpg"
            alt="Команда STAR NEST: Сола, Квинт и Брон"
            className="h-full w-full object-cover object-[50%_28%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120B2E]/90 via-transparent to-transparent" />
          <div className="absolute bottom-2.5 left-3 right-3">
            <h2 className="text-sm font-bold text-white">Сола, Квинт и Брон</h2>
            <p className="text-[10.5px] font-medium text-violet-200/85">
              Экипаж, космические питомцы и гости корабля
            </p>
          </div>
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
                    ? 'border-violet-400/70 shadow-[0_0_18px_rgba(167,139,250,0.4)]'
                    : 'opacity-80'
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

        {/* Active Character Detail Card */}
        <div className="playrix-card-inset space-y-2.5 rounded-2xl p-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/5">
              {activeChar.avatar ? (
                <img
                  src={activeChar.avatar}
                  alt={activeChar.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                renderPlaceholderIcon(activeChar.id, activeChar.accentHex)
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold text-white">
                  {activeChar.name}
                </span>
                <span className="rounded-full bg-violet-500/25 px-2 py-0.5 text-[9px] font-bold uppercase text-violet-200 ring-1 ring-violet-300/30">
                  {activeChar.badgeText}
                </span>
              </div>

              <p className="text-[11px] font-semibold text-violet-300">
                {activeChar.roleTitle}
              </p>
              <p className="text-[11px] font-normal leading-relaxed text-violet-100/75">
                {activeChar.bio}
              </p>
            </div>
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
