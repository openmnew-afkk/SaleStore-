import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Flame,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { Match3TutorialModal } from './Match3TutorialModal';
import { useGame } from '../context/GameContext';
import { SQUAD_HEROES } from '../data/characters';
import {
  getLevelConfig,
  type InGameBoosterType,
} from '../data/levels';
import { getWinStreakBoosters } from '../lib/retentionState';
import {
  Match3Engine,
  type HapticEventKind,
  type Match3HudSnapshot,
} from '../game/match3Engine';
import {
  canvasPointToCell,
  preloadMatch3Sprites,
  renderMatch3Board,
} from '../game/match3Renderer';
import { soundEngine, type GameSoundEvent } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';

const TUTORIAL_STORAGE_KEY = 'star_nest_tutorial_seen_v1';

interface Match3ScreenProps {
  levelNumber: number;
  winStreak: number;
  chestWins: number;
  onLevelOutcome: (won: boolean) => void;
  onExitToLobby: () => void;
  onSwitchLevel: (nextLevel: number) => void;
}

const BOOSTER_BUTTONS: Array<{
  id: InGameBoosterType;
  label: string;
  hint: string;
  iconSrc: string;
}> = [
  {
    id: 'hammer',
    label: 'Молоток',
    hint: 'Нажмите на любую клетку, чтобы разбить её',
    iconSrc: '/assets/ui/icon_hammer.png',
  },
  {
    id: 'glove',
    label: 'Перчатка',
    hint: 'Поменяйте местами любые 2 соседние фишки без траты хода',
    iconSrc: '/assets/ui/icon_glove.png',
  },
  {
    id: 'shuffle',
    label: 'Микс',
    hint: 'Перемешивает кристаллы на поле',
    iconSrc: '/assets/ui/icon_shuffle.png',
  },
];

