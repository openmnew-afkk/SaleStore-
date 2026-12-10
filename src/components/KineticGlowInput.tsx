import React, { useEffect, useRef, useState } from 'react';

interface KineticGlowInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
  rows?: number;
  className?: string;
  glowHint?: string;
}

export const KineticGlowInput: React.FC<KineticGlowInputProps> = ({
  value,
  onChange,
  placeholder,
  maxLength,
  multiline = false,
  rows = 3,
  className = '',
  glowHint,
}) => {
  const [pulseKey, setPulseKey] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [focused, setFocused] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const triggerTypingGlow = () => {
    setPulseKey((k) => k + 1);
    setIsTyping(true);
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      setIsTyping(false);
    }, 620);
  };

  const handleValueChange = (next: string) => {
    triggerTypingGlow();
    onChange(next);
  };

  const tailWindow = value.slice(-28);
  const splitIdx = Math.max(0, tailWindow.length - 5);
  const calmPrefix = tailWindow.slice(0, splitIdx);
  const hotLetters = tailWindow.slice(splitIdx);

  return (
    <div className="space-y-1.5">
      <div
        className={`relative rounded-2xl p-[1.5px] transition-all duration-300 ${
          isTyping
            ? 'bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#E8C4A2] shadow-[0_0_24px_-4px_rgba(124,77,255,0.62)]'
            : focused
            ? 'bg-gradient-to-r from-[#38BDF8]/70 via-[#8B5CF6]/70 to-[#E8C4A2]/70 shadow-[0_0_16px_-6px_rgba(124,77,255,0.4)]'
            : 'bg-transparent'
        }`}
      >
        {multiline ? (
          <textarea
            rows={rows}
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => handleValueChange(e.target.value)}
            className={`glass-input w-full resize-none rounded-[15px] px-3.5 py-3 text-sm font-medium ${className}`}
          />
        ) : (
          <input
            type="text"
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => handleValueChange(e.target.value)}
            className={`glass-input w-full rounded-[15px] px-3.5 py-3 text-sm font-medium ${className}`}
          />
        )}
      </div>

      {/* Yandex-Music-Style Kinetic Illuminated Typography Ribbon */}
      {focused && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0 flex-1 truncate text-[11px] font-semibold">
            {value.length > 0 ? (
              <>
                <span className="text-[var(--text-secondary)]">
                  {value.length > 28 ? '…' : ''}
                  {calmPrefix}
                </span>
                <span
                  key={pulseKey}
                  className="kinetic-letter-glow inline-block font-bold"
                >
                  {hotLetters}
                </span>
              </>
            ) : (
              <span className="text-[var(--text-secondary)] opacity-75">
                {glowHint || 'Начните вводить текст — буквы засветятся'}
              </span>
            )}
          </div>
          {maxLength && (
            <span className="shrink-0 text-[10px] font-bold tabular-nums text-[var(--text-secondary)]">
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
