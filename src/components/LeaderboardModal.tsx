import React, { useMemo } from 'react';
import { Crown } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useHeist } from '../context/HeistContext';

interface LeaderboardModalProps {
  onClose: () => void;
}

const BASE_LEADERS = [
  { id: 'l1', name: 'Джакс', power: 28400, avatar: '/assets/neon/heroes/jax.png' },
  { id: 'l2', name: 'Нова', power: 24900, avatar: '/assets/neon/heroes/nova.png' },
  { id: 'l3', name: 'Рекс', power: 20100, avatar: '/assets/neon/heroes/rex.png' },
  { id: 'l4', name: 'Пип', power: 16400, avatar: '/assets/neon/heroes/pip.png' },
  { id: 'l5', name: 'Сёгун-09', power: 12800, avatar: '/assets/neon/bosses/boss_tokyo.png' },
  { id: 'l6', name: 'Дон Чип', power: 9200, avatar: '/assets/neon/bosses/boss_vegas.png' },
  { id: 'l7', name: 'Леди Рулетка', power: 6400, avatar: '/assets/neon/bosses/boss_skycasino.png' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ onClose }) => {
  const { user, squadPower, heist } = useHeist();
  const myName = user?.first_name || 'Вы (Босс)';
  const myAvatar = user?.photo_url || '/assets/neon/heroes/pip.png';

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
      title="ТОП СИНДИКАТОВ"
      subtitle={`Спинов: ${heist.totalSpins} · Джекпотов: ${heist.jackpotsHit}`}
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="nh-glass grid grid-cols-3 items-end gap-2 rounded-2xl px-2.5 pb-3 pt-6">
          {top3.map((entry, idx) => {
            if (!entry) return <div key={idx} />;
            const place = idx === 1 ? 1 : idx === 0 ? 2 : 3;
            const isFirst = place === 1;
            return (
              <div key={entry.id} className="relative flex flex-col items-center">
                {isFirst && <Crown className="pointer-events-none absolute -top-5 h-6 w-6 fill-amber-300 text-amber-100" />}
                <div className={`overflow-hidden rounded-full border-2 bg-[#120C30] ${isFirst ? 'h-16 w-16 border-amber-300' : 'h-12 w-12 border-white/75'}`}>
                  <img src={entry.avatar} alt={entry.name} className="h-full w-full object-contain" />
                </div>
                <div className={`-mt-2 flex w-full flex-col items-center rounded-xl border py-1.5 ${isFirst ? 'border-amber-200 bg-amber-500/30' : 'border-white/25 bg-white/10'}`}>
                  <span className="text-[11px] font-black text-white">{place}</span>
                  <span className="max-w-full truncate px-1 text-[10px] font-black text-white">{entry.name}</span>
                  <span className="text-[8.5px] font-bold text-amber-200">{entry.power.toLocaleString('ru-RU')} БМ</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5">
          {rest.map((entry, idx) => (
            <div
              key={entry.id}
              className={`nh-glass flex items-center gap-2.5 rounded-2xl px-3 py-2 ${
                entry.isMe ? 'border-amber-300 bg-fuchsia-600/25' : ''
              }`}
            >
              <span className="w-6 text-xs font-black text-amber-300">#{idx + 4}</span>
              <img src={entry.avatar} alt={entry.name} className="h-8 w-8 rounded-full border border-white/25 object-contain" />
              <span className="min-w-0 flex-1 truncate text-xs font-extrabold text-white">{entry.name}</span>
              <span className="text-[10.5px] font-black text-cyan-300">{entry.power.toLocaleString('ru-RU')} БМ</span>
            </div>
          ))}
        </div>
      </div>
    </GameModalFrame>
  );
};
