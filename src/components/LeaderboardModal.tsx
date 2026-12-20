import React, { useMemo } from 'react';
import { Crown } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useRpg } from '../context/RpgContext';

interface LeaderboardModalProps {
  onClose: () => void;
}

const BASE_LEADERS = [
  { id: 'l1', name: 'Кекс', power: 24800, avatar: '/assets/characters/medallion_keks.png' },
  { id: 'l2', name: 'Квинт', power: 21400, avatar: '/assets/characters/medallion_kvint.png' },
  { id: 'l3', name: 'Сола', power: 18900, avatar: '/assets/characters/medallion_sola.png' },
  { id: 'l4', name: 'Брон', power: 15200, avatar: '/assets/characters/medallion_bron.png' },
  { id: 'l5', name: 'Октав', power: 11800, avatar: '/assets/characters/oktav_avatar.jpg' },
  { id: 'l6', name: 'Нимба', power: 8400, avatar: '/assets/characters/nimba_avatar.jpg' },
  { id: 'l7', name: 'Грогг', power: 5600, avatar: '/assets/characters/grogg_avatar.jpg' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ onClose }) => {
  const { user, squadPower } = useRpg();
  const myName = user?.first_name || 'Вы (Капитан)';
  const myAvatar = user?.photo_url || '/assets/characters/medallion_keks.png';

  const ranked = useMemo(() => {
    const all = [
      ...BASE_LEADERS.map((b) => ({ ...b, isMe: false })),
      { id: 'me', name: myName, power: squadPower, avatar: myAvatar, isMe: true },
    ];
    return all.sort((a, b) => b.power - a.power);
  }, [myAvatar, myName, squadPower]);

  const top3 = [ranked[1], ranked[0], ranked[2]];
  const rest = ranked.slice(3, 8);

  return (
    <GameModalFrame
      title="ЛИГА И РЕЙТИНГ БМ"
      subtitle="Сильнейшие отряды вселенной STAR NEST"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="sn-card-inset grid grid-cols-3 items-end gap-2 rounded-2xl px-2.5 pb-3 pt-6">
          {top3.map((entry, idx) => {
            if (!entry) return <div key={idx} />;
            const place = idx === 1 ? 1 : idx === 0 ? 2 : 3;
            const isFirst = place === 1;
            const bg =
              place === 1
                ? 'from-[#E5B95C] to-[#9E7022] border-[#FFF0B3]'
                : place === 2
                ? 'from-[#CBD5E1] to-[#64748B] border-[#F1F5F9]'
                : 'from-[#E09B6B] to-[#8C4D27] border-[#FCD9B6]';

            return (
              <div key={entry.id} className="relative flex flex-col items-center">
                {isFirst && <Crown className="pointer-events-none absolute -top-5 h-6 w-6 fill-amber-300 text-amber-100" />}
                <div className={`overflow-hidden rounded-full border-2 ${isFirst ? 'h-16 w-16 border-[#FFF0B3]' : 'h-12 w-12 border-white/75'}`}>
                  <img src={entry.avatar} alt={entry.name} className="h-full w-full object-cover" />
                </div>
                <div className={`-mt-2 flex w-full flex-col items-center rounded-xl border bg-gradient-to-b py-1.5 ${bg}`}>
                  <span className="text-[11px] font-black text-white">{place}</span>
                  <span className="max-w-full truncate px-1 text-[10px] font-black text-white">{entry.name}</span>
                  <span className="text-[8.5px] font-bold text-white/95">{entry.power.toLocaleString('ru-RU')} БМ</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5">
          {rest.map((entry, idx) => (
            <div
              key={entry.id}
              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${
                entry.isMe
                  ? 'border-[#FFF0B3] bg-gradient-to-r from-[#2D4D78] to-[#3B2668]'
                  : 'border-[#E5B95C]/25 bg-[#0F233D]/80'
              }`}
            >
              <span className="w-6 text-xs font-black text-[#FFF0B3]">#{idx + 4}</span>
              <img src={entry.avatar} alt={entry.name} className="h-8 w-8 rounded-full border border-[#E5B95C]/65 object-cover" />
              <span className="min-w-0 flex-1 truncate text-xs font-extrabold text-white">
                {entry.name}
                {entry.isMe && (
                  <span className="ml-1.5 rounded-full bg-amber-300 px-1.5 py-[1px] text-[8px] font-black text-[#261202]">
                    ВЫ
                  </span>
                )}
              </span>
              <span className="text-[11px] font-black text-[#5CE7FF]">
                {entry.power.toLocaleString('ru-RU')} БМ
              </span>
            </div>
          ))}
        </div>
      </div>
    </GameModalFrame>
  );
};
