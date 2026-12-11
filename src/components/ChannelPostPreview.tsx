import React from 'react';
import { ExternalLink, Eye } from 'lucide-react';
import { DEFAULT_COVER_URL } from '../lib/constants';
import { SendChannelIcon, ShieldGlassIcon } from './AppIcons';
import { ParallaxCover } from './ParallaxCover';

interface ChannelPostPreviewProps {
  title: string;
  description: string;
  imageUrl: string;
  channels: Array<{ title?: string; username?: string; chat_id?: string }>;
  winnersCount: number;
  endsAt: string;
  allowReferrals: boolean;
  useParallax?: boolean;
  channelHandle?: string;
}

export const ChannelPostPreview: React.FC<ChannelPostPreviewProps> = ({
  title,
  description,
  imageUrl,
  channels,
  winnersCount,
  endsAt,
  allowReferrals,
  useParallax = true,
  channelHandle,
}) => {
  const formattedEnd = (() => {
    const dt = new Date(endsAt);
    if (Number.isNaN(dt.getTime())) return 'скоро';
    return dt.toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow',
    });
  })();

  const resolvedChannelLabel =
    channelHandle?.trim() ||
    channels[0]?.chat_id ||
    (channels[0]?.username ? `@${channels[0].username}` : '@your_channel');

  const conditionLines = channels
    .map((ch) => {
      const uname = ch.username ? `@${ch.username.replace(/^@/, '')}` : '';
      const label = ch.title?.trim() || uname || ch.chat_id || '';
      if (!label) return null;
      return uname && ch.title && ch.title.trim() !== uname
        ? `${ch.title.trim()} (${uname})`
        : label;
    })
    .filter((v): v is string => Boolean(v));

  return (
    <div className="prism-card overflow-hidden rounded-3xl p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
          <SendChannelIcon className="h-3.5 w-3.5" />
          Предпросмотр поста в Telegram
        </span>
        <span className="max-w-[48%] truncate rounded-full bg-[var(--bg-input)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
          {resolvedChannelLabel}
        </span>
      </div>

      {/* Authentic Telegram Channel Message Bubble */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0F172A] text-white shadow-lg">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#172136] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="glow-cta flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold">
              P
            </span>
            <span className="truncate text-xs font-bold text-[#60A5FA]">
              {resolvedChannelLabel}
            </span>
          </div>
          <span className="shrink-0 text-[10px] text-slate-400">бот-пост</span>
        </div>

        <div className="relative h-40 w-full overflow-hidden bg-slate-950">
          {useParallax ? (
            <ParallaxCover
              src={imageUrl}
              alt={title}
              className="h-full w-full"
              interactive={false}
            />
          ) : (
            <img
              src={imageUrl || DEFAULT_COVER_URL}
              alt={title}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="space-y-2 p-3.5 text-[12px] leading-relaxed text-slate-100">
          <p className="font-bold text-white">
            ✨ РОЗЫГРЫШ: {title || 'Название вашего приза'}
          </p>

          {description.trim() && (
            <p className="line-clamp-3 whitespace-pre-line text-slate-300">
              {description.trim()}
            </p>
          )}

          {conditionLines.length > 0 && (
            <div className="space-y-0.5 text-slate-200">
              <p className="font-semibold text-white">📌 Условия участия:</p>
              {conditionLines.map((line, idx) => (
                <p key={`${line}-${idx}`} className="truncate text-sky-300">
                  • {line}
                </p>
              ))}
            </div>
          )}

          <div className="space-y-0.5 pt-0.5 text-slate-200">
            <p>
              🏆 Победителей: <strong className="text-white">{winnersCount}</strong>
            </p>
            <p>
              ⏰ Итоги: <strong className="text-white">{formattedEnd} МСК</strong>
            </p>
            <p className="inline-flex items-center gap-1 text-emerald-300">
              <ShieldGlassIcon className="h-3.5 w-3.5 shrink-0" />
              Автопроверка подписок и защита от ботов
            </p>
            {allowReferrals && (
              <p className="text-amber-200">
                🎡 Приглашай друзей — каждый друг открывает вращение в Рулетке удачи (+1..+5 билетов)!
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 text-[10px] italic text-slate-400">
            <span>Проведено через PRIZMA — кристально честные розыгрыши</span>
            <span className="inline-flex shrink-0 items-center gap-1 not-italic">
              <Eye className="h-3 w-3" /> 1.2K
            </span>
          </div>
        </div>
      </div>

      {/* Inline Telegram Bot Button */}
      <div className="mt-1.5 flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#1E293B] py-2.5 text-xs font-bold text-white shadow-sm">
        <span>🎁 Участвовать в розыгрыше</span>
        <ExternalLink className="h-3.5 w-3.5 text-sky-300" />
      </div>
    </div>
  );
};
