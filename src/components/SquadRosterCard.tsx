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
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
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
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border-2 border-[#E2CFA9] shadow">
          <img
            src="/assets/characters/squad_poster.jpg"
            alt="Команда STAR NEST: Сола, Квинт и Брон"
            className="h-full w-full object-cover object-[50%_28%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190F36]/85 via-transparent to-transparent" />
          <div className="absolute bottom-2.5 left-3 right-3">
            <h2 className="text-sm font-black text-white">Сола, Квинт и Брон</h2>
            <p className="text-[10px] font-semibold text-white/85">
              Экипаж, космические питомцы и гости корабля
            </p>
          </div>
        </div>

        {/* Category Switcher */}
        <div className="grid grid-cols-3 gap-1.5">
          {GROUP_TABS.map((tab) => {
            const active = group === tab.id;
            return (
              <GameButton
                key={tab.id}
                type="button"
                variant={active ? 'amber' : 'blue'}
                onClick={() => handleGroupChange(tab.id)}
                className={`rounded-xl py-2 text-[11px] font-black ${
                  active ? '' : 'opacity-65'
                }`}
              >
                {tab.label} ({tab.count})
              </GameButton>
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
                className={`playrix-card-inset flex flex-col items-center gap-1.5 rounded-2xl p-2 text-center transition-transform active:scale-95 ${
                  selected ? 'ring-2 ring-[#F59E0B]' : 'opacity-85'
                }`}
              >
                <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-[#E2CFA9] bg-[#F5E8CE]">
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
                    <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/75 p-0.5 text-[#F6D28B]">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>

                <span className="line-clamp-1 text-[11px] font-black text-[#2C1D48]">
                  {char.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Character Detail Card */}
        <div className="playrix-card-inset space-y-2.5 rounded-2xl p-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E2CFA9] bg-[#F5E8CE]">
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
                <span className="text-sm font-black text-[#2C1D48]">
                  {activeChar.name}
                </span>
                <span className="rounded-full bg-amber-400/35 px-2 py-0.5 text-[9px] font-black uppercase text-[#92400E]">
                  {activeChar.badgeText}
                </span>
              </div>

              <p className="text-[11px] font-bold text-[#6E5C8A]">
                {activeChar.roleTitle}
              </p>
              <p className="text-[11px] font-medium leading-relaxed text-[#3E2C5E]">
                {activeChar.bio}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelectCharacter(activeChar)}
            className="flex w-full items-start gap-2 rounded-2xl border border-[#E2CFA9] bg-[#FAF0DD] px-3 py-2 text-left transition-transform active:scale-[0.98]"
          >
            <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold leading-snug text-[#2C1D48]">
                «{currentQuote}»
              </p>
              <p className="mt-0.5 text-[9px] font-extrabold text-[#B45309]">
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
