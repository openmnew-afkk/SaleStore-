import React, { useState } from 'react';
import type { StoryDialogueLine } from '../data/rpgCampaign';
import { soundEngine } from '../game/soundEngine';

interface StoryDialogueOverlayProps {
  title: string;
  lines: StoryDialogueLine[];
  onFinish: () => void;
}

export const StoryDialogueOverlay: React.FC<StoryDialogueOverlayProps> = ({
  title,
  lines,
  onFinish,
}) => {
  const [idx, setIdx] = useState(0);
  const current = lines[idx];
  if (!current) {
    onFinish();
    return null;
  }

  const isLeft = current.side === 'left';
  const isLast = idx >= lines.length - 1;

  const handleNext = () => {
    soundEngine.unlock();
    soundEngine.play('ui_click');
    if (isLast) onFinish();
    else setIdx((i) => i + 1);
  };

  return (
    <div
      onClick={handleNext}
      className="fixed inset-0 z-50 flex flex-col justify-end bg-[#05081A]/75 px-3 pb-8 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.play('ui_click');
          onFinish();
        }}
        className="sn-hud-pill fixed right-3 top-12 px-3 py-1 text-[10.5px] font-black text-[#FFF0B3]"
      >
        Пропустить ›
      </button>

      <div className="mx-auto w-full max-w-[440px] space-y-2">
        <p className="text-center text-[10px] font-black uppercase tracking-widest text-[#5CE7FF]">
          {title}
        </p>

        <div
          className={`flex items-end gap-2.5 ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
        >
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#E5B95C] bg-[#0D1633] shadow-[0_0_24px_rgba(92,231,255,0.35)]">
            <img
              src={current.avatar}
              alt={current.speaker}
              className="h-full w-full object-contain p-0.5"
            />
          </div>

          <div className="sn-window flex-1 p-3.5 text-left">
            <span className="inline-block rounded-full border border-[#E5B95C]/70 bg-[#142952] px-2.5 py-0.5 text-[10px] font-black text-[#FFF0B3]">
              {current.speaker}
            </span>
            <p className="mt-2 text-xs font-semibold leading-relaxed text-white">
              «{current.text}»
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[9.5px] font-bold text-[#B6C8EA]">
                {idx + 1} / {lines.length}
              </span>
              <span className="text-[10.5px] font-black text-[#5CE7FF]">
                {isLast ? 'В БОЙ! ▸' : 'Далее ▸'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
