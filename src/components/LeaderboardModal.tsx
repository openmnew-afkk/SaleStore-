import React, { useMemo, useState } from 'react';
import { Crown, Lock, MessageCircle, Radio } from 'lucide-react';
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
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticSelection } from '../lib/telegram';

interface LeaderboardModalProps {
  initialTab?: 'rank' | 'crew';
  onClose: () => void;
}

interface LeaderEntry {
  id: string;
  name: string;
  score: number;
  avatar: string;
  isMe?: boolean;
}

const BASE_LEADERS: LeaderEntry[] = [
  { id: 'keks_bot', name: 'Кекс', score: 45200, avatar: '/assets/characters/medallion_keks.png' },
  { id: 'kvint_bot', name: 'Квинт', score: 41800, avatar: '/assets/characters/medallion_kvint.png' },
  { id: 'sola_bot', name: 'Сола', score: 38400, avatar: '/assets/characters/medallion_sola.png' },
  { id: 'bron_bot', name: 'Брон', score: 32500, avatar: '/assets/characters/medallion_bron.png' },
  { id: 'oktav_bot', name: 'Октав', score: 24100, avatar: '/assets/characters/oktav_avatar.jpg' },
  { id: 'nimba_bot', name: 'Нимба', score: 17800, avatar: '/assets/characters/nimba_avatar.jpg' },
  { id: 'grogg_bot', name: 'Грогг', score: 11200, avatar: '/assets/characters/grogg_avatar.jpg' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  initialTab = 'rank',
  onClose,
}) => {
  const { user, profile } = useGame();
  const [tab, setTab] = useState<'rank' | 'crew'>(initialTab);
  const [group, setGroup] = useState<CharacterGroup>('squad');
  const [selectedId, setSelectedId] = useState<CharacterId>('sola');
  const [quoteIdx, setQuoteIdx] = useState(0);

  const myScore = profile.current_level * 1200 + profile.stars * 180 + profile.coins;
  const myName = user?.first_name || 'Вы (Капитан)';
  const myAvatar = user?.photo_url || '/assets/characters/medallion_keks.png';

  const ranked = useMemo(() => {
    const all: LeaderEntry[] = [
      ...BASE_LEADERS,
      { id: 'me', name: myName, score: myScore, avatar: myAvatar, isMe: true },
    ];
    return all.sort((a, b) => b.score - a.score);
  }, [myAvatar, myName, myScore]);

  const top3 = [ranked[1], ranked[0], ranked[2]]; // #2 left, #1 center, #3 right
  const rest = ranked.slice(3, 8);

  const visibleList: CharacterProfile[] = useMemo(() => {
    if (group === 'squad') return SQUAD_HEROES;
    if (group === 'pet') return ALIEN_PETS;
    return VISITING_GUESTS;
  }, [group]);
  const activeChar = visibleList.find((c) => c.id === selectedId) ?? visibleList[0];
  const currentQuote = activeChar.lobbyQuotes[quoteIdx % activeChar.lobbyQuotes.length];

  const handleGroupChange = (nextGroup: CharacterGroup) => {
    hapticSelection(profile.settings_json.haptics);
    setGroup(nextGroup);
    setQuoteIdx(0);
    setSelectedId(nextGroup === 'squad' ? 'sola' : nextGroup === 'pet' ? 'keks' : 'oktav');
  };

  return (
    <GameModalFrame
      title="РЕЙТИНГ И ЛИГА"
      subtitle="Звёздные чемпионы и экипаж STAR NEST"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Clean Tab Switcher */}
        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('rank');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'rank' ? 'sn-tab-gold' : 'text-cyan-100/75'
            }`}
          >
            <img src="/assets/ui/icon_leaderboard.png" alt="Топ" className="h-4 w-4 object-contain" />
            <span>Рейтинг</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('crew');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'crew' ? 'sn-tab-blue' : 'text-cyan-100/75'
            }`}
          >
            <img src="/assets/ui/nav_clans.png" alt="Экипаж" className="h-4 w-4 object-contain" />
            <span>Экипаж</span>
          </button>
        </div>

        {/* === PHOTO 2 WINDOW 3: 3D Podium + Ranked List === */}
        {tab === 'rank' && (
          <div className="space-y-3">
            {/* 3-Place Podium (#2 | #1 | #3) */}
            <div className="sn-card-inset grid grid-cols-3 items-end gap-2 rounded-2xl px-2.5 pb-3 pt-6">
              {top3.map((entry, idx) => {
                if (!entry) return <div key={idx} />;
                const place = idx === 1 ? 1 : idx === 0 ? 2 : 3;
                const isFirst = place === 1;
                const podiumBg =
                  place === 1
                    ? 'from-[#F5C542] to-[#A6670C] border-[#FFF2B2]'
                    : place === 2
                    ? 'from-[#CBD5E1] to-[#64748B] border-[#F1F5F9]'
                    : 'from-[#E09B6B] to-[#8C4D27] border-[#FCD9B6]';

                return (
                  <div key={entry.id} className="relative flex flex-col items-center">
                    {isFirst && (
                      <Crown className="pointer-events-none absolute -top-5 h-6 w-6 fill-amber-300 text-amber-100 drop-shadow" />
                    )}
                    <div
                      className={`relative overflow-hidden rounded-full border-2 shadow-lg ${
                        isFirst ? 'h-16 w-16 border-[#FFE684]' : 'h-12 w-12 border-white/75'
                      }`}
                    >
                      <img src={entry.avatar} alt={entry.name} className="h-full w-full object-cover" />
                    </div>
                    <div
                      className={`-mt-2 flex w-full flex-col items-center rounded-xl border bg-gradient-to-b py-1.5 shadow ${podiumBg} ${
                        isFirst ? 'pt-3 pb-2.5' : ''
                      }`}
                    >
                      <span className="text-[11px] font-black text-white drop-shadow">
                        {place}
                      </span>
                      <span className="max-w-full truncate px-1 text-[10px] font-black text-white">
                        {entry.name}
                      </span>
                      <span className="text-[8.5px] font-bold text-white/90">
                        {entry.score.toLocaleString('ru-RU')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ranks #4..#8 */}
            <div className="space-y-1.5">
              {rest.map((entry, idx) => {
                const pos = idx + 4;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${
                      entry.isMe
                        ? 'border-[#FFE684] bg-gradient-to-r from-[#2D4D78] to-[#3B2668] shadow-[0_0_14px_rgba(250,204,21,0.35)]'
                        : 'border-[#E5B95C]/25 bg-[#0F233D]/80'
                    }`}
                  >
                    <span className="w-6 text-xs font-black text-amber-200">
                      #{pos}
                    </span>
                    <img
                      src={entry.avatar}
                      alt={entry.name}
                      className="h-8 w-8 shrink-0 rounded-full border border-[#E5B95C]/65 object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-extrabold text-white">
                      {entry.name}
                      {entry.isMe && (
                        <span className="ml-1.5 rounded-full bg-amber-300 px-1.5 py-[1px] text-[8px] font-black text-[#261202]">
                          ВЫ
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-black text-cyan-200">
                      {entry.score.toLocaleString('ru-RU')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === CREW 3D HOLOGRAM PODIUM === */}
        {tab === 'crew' && (
          <div className="space-y-3">
            <div className="relative flex h-[190px] w-full flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-[#E5B95C]/65 bg-gradient-to-b from-[#1B1D4E] via-[#112344] to-[#091529]">
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
                style={{ backgroundColor: activeChar.accentHex }}
              />
              <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2 py-0.5 text-[9.5px] font-bold text-cyan-100">
                  {activeChar.unlocked ? 'В экипаже' : <><Radio className="h-2.5 w-2.5" /> В пути</>}
                </span>
                <span className="rounded-full border border-amber-200/40 bg-black/45 px-2 py-0.5 text-[9px] font-bold text-amber-200">
                  {activeChar.badgeText}
                </span>
              </div>
              {activeChar.fullBodySprite && (
                <img
                  key={activeChar.id}
                  src={activeChar.fullBodySprite}
                  alt={activeChar.name}
                  onClick={() => setQuoteIdx((q) => q + 1)}
                  className="hero-podium-float relative z-10 mb-2 h-[146px] cursor-pointer object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.68)]"
                />
              )}
            </div>

            <div className="sn-card-inset grid grid-cols-3 gap-1 rounded-2xl p-1">
              {(
                [
                  { id: 'squad', label: `Команда (${SQUAD_HEROES.length})` },
                  { id: 'pet', label: `Питомцы (${ALIEN_PETS.length})` },
                  { id: 'guest', label: `Гости (${VISITING_GUESTS.length})` },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleGroupChange(g.id)}
                  className={`py-1.5 text-[10px] font-extrabold ${
                    group === g.id ? 'sn-tab-cyan' : 'text-cyan-100/75'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {visibleList.map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    hapticImpact('light', profile.settings_json.haptics);
                    if (char.id === activeChar.id) setQuoteIdx((q) => q + 1);
                    else {
                      setSelectedId(char.id);
                      setQuoteIdx(0);
                    }
                  }}
                  className={`sn-card-inset flex flex-col items-center gap-1 rounded-2xl p-2 transition-transform active:scale-95 ${
                    activeChar.id === char.id ? 'border-[#FFE684] ring-1 ring-[#FFE684]/60' : 'opacity-80'
                  }`}
                >
                  <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-amber-200/45 bg-[#081529]">
                    {char.avatar && (
                      <img src={char.avatar} alt={char.name} className="h-full w-full object-cover" />
                    )}
                    {!char.unlocked && (
                      <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/80 p-0.5 text-amber-300">
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="line-clamp-1 text-[10.5px] font-black text-white">
                    {char.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="sn-card-inset space-y-1.5 rounded-2xl p-3">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-black text-amber-200">{activeChar.name}</h3>
                <span className="truncate text-[10px] font-semibold text-cyan-100/75">
                  · {activeChar.roleTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuoteIdx((q) => q + 1)}
                className="flex w-full items-start gap-2 rounded-xl bg-black/30 px-2.5 py-2 text-left"
              >
                <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                <p className="text-[11px] font-semibold leading-snug text-white">
                  «{currentQuote}»
                </p>
              </button>
            </div>
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