export const Match3Screen: React.FC<Match3ScreenProps> = ({
  levelNumber,
  winStreak,
  chestWins,
  onLevelOutcome,
  onExitToLobby,
  onSwitchLevel,
}) => {
  const { user, profile, completeLevel, consumeBooster, startLevel } = useGame();
  const levelConfig = useMemo(() => getLevelConfig(levelNumber), [levelNumber]);
  const companionHero = useMemo(
    () => SQUAD_HEROES[(levelConfig.level - 1) % SQUAD_HEROES.length],
    [levelConfig.level]
  );
  const isAdmin = user?.role === 'admin';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Match3Engine | null>(null);
  const pointerRef = useRef<{
    id: number;
    x: number;
    y: number;
    cell: { r: number; c: number } | null;
    swiped: boolean;
  } | null>(null);

  const [runNonce, setRunNonce] = useState(0);
  const [spritesReady, setSpritesReady] = useState(false);
  const [hud, setHud] = useState<Match3HudSnapshot>(() => ({
    level: levelConfig.level,
    title: levelConfig.title,
    movesLeft: levelConfig.moves,
    movesUsed: 0,
    score: 0,
    combo: 0,
    phase: 'idle',
    activeTool: null,
    bannerText: null,
    goals: levelConfig.goals.map((g) => ({
      type: g.type,
      target: g.target,
      remaining: g.target,
      label: g.label,
      sprite: g.sprite,
    })),
  }));

  const [endReward, setEndReward] = useState<{
    won: boolean;
    starsEarned: number;
    coinsEarned: number;
    score: number;
  } | null>(null);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== '1';
    } catch {
      return levelNumber === 1;
    }
  });
  const [actionError, setActionError] = useState<string | null>(null);

  const dismissTutorial = useCallback(() => {
    soundEngine.unlock();
    setShowTutorial(false);
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

  // Latest callbacks refs to avoid restarting engine when React state updates
  const hapticsEnabledRef = useRef(profile.settings_json.haptics);
  hapticsEnabledRef.current = profile.settings_json.haptics;

  const completeLevelRef = useRef(completeLevel);
  completeLevelRef.current = completeLevel;

  const consumeBoosterRef = useRef(consumeBooster);
  consumeBoosterRef.current = consumeBooster;

  const winStreakRef = useRef(winStreak);
  winStreakRef.current = winStreak;

  const onLevelOutcomeRef = useRef(onLevelOutcome);
  onLevelOutcomeRef.current = onLevelOutcome;

  useEffect(() => {
    let active = true;
    void preloadMatch3Sprites().then(() => {
      if (active) setSpritesReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setEndReward(null);
    setShowQuitConfirm(false);
    setActionError(null);

    const engine = new Match3Engine(levelConfig, {
      onHudChange: (snap) => {
        setHud(snap);
      },
      onHaptic: (kind: HapticEventKind) => {
        const enabled = hapticsEnabledRef.current;
        if (kind === 'success' || kind === 'warning' || kind === 'error') {
          hapticNotification(kind, enabled);
        } else {
          hapticImpact(kind, enabled);
        }
      },
      onSound: (event: GameSoundEvent, combo?: number) => {
        soundEngine.play(event, combo);
      },
      onBoosterConsumed: (booster) => {
        void consumeBoosterRef.current(booster);
      },
      onLevelEnd: (result) => {
        void completeLevelRef
          .current({
            levelNumber: levelConfig.level,
            won: result.won,
            movesLeft: result.movesLeft,
            score: result.score,
          })
          .then((reward) => {
            setEndReward({
              won: result.won,
              starsEarned: reward.starsEarned,
              coinsEarned: reward.coinsEarned,
              score: result.score,
            });
            onLevelOutcomeRef.current(result.won);
          });
      },
    });

    const streakBoosters = getWinStreakBoosters(winStreakRef.current);
    if (streakBoosters.length > 0) {
      engine.injectStartingBoosters(streakBoosters);
    }

    engineRef.current = engine;
    setHud(engine.getHudSnapshot());

    return () => {
      engineRef.current = null;
    };
  }, [levelConfig, runNonce]);

  // 60 FPS Canvas loop + HiDPI resize handling
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = 340;
    let cssH = 340;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const size = Math.max(240, Math.min(rect.width, rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = size;
      cssH = size;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(container);

    let rafId = 0;
    let prevMs = performance.now();

    const frame = (nowMs: number) => {
      const dt = (nowMs - prevMs) / 1000;
      prevMs = nowMs;

      const engine = engineRef.current;
      if (engine) {
        engine.update(dt);
        renderMatch3Board(ctx, cssW, cssH, engine, nowMs / 1000);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [spritesReady, levelConfig, runNonce]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;

    e.preventDefault();
    soundEngine.unlock();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture error
    }

    const rect = canvas.getBoundingClientRect();
    const cell = canvasPointToCell(
      e.clientX,
      e.clientY,
      rect,
      engine.rows,
      engine.cols
    );

    pointerRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      cell,
      swiped: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ptr = pointerRef.current;
    const engine = engineRef.current;
    if (!ptr || ptr.id !== e.pointerId || ptr.swiped || !ptr.cell || !engine) {
      return;
    }

    const dx = e.clientX - ptr.x;
    const dy = e.clientY - ptr.y;
    if (Math.hypot(dx, dy) < 18) return;

    ptr.swiped = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      engine.handleSwipe(ptr.cell.r, ptr.cell.c, 0, dx > 0 ? 1 : -1);
    } else {
      engine.handleSwipe(ptr.cell.r, ptr.cell.c, dy > 0 ? 1 : -1, 0);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ptr = pointerRef.current;
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!ptr || ptr.id !== e.pointerId) return;

    pointerRef.current = null;
    if (!ptr.swiped && ptr.cell && engine && canvas) {
      const rect = canvas.getBoundingClientRect();
      const upCell = canvasPointToCell(
        e.clientX,
        e.clientY,
        rect,
        engine.rows,
        engine.cols
      );
      if (upCell && upCell.r === ptr.cell.r && upCell.c === ptr.cell.c) {
        engine.handleTapCell(upCell.r, upCell.c);
      }
    }
  };

  const handlePointerCancel = () => {
    pointerRef.current = null;
  };

  const handleBoosterClick = (id: InGameBoosterType) => {
    const engine = engineRef.current;
    if (!engine) return;
    const count = profile.boosters_json[id] ?? 0;
    if (count <= 0 && !isAdmin) {
      hapticNotification('warning', profile.settings_json.haptics);
      setActionError('Бустер закончился — в следующих этапах откроется магазин!');
      window.setTimeout(() => setActionError(null), 2200);
      return;
    }

    if (id === 'shuffle') {
      engine.triggerShuffleBooster();
      return;
    }

    engine.setActiveTool(id);
  };

  const handleRequestExit = useCallback(() => {
    if (
      hud.movesUsed === 0 ||
      hud.phase === 'won' ||
      hud.phase === 'lost' ||
      hud.phase === 'bonus_rain'
    ) {
      onExitToLobby();
      return;
    }
    setShowQuitConfirm(true);
  }, [hud.movesUsed, hud.phase, onExitToLobby]);

  const handleConfirmAbandon = useCallback(async () => {
    setShowQuitConfirm(false);
    await completeLevel({
      levelNumber: levelConfig.level,
      won: false,
      movesLeft: 0,
      score: hud.score,
    });
    onExitToLobby();
  }, [completeLevel, hud.score, levelConfig.level, onExitToLobby]);

  const handleRetry = useCallback(async () => {
    const res = await startLevel(levelConfig.level);
    if (!res.ok) {
      setActionError(res.error || 'Недостаточно жизней');
      return;
    }
    setRunNonce((n) => n + 1);
  }, [levelConfig.level, startLevel]);

  const handleNextLevel = useCallback(async () => {
    const nextNum = levelConfig.level + 1;
    const res = await startLevel(nextNum);
    if (!res.ok) {
      setActionError(res.error || 'Недостаточно жизней');
      return;
    }
    onSwitchLevel(nextNum);
  }, [levelConfig.level, onSwitchLevel, startLevel]);

  const activeToolMeta = BOOSTER_BUTTONS.find((b) => b.id === hud.activeTool);
  const lowMoves = hud.movesLeft <= 5 && hud.phase === 'idle';
  const targetScore = Math.max(1200, levelConfig.moves * 110);
  const scorePct = Math.min(100, Math.round((hud.score / targetScore) * 100));
  const earnedScoreStars = scorePct >= 100 ? 3 : scorePct >= 65 ? 2 : scorePct >= 30 ? 1 : 0;
  const endDisplayStars = endReward?.won
    ? Math.max(1, Math.min(3, earnedScoreStars || 2))
    : 0;
  const companionSpeech = useMemo(() => {
    if (endReward?.won) {
      return companionHero.matchWinQuotes[
        levelConfig.level % companionHero.matchWinQuotes.length
      ];
    }
    if (lowMoves) {
      return companionHero.matchLowMovesQuotes[
        hud.movesLeft % companionHero.matchLowMovesQuotes.length
      ];
    }
    if (hud.combo >= 2) {
      return companionHero.matchComboQuotes[
        hud.combo % companionHero.matchComboQuotes.length
      ];
    }
    return companionHero.lobbyQuotes[0];
  }, [
    companionHero,
    endReward?.won,
    hud.combo,
    hud.movesLeft,
    levelConfig.level,
    lowMoves,
  ]);

  return (
    <div className="aura-shell relative flex h-[100dvh] w-full select-none flex-col overflow-hidden">
      {/* Luminous Starlight Sanctuary Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-md"
        style={{ backgroundImage: "url('/assets/rooms/living_room/base_v3_nebula.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C0720]/75 via-[#130C34]/60 to-[#090616]/90" />

      {/* Content Shell (respects Telegram native header & fullscreen safe area) */}
      <div
        style={{
          paddingTop: 'var(--app-safe-top)',
          paddingBottom: 'var(--app-safe-bottom)',
        }}
        className="relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col justify-between px-3"
      >
        {/* Top Match-3 HUD */}
        <header className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRequestExit}
              aria-label="Выйти на базу"
              className="aura-card flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white transition-transform active:scale-90"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="aura-card flex flex-1 items-center justify-between rounded-2xl px-3.5 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black tracking-tight text-white">
                    Уровень {hud.level}
                  </span>
                  {winStreak > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-orange-300/50 bg-orange-500/25 px-1.5 py-0.5 text-[9px] font-bold text-orange-200">
                      <Flame className="h-2.5 w-2.5 fill-current" />
                      ×{winStreak}
                    </span>
                  )}
                  {levelConfig.difficulty !== 'normal' && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${
                        levelConfig.difficulty === 'super_hard'
                          ? 'bg-rose-500/25 text-rose-300'
                          : 'bg-amber-500/25 text-[#F6D28B]'
                      }`}
                    >
                      {levelConfig.difficulty === 'super_hard'
                        ? 'Супер ×2⭐'
                        : 'Сложный ×2⭐'}
                    </span>
                  )}
                </div>
                <p className="truncate text-[10px] font-medium text-[var(--aura-muted)]">
                  {hud.title} · {hud.score.toLocaleString('ru-RU')} очк.
                </p>
              </div>

              <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#F6D28B]">
                <img
                  src="/assets/ui/icon_star.png"
                  alt="Звёзды"
                  className="h-4 w-4 object-contain"
                />
                <span>+{levelConfig.rewardStars}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                setShowTutorial(true);
              }}
              aria-label="Правила и подсказки"
              className="aura-card flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#F6D28B] transition-transform active:scale-90"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
          </div>

          {/* Goals & Moves Strip */}
          <div className="aura-card-gold flex items-center justify-between gap-2 rounded-3xl px-3.5 py-2.5">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              {hud.goals.map((g) => {
                const done = g.remaining === 0;
                return (
                  <div
                    key={g.type}
                    className={`flex items-center gap-1.5 rounded-2xl border px-2.5 py-1.5 transition-all ${
                      done
                        ? 'border-emerald-400/40 bg-emerald-500/20'
                        : 'border-white/10 bg-black/35'
                    }`}
                  >
                    <img
                      src={g.sprite}
                      alt={g.label}
                      className="h-6 w-6 object-contain drop-shadow"
                    />
                    {done ? (
                      <Check className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <span className="text-xs font-black text-white">
                        {g.remaining}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Moves Counter */}
            <div
              className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-3.5 py-1.5 transition-colors ${
                lowMoves
                  ? 'animate-pulse border-rose-400/60 bg-rose-500/25 text-rose-200'
                  : 'border-[#F6D28B]/40 bg-black/45 text-white'
              }`}
            >
              <span className="text-[9px] font-bold uppercase tracking-wider opacity-75">
                Ходы
              </span>
              <span className="text-xl font-black leading-none">
                {hud.movesLeft}
              </span>
            </div>
          </div>

          {/* 3-Star Glowing Score Progress Bar (Image 1 Style!) */}
          <div className="relative mx-1 flex items-center gap-2 pt-0.5">
            <div className="relative h-2.5 flex-1 rounded-full bg-black/55 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-amber-300 shadow-[0_0_10px_rgba(56,189,248,0.65)] transition-all duration-300"
                style={{ width: `${Math.max(4, scorePct)}%` }}
              />
              {(
                [
                  { pct: 30, lit: earnedScoreStars >= 1 },
                  { pct: 65, lit: earnedScoreStars >= 2 },
                  { pct: 98, lit: earnedScoreStars >= 3 },
                ] as const
              ).map((m, i) => (
                <Star
                  key={i}
                  style={{ left: `${m.pct}%` }}
                  className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 ${
                    m.lit
                      ? 'scale-110 fill-amber-300 text-amber-100 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                      : 'fill-[#2A1D4D] text-violet-300/45'
                  }`}
                />
              ))}
            </div>
          </div>
        </header>

        {/* Active Tool / Shuffle / Companion Helper Strip */}
        <div className="my-1 flex min-h-[34px] items-center justify-center">
          {actionError ? (
            <div className="rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-[11px] font-bold text-rose-200 backdrop-blur-md">
              {actionError}
            </div>
          ) : activeToolMeta ? (
            <div className="flex items-center gap-2 rounded-full border border-[#F6D28B]/45 bg-[#2A1D45]/90 px-3 py-1 text-[11px] font-bold text-[#F6D28B] backdrop-blur-md">
              <span>{activeToolMeta.hint}</span>
              <button
                type="button"
                onClick={() => engineRef.current?.setActiveTool(null)}
                className="rounded-full bg-white/10 p-0.5 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : hud.bannerText ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F6D28B]/45 bg-[#F6D28B]/20 px-3.5 py-1 text-[11px] font-extrabold text-[#F6D28B] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{hud.bannerText}</span>
            </div>
          ) : (
            <div className="flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-black/35 px-2.5 py-1 backdrop-blur-md">
              {companionHero.avatar && (
                <img
                  src={companionHero.avatar}
                  alt={companionHero.name}
                  className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-[#F6D28B]/60"
                />
              )}
              <span className="truncate text-[10px] font-bold text-white/90">
                <strong style={{ color: companionHero.accentHex }}>
                  {companionHero.name}:
                </strong>{' '}
                {companionSpeech}
              </span>
            </div>
          )}
        </div>

        {/* Central 60 FPS Canvas Board */}
        <div
          ref={containerRef}
          className="relative flex min-h-0 flex-1 items-center justify-center"
        >
          <div className="aura-card relative flex items-center justify-center rounded-[28px] p-1.5">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              style={{ touchAction: 'none' }}
              className="block cursor-pointer rounded-[22px]"
            />
          </div>
        </div>

        {/* Bottom In-Game Boosters Dock */}
        <footer className="mt-2 grid grid-cols-3 gap-2">
          {BOOSTER_BUTTONS.map(({ id, label, iconSrc }) => {
            const count = profile.boosters_json[id] ?? 0;
            const isSelected = hud.activeTool === id;
            const usable = count > 0 || isAdmin;

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleBoosterClick(id)}
                className={`playrix-square-btn relative flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-semibold ${
                  isSelected
                    ? 'border-violet-300/80 text-white shadow-[0_0_20px_rgba(167,139,250,0.55)]'
                    : usable
                    ? 'text-white'
                    : 'opacity-50 text-violet-200/70'
                }`}
              >
                <img
                  src={iconSrc}
                  alt={label}
                  className="h-6 w-6 shrink-0 object-contain drop-shadow"
                />
                <span className="truncate">{label}</span>
                <span className="rounded-full bg-black/45 px-1.5 py-0.5 text-[10px] font-black text-[#F6D28B]">
                  {count > 0 ? count : isAdmin ? '∞' : '0'}
                </span>
              </button>
            );
          })}
        </footer>
      </div>

      {/* Win / Loss Modal with Radiant 3-Star Victory / Defeat Ribbon */}
      {endReward && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-5 backdrop-blur-md">
          <div className="aura-card-gold relative w-full max-w-[360px] space-y-4 overflow-visible rounded-[30px] px-5 pb-6 pt-12 text-center">
            {/* Radiant Star Burst Behind Ribbon */}
            {endReward.won && (
              <div className="star-ray-burst pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full" />
            )}

            {/* Floating 3-Star Header Crown + Victory / Defeat Ribbon */}
            <div className="absolute -top-11 inset-x-0 flex flex-col items-center">
              <div className="flex items-end justify-center gap-1.5">
                {[1, 2, 3].map((n) => {
                  const lit = endDisplayStars >= n;
                  const isCenter = n === 2;
                  return (
                    <Star
                      key={n}
                      className={`${
                        isCenter ? 'h-12 w-12 -mb-0.5' : 'h-9 w-9'
                      } transition-all duration-500 ${
                        lit
                          ? 'fill-amber-300 text-yellow-100 drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]'
                          : 'fill-[#2B1F4A] text-[#5B4782] opacity-85'
                      }`}
                    />
                  );
                })}
              </div>
              <div className={endReward.won ? 'victory-ribbon -mt-2' : 'defeat-ribbon -mt-2'}>
                <span className="text-lg font-black uppercase tracking-wide">
                  {endReward.won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}
                </span>
              </div>
            </div>

            <div className="relative pt-3">
              <p className="text-xs font-semibold text-violet-100/85">
                {endReward.won
                  ? `Уровень ${levelConfig.level} пройден · ${endReward.score.toLocaleString('ru-RU')} очк.`
                  : `Ходы закончились · Жизней в запасе: ${profile.lives}/5`}
              </p>
            </div>

            {endReward.won && (
              <div className="relative space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-violet-300/25 bg-white/5 p-3">
                    <div className="flex items-center justify-center gap-1.5 text-lg font-black text-amber-200">
                      <img
                        src="/assets/ui/icon_star.png"
                        alt="Звёзды"
                        className="h-5 w-5 object-contain"
                      />
                      <span>+{endReward.starsEarned}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-semibold text-violet-200/70">
                      Звёзды энергии
                    </p>
                  </div>

                  <div className="rounded-2xl border border-violet-300/25 bg-white/5 p-3">
                    <div className="flex items-center justify-center gap-1.5 text-lg font-black text-amber-200">
                      <img
                        src="/assets/ui/icon_coin.png"
                        alt="Монеты"
                        className="h-5 w-5 object-contain"
                      />
                      <span>+{endReward.coinsEarned}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-semibold text-violet-200/70">
                      Монеты
                    </p>
                  </div>
                </div>

                {/* Live Retention Hook: Win Streak + Chest + STAR PASS XP */}
                <div className="space-y-1.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-left">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-emerald-200">
                      <Trophy className="h-3.5 w-3.5" />
                      Сундук побед: {Math.min(3, chestWins)}/3
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-orange-200">
                      <Flame className="h-3 w-3 fill-current" />
                      Серия ×{winStreak}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 transition-all duration-500"
                      style={{ width: `${Math.min(100, (chestWins / 3) * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5 text-[9.5px] font-semibold text-amber-200/95">
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3 w-3 fill-amber-300 text-amber-300" />
                      +1 опыт STAR PASS
                    </span>
                    <span className="text-violet-100/70">
                      {chestWins >= 3 ? 'Сундук готов!' : 'Бустеры на старте'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {endReward.won ? (
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className="playrix-btn-violet flex h-[52px] w-full items-center justify-center gap-2 px-5 text-sm font-bold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Уровень {levelConfig.level + 1}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleRetry()}
                  className="playrix-btn-amber flex h-[52px] w-full items-center justify-center gap-2 px-5 text-sm font-bold"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Попробовать снова</span>
                </button>
              )}

              <button
                type="button"
                onClick={onExitToLobby}
                className="neo-btn-glass flex h-[48px] w-full items-center justify-center gap-2 px-5 text-xs font-semibold text-white"
              >
                <img
                  src="/assets/ui/icon_rooms.png"
                  alt="На базу"
                  className="h-5 w-5 object-contain"
                />
                <span>В Святилище</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quit Confirmation Modal */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-5 backdrop-blur-md">
          <div className="aura-card w-full max-w-[340px] space-y-4 rounded-[28px] p-5 text-center">
            <h3 className="text-lg font-black text-white">Выйти из уровня?</h3>
            <p className="text-xs leading-relaxed text-[var(--aura-muted)]">
              {isAdmin
                ? 'Текущий прогресс уровня будет сброшен.'
                : 'Вы уже начали партию — выход спишет 1 жизнь.'}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                className="playrix-btn-violet h-[46px] px-4 text-xs font-bold"
              >
                Играть
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmAbandon()}
                className="playrix-btn-red h-[46px] text-xs font-semibold"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Tutorial Modal */}
      {showTutorial && <Match3TutorialModal onClose={dismissTutorial} />}
    </div>
  );
};
