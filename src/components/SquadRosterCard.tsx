import React, { useMemo, useState } from 'react';
import {
  Cat,
  Compass,
  Dog,
  Lock,
  MessageCircle,
  Orbit,
  Sparkles,
  Users,
} from 'lucide-react';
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

export const SquadRosterCard: React.FC = () => {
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
    <section className="game-panel space-y-3.5 rounded-[32px] p-4 pt-6">
      {/* Squad Promo Banner */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40">
        <img
          src="/assets/characters/squad_poster.jpg"
          alt="Команда STAR NEST: Сола, Квинт и Брон"
          className="h-full w-full object-cover object-[50%_28%]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0A1A] via-[#0D0A1A]/20 to-transparent" />
        <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-[#F6D28B]/40 bg-black/65 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#F6D28B] backdrop-blur-md">
          <Users className="h-3 w-3" />
          <span>STAR NEST · Вселенная</span>
        </div>
        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-black tracking-tight text-white">
              Сола, Квинт и Брон
            </h2>
            <p className="text-[11px] font-medium text-white/80">
              Команда базы, инопланетные питомцы и орбитальные гости
            </p>
          </div>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-black/30 p-1">
        {GROUP_TABS.map((tab) => {
          const active = group === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleGroupChange(tab.id)}
              className={`rounded-xl py-2 text-[11px] font-extrabold transition-all active:scale-95 ${
                active
                  ? 'aura-gold-pill text-[#1F1406]'
                  : 'text-[var(--aura-muted)] hover:text-white'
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
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-all active:scale-95 ${
                selected
                  ? 'border-[#F6D28B]/60 bg-[#F6D28B]/15'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              <div
                className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/40"
                style={{
                  boxShadow: selected
                    ? `0 0 16px ${char.accentHex}44`
                    : undefined,
                }}
              >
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
                  <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/80 p-0.5 text-[#F6D28B]">
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>

              <span className="line-clamp-1 text-[11px] font-extrabold text-white">
                {char.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Character Detail & Dialogue Bubble */}
      <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/45">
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

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-black text-white">
                {activeChar.name}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[9px] font-black uppercase"
                style={{
                  backgroundColor: `${activeChar.accentHex}22`,
                  color: activeChar.accentHex,
                }}
              >
                {activeChar.badgeText}
              </span>
              {!activeChar.unlocked && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-[#F6D28B]">
                  Скоро 3D-арт
                </span>
              )}
            </div>

            <p className="text-[11px] font-semibold text-[var(--aura-muted)]">
              {activeChar.roleTitle}
            </p>
            <p className="text-[11px] leading-relaxed text-white/85">
              {activeChar.bio}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelectCharacter(activeChar)}
          className="mt-2.5 flex w-full items-start gap-2 rounded-2xl border border-[#F6D28B]/20 bg-[#F6D28B]/10 px-3 py-2 text-left transition-transform active:scale-[0.98]"
        >
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F6D28B]" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold leading-snug text-white">
              «{currentQuote}»
            </p>
            <p className="mt-0.5 text-[9px] font-bold text-[#F6D28B]/80">
              {activeChar.unlocked
                ? 'Нажмите, чтобы услышать другую реплику'
                : activeChar.unlockHint}
            </p>
          </div>
        </button>
      </div>
    </section>
  );
};
