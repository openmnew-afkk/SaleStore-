import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { Match3TutorialModal } from './Match3TutorialModal';
import { CornerDiamond } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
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
const EXTRA_MOVES_COST = 120;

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

const CREW_MEDALLIONS = [
  {
    id: 'kvint',
    name: 'Квинт',
    color: '#FF7A59',
    img: '/assets/characters/medallion_kvint.png',
    quote: 'Скрести Ракета + Бомба — снесём полполя!',
  },
  {
    id: 'sola',
    name: 'Сола',
    color: '#F6D28B',
    img: '/assets/characters/medallion_sola.png',
    quote: 'Смотри в нижние ряды — там прячутся каскады!',
  },
  {
    id: 'bron',
    name: 'Брон',
    color: '#A78BFA',
    img: '/assets/characters/medallion_bron.png',
    quote: '4 в ряд дадут ракету, я прикрою!',
  },
  {
    id: 'keks',
    name: 'Кекс',
    color: '#38F2FF',
    img: '/assets/characters/medallion_keks.png',
    quote: 'Буль-буль! Собирай звёзды, я болею за тебя!',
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
  const { user, profile, completeLevel, consumeBooster, startLevel, grantReward } =
    useGame();
  const levelConfig = useMemo(() => getLevelConfig(levelNumber), [levelNumber]);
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

  const [winReward, setWinReward] = useState<{
    starsEarned: number;
    coinsEarned: number;
    score: number;
  } | null>(null);
  const [outOfMovesPending, setOutOfMovesPending] = useState<{
    score: number;
  } | null>(null);
  const [selectedCrewIdx, setSelectedCrewIdx] = useState(3);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [musicVol, setMusicVol] = useState(() =>
    Math.round(soundEngine.getMusicVolume() * 100)
  );
  const [sfxVol, setSfxVol] = useState(() =>
    Math.round(soundEngine.getSfxVolume() * 100)
  );
  const [showTutorial, setShowTutorial] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== '1';
    } catch {
      return levelNumber === 1;
    }
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [crewToast, setCrewToast] = useState<string | null>(null);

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
    setWinReward(null);
    setOutOfMovesPending(null);
    setShowPauseModal(false);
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
        if (result.won) {
          void completeLevelRef
            .current({
              levelNumber: levelConfig.level,
              won: true,
              movesLeft: result.movesLeft,
              score: result.score,
            })
            .then((reward) => {
              setWinReward({
                starsEarned: reward.starsEarned,
                coinsEarned: reward.coinsEarned,
                score: result.score,
              });
              onLevelOutcomeRef.current(true);
            });
        } else {
          // Defer finalizing loss so player can choose "+5 Moves" for 95 coins!
          setOutOfMovesPending({ score: result.score });
        }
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
      const size = Math.max(240, Math.min(rect.width - 14, rect.height - 14));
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
    if (!canvas || !engine || outOfMovesPending || winReward || showPauseModal) return;

    e.preventDefault();
    soundEngine.unlock();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const rect = canvas.getBoundingClientRect();
    const cell = canvasPointToCell(e.clientX, e.clientY, rect, engine.rows, engine.cols);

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
    if (!ptr || ptr.id !== e.pointerId || ptr.swiped || !ptr.cell || !engine) return;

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
      setActionError('Бустер закончился — загляните в Звёздный Магазин!');
      window.setTimeout(() => setActionError(null), 2200);
      return;
    }

    if (id === 'shuffle') {
      engine.triggerShuffleBooster();
      return;
    }

    engine.setActiveTool(id);
  };

  const finalizeLossAndRetry = useCallback(async () => {
    const hadMoves = Boolean(outOfMovesPending) || hud.movesUsed > 0;
    const lossScore = outOfMovesPending?.score ?? hud.score;
    setOutOfMovesPending(null);
    setShowPauseModal(false);
    if (!hadMoves) {
      // Zero moves used — free instant restart without burning life or streak!
      setRunNonce((n) => n + 1);
      return;
    }
    await completeLevel({
      levelNumber: levelConfig.level,
      won: false,
      movesLeft: 0,
      score: lossScore,
    });
    onLevelOutcome(false);
    const res = await startLevel(levelConfig.level);
    if (!res.ok) {
      setActionError(res.error || 'Недостаточно жизней');
      onExitToLobby();
      return;
    }
    setRunNonce((n) => n + 1);
  }, [
    completeLevel,
    hud.movesUsed,
    hud.score,
    levelConfig.level,
    onExitToLobby,
    onLevelOutcome,
    outOfMovesPending,
    startLevel,
  ]);

  const finalizeLossAndExit = useCallback(async () => {
    const shouldFinalize = Boolean(outOfMovesPending) || hud.movesUsed > 0;
    const lossScore = outOfMovesPending?.score ?? hud.score;
    setOutOfMovesPending(null);
    setShowPauseModal(false);
    if (shouldFinalize && !winReward) {
      await completeLevel({
        levelNumber: levelConfig.level,
        won: false,
        movesLeft: 0,
        score: lossScore,
      });
      onLevelOutcome(false);
    }
    onExitToLobby();
  }, [
    completeLevel,
    hud.movesUsed,
    hud.score,
    levelConfig.level,
    onExitToLobby,
    onLevelOutcome,
    outOfMovesPending,
    winReward,
  ]);

  const handleBuyExtraMoves = () => {
    if (!isAdmin && profile.coins < EXTRA_MOVES_COST) {
      soundEngine.play('invalid');
      setActionError(`Нужно ${EXTRA_MOVES_COST} монет (у вас ${profile.coins})`);
      window.setTimeout(() => setActionError(null), 2400);
      return;
    }
    if (!isAdmin) {
      grantReward({ coins: -EXTRA_MOVES_COST });
    }
    setOutOfMovesPending(null);
    engineRef.current?.addExtraMoves(5);
  };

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
  const earnedScoreStars =
    scorePct >= 100 ? 3 : scorePct >= 65 ? 2 : scorePct >= 30 ? 1 : 0;
  const endDisplayStars = winReward
    ? Math.max(1, Math.min(3, earnedScoreStars || 2))
    : 0;

  return (
    <div className="sn-nebula-bg relative flex h-[100dvh] w-full select-none flex-col overflow-hidden">
      {/* Subtle Starfield Speckles */}
      <div
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 14% 22%, #FFFFFF 100%, transparent), radial-gradient(1.5px 1.5px at 78% 12%, #C4B5FD 100%, transparent), radial-gradient(2px 2px at 42% 8%, #FDE68A 100%, transparent), radial-gradient(1.5px 1.5px at 88% 48%, #7DD3FC 100%, transparent), radial-gradient(1.5px 1.5px at 22% 86%, #FFFFFF 100%, transparent), radial-gradient(2px 2px at 66% 90%, #FDE68A 100%, transparent), radial-gradient(1px 1px at 56% 24%, #FFFFFF 100%, transparent)',
        }}
      />

      {/* Content Shell */}
      <div
        style={{
          paddingTop: 'var(--app-safe-top)',
          paddingBottom: 'var(--app-safe-bottom)',
        }}
        className="relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col justify-between px-3"
      >
        {/* === TOP HEADER (Exact Photo 3 Architecture!) === */}
        <header className="space-y-2">
          {/* Mini Row: Level Hex Badge Left | Pause Circle Right */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="sn-header-plaque py-1 px-4">
                <span className="sn-gold-text text-xs font-black tracking-wide">
                  УР. {hud.level}
                </span>
              </div>
              {winStreak > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-300/60 bg-orange-500/35 px-2 py-0.5 text-[10px] font-black text-amber-100 shadow">
                  <Flame className="h-3 w-3 fill-current" />×{winStreak}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  setShowTutorial(true);
                }}
                aria-label="Подсказки"
                className="sn-circle-btn sn-circle-teal h-9 w-9"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  setShowPauseModal(true);
                }}
                aria-label="Пауза"
                className="sn-circle-btn sn-circle-blue h-9 w-9"
              >
                <Pause className="h-4 w-4 fill-current" />
              </button>
            </div>
          </div>

          {/* Photo 3 Main HUD Banner: TARGET | Orbital MOVES Ring | 4 Crew Medallions */}
          <div className="relative mb-3.5 mt-2 pt-2">
            <div className="sn-card-inset relative grid grid-cols-[1fr_72px_1fr] items-center gap-1 rounded-[18px] px-1.5 py-2">
              {/* Left Wing: TARGET */}
              <div className="relative flex min-w-0 items-center">
                <span className="pointer-events-none absolute -top-4 left-0.5 rounded-full border border-[#E6BC61] bg-gradient-to-b from-[#1E5673] to-[#113149] px-1.5 py-[1px] text-[7.5px] font-black uppercase tracking-wider text-amber-200 shadow">
                  Цели
                </span>
                <div className="flex flex-nowrap items-center gap-1 overflow-x-auto pt-0.5 no-scrollbar">
                  {hud.goals.map((g) => {
                    const done = g.remaining === 0;
                    const compact = hud.goals.length >= 3;
                    return (
                      <div
                        key={g.type}
                        className={`flex shrink-0 flex-col items-center justify-center rounded-xl border px-1 py-0.5 ${
                          done
                            ? 'border-emerald-300/70 bg-emerald-500/25'
                            : 'border-cyan-300/30 bg-[#081C30]/80'
                        }`}
                      >
                        <img
                          src={g.sprite}
                          alt={g.label}
                          className={`${compact ? 'h-5 w-5' : 'h-6 w-6'} object-contain drop-shadow`}
                        />
                        {done ? (
                          <Check className="h-3 w-3 text-emerald-300 stroke-[3]" />
                        ) : (
                          <span className="text-[9.5px] font-black leading-tight text-white">
                            ×{g.remaining}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Center Spacer for Protruding Orbital Moves Ring */}
              <div className="relative h-12" />

              {/* Protruding Golden Orbital MOVES Ring */}
              <div
                className={`sn-orbital-moves pointer-events-none absolute left-1/2 top-1/2 z-10 h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 ${
                  lowMoves ? 'animate-pulse ring-2 ring-rose-400' : ''
                }`}
              >
                <span className="pointer-events-none absolute -top-1.5 h-2 w-2 rotate-45 border border-[#FFF2B2] bg-[#38E0F0] shadow-[0_0_6px_#38E0F0]" />
                <span className="pointer-events-none absolute -bottom-1.5 h-2 w-2 rotate-45 border border-[#FFF2B2] bg-[#38E0F0] shadow-[0_0_6px_#38E0F0]" />
                <span className="text-[8px] font-black uppercase tracking-wider text-amber-200">
                  Ходы
                </span>
                <span
                  className={`text-[26px] font-black leading-none ${
                    lowMoves ? 'text-rose-300' : 'sn-gold-text'
                  }`}
                >
                  {hud.movesLeft}
                </span>
              </div>

              {/* Right Wing: 4 Gold-Framed Crew Medallions (Compact for 360px!) */}
              <div className="flex items-center justify-end -space-x-2">
                {CREW_MEDALLIONS.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.play('ui_click');
                      setSelectedCrewIdx(idx);
                      setCrewToast(`${m.name}: ${m.quote}`);
                      window.setTimeout(() => setCrewToast(null), 2800);
                    }}
                    aria-label={m.name}
                    className={`relative h-8 w-8 shrink-0 rounded-full transition-transform active:scale-90 ${
                      selectedCrewIdx === idx ? 'z-10 scale-105' : ''
                    }`}
                  >
                    <img
                      src={m.img}
                      alt={m.name}
                      className="h-full w-full object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Slim 3-Star Glowing Score Bar (Clean gap below orbital ring!) */}
          <div className="relative mx-2 flex items-center gap-2 pt-1">
            <div className="relative h-2 flex-1 rounded-full border border-[#E6BC61]/45 bg-[#081A2E]/90 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 shadow-[0_0_8px_rgba(56,224,240,0.65)] transition-all duration-300"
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
                  className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 transition-transform ${
                    m.lit
                      ? 'scale-110 fill-amber-300 text-yellow-100 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                      : 'fill-[#132944] text-[#5B7694]'
                  }`}
                />
              ))}
            </div>
            <span className="shrink-0 text-[10px] font-black text-amber-200">
              {hud.score.toLocaleString('ru-RU')}
            </span>
          </div>
        </header>

        {/* Active Tool / Banner / Crew Quote Strip */}
        <div className="my-1 flex min-h-[28px] items-center justify-center">
          {actionError ? (
            <div className="rounded-full border border-rose-300/60 bg-rose-600/35 px-3 py-0.5 text-[10.5px] font-bold text-rose-100 backdrop-blur-md">
              {actionError}
            </div>
          ) : activeToolMeta ? (
            <div className="flex items-center gap-2 rounded-full border border-amber-300/60 bg-[#12334C]/92 px-3 py-0.5 text-[10.5px] font-bold text-amber-100 backdrop-blur-md">
              <span>{activeToolMeta.hint}</span>
              <button
                type="button"
                onClick={() => engineRef.current?.setActiveTool(null)}
                className="rounded-full bg-white/15 p-0.5 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : hud.bannerText ? (
            <div className="inline-flex items-center gap-1 rounded-full border border-amber-300/65 bg-amber-500/25 px-3 py-0.5 text-[10.5px] font-black text-amber-100 backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              <span>{hud.bannerText}</span>
            </div>
          ) : crewToast ? (
            <div className="max-w-full truncate rounded-full border border-cyan-300/40 bg-[#0D2842]/88 px-3 py-0.5 text-[10px] font-bold text-cyan-100 backdrop-blur-md">
              {crewToast}
            </div>
          ) : null}
        </div>

        {/* === CENTRAL 60 FPS BOARD IN PHOTO 3 GOLD-TEAL FILIGREE FRAME === */}
        <div
          ref={containerRef}
          className="relative flex min-h-0 flex-1 items-center justify-center"
        >
          <div className="sn-board-frame relative flex items-center justify-center p-1.5">
            <CornerDiamond className="-left-2 -top-2" color="#38E0F0" />
            <CornerDiamond className="-right-2 -top-2" color="#38E0F0" />
            <CornerDiamond className="-bottom-2 -left-2" color="#38E0F0" />
            <CornerDiamond className="-bottom-2 -right-2" color="#38E0F0" />
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              style={{ touchAction: 'none' }}
              className="block cursor-pointer rounded-[16px]"
            />
          </div>
        </div>

        {/* === BOTTOM BOOSTER DOCK (Exact Photo 3 Medallions + Settings Gear!) === */}
        <footer className="mt-2 flex items-center justify-between gap-2.5 px-1">
          <div className="sn-card-inset flex flex-1 items-center justify-around rounded-[22px] px-2 py-1.5">
            {BOOSTER_BUTTONS.map(({ id, label, iconSrc }) => {
              const count = profile.boosters_json[id] ?? 0;
              const isSelected = hud.activeTool === id;
              const usable = count > 0 || isAdmin;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleBoosterClick(id)}
                  aria-label={label}
                  className={`relative flex h-[54px] w-[54px] items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${
                    isSelected
                      ? 'border-cyan-200 bg-gradient-to-b from-cyan-500/65 to-blue-800/80 shadow-[0_0_20px_rgba(56,224,240,0.85)]'
                      : usable
                      ? 'border-[#E6BC61] bg-gradient-to-b from-[#1F5678] to-[#0C2640] shadow-[0_4px_10px_rgba(0,0,0,0.65)]'
                      : 'border-[#E6BC61]/40 bg-[#0D2138]/70 opacity-60'
                  }`}
                >
                  <img
                    src={iconSrc}
                    alt={label}
                    className="h-9 w-9 object-contain drop-shadow"
                  />
                  <span className="absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-[#FFF2B2] bg-gradient-to-b from-[#F5B632] to-[#B96E08] px-1 text-[9.5px] font-black text-white shadow">
                    ×{count > 0 ? count : isAdmin ? '∞' : '0'}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShowPauseModal(true);
            }}
            aria-label="Меню уровня"
            className="sn-circle-btn sn-circle-teal h-12 w-12 shrink-0"
          >
            <img
              src="/assets/ui/icon_settings.png"
              alt="Настройки"
              className="h-8 w-8 object-contain"
            />
          </button>
        </footer>
      </div>

      {/* === PAUSE / SETTINGS OVERLAY === */}
      {showPauseModal && (
        <div
          onClick={() => setShowPauseModal(false)}
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/75 px-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sn-window relative w-full max-w-[330px] space-y-4 px-5 pb-5 pt-8 text-center"
          >
            <CornerDiamond className="-left-2 -top-2" color="#38E0F0" />
            <CornerDiamond className="-right-2 -top-2" color="#38E0F0" />
            <CornerDiamond className="-bottom-2 -left-2" color="#E5B95C" />
            <CornerDiamond className="-bottom-2 -right-2" color="#E5B95C" />

            <div className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center">
              <div className="sn-header-plaque">
                <span className="sn-gold-text text-sm font-black uppercase">
                  ПАУЗА
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPauseModal(false)}
              className="sn-circle-btn sn-circle-red absolute -right-2.5 -top-3 h-9 w-9"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            {/* Quick Audio Sliders */}
            <div className="sn-card-inset space-y-2.5 rounded-2xl p-3 text-left">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-cyan-100">
                    <img src="/assets/ui/icon_sound.png" alt="Звук" className="h-4 w-4 object-contain" />
                    Эффекты
                  </span>
                  <span className="text-amber-200">{sfxVol}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSfxVol(v);
                    soundEngine.setSfxVolume(v / 100);
                  }}
                  className="game-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-cyan-100">Музыка</span>
                  <span className="text-amber-200">{musicVol}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={musicVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMusicVol(v);
                    soundEngine.setMusicVolume(v / 100);
                  }}
                  className="game-slider"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowPauseModal(false)}
                className="sn-btn-green flex h-11 w-full items-center justify-center gap-2 text-sm uppercase"
              >
                <Play className="h-4 w-4 fill-current" />
                Продолжить
              </button>
              <button
                type="button"
                onClick={() => void finalizeLossAndRetry()}
                className="sn-btn-blue flex h-11 w-full items-center justify-center gap-2 text-sm uppercase"
              >
                <RotateCcw className="h-4 w-4" />
                Заново
              </button>
              <button
                type="button"
                onClick={() => void finalizeLossAndExit()}
                className="sn-btn-red flex h-10 w-full items-center justify-center gap-2 text-xs uppercase"
              >
                В Святилище
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === PHOTO 4 WINDOW 1: VICTORY! (Keks Celebration + Gold Ribbon!) === */}
      {winReward && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/80 px-4 backdrop-blur-md">
          <div className="sn-window relative w-full max-w-[350px] space-y-3.5 px-5 pb-5 pt-11 text-center">
            <CornerDiamond className="-left-2 -top-2" color="#FACC15" />
            <CornerDiamond className="-right-2 -top-2" color="#FACC15" />
            <CornerDiamond className="-bottom-2 -left-2" color="#38E0F0" />
            <CornerDiamond className="-bottom-2 -right-2" color="#38E0F0" />

            {/* Radiant Star Burst */}
            <div className="star-ray-burst pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full" />

            {/* Floating 3 Golden Stars + Ribbon */}
            <div className="pointer-events-none absolute -top-12 inset-x-0 flex flex-col items-center">
              <div className="flex items-end justify-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`${n === 2 ? 'h-12 w-12' : 'h-9 w-9'} ${
                      endDisplayStars >= n
                        ? 'fill-amber-300 text-yellow-100 drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]'
                        : 'fill-[#1F2D4A] text-[#5B7694]'
                    }`}
                  />
                ))}
              </div>
              <div className="sn-victory-ribbon -mt-2">
                <span className="text-lg font-black uppercase tracking-wide">
                  ПОБЕДА!
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onExitToLobby}
              aria-label="Закрыть"
              className="sn-circle-btn sn-circle-blue absolute -right-2.5 -top-3 z-30 h-9 w-9"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            {/* Joyful Keks Mascot */}
            <img
              src="/assets/characters/keks_celebrate.png"
              alt="Кекс радуется победе"
              className="hero-podium-float relative mx-auto h-32 w-32 object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.65)]"
            />

            {/* Score Plaque */}
            <div className="sn-header-plaque mx-auto py-1.5 px-6">
              <span className="sn-gold-text text-sm font-black tracking-wide">
                СЧЁТ: {winReward.score.toLocaleString('ru-RU')}
              </span>
            </div>

            {/* Rewards Inset Box */}
            <div className="sn-card-inset space-y-2 rounded-2xl p-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-200/90">
                Награды
              </p>
              <div className="flex items-center justify-center gap-6">
                <div className="flex flex-col items-center">
                  <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-10 w-10 object-contain drop-shadow" />
                  <span className="mt-0.5 text-sm font-black text-amber-200">
                    +{winReward.coinsEarned}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-10 w-10 object-contain drop-shadow" />
                  <span className="mt-0.5 text-sm font-black text-violet-200">
                    +{winReward.starsEarned}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Trophy className="h-3.5 w-3.5" />
                  Сундук: {Math.min(3, chestWins)}/3
                </span>
                <span className="inline-flex items-center gap-1 text-amber-200">
                  <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  +1 STAR PASS
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => void handleNextLevel()}
                aria-label={`Далее · Уровень ${levelConfig.level + 1}`}
                className="sn-btn-img w-full"
              >
                <img
                  src="/assets/ui/btn_ru_next.png"
                  alt="ДАЛЕЕ"
                  className="h-12 w-auto object-contain"
                />
              </button>
              <button
                type="button"
                onClick={onExitToLobby}
                className="sn-btn-blue flex h-10 w-full items-center justify-center gap-2 text-xs uppercase"
              >
                На карту · Ур. {levelConfig.level + 1}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === PHOTO 4 WINDOW 2: OUT OF MOVES! (+5 Moves for 95 coins!) === */}
      {outOfMovesPending && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/80 px-4 backdrop-blur-md">
          <div className="sn-window relative w-full max-w-[350px] space-y-4 px-5 pb-5 pt-10 text-center">
            <CornerDiamond className="-left-2 -top-2" color="#C084FC" />
            <CornerDiamond className="-right-2 -top-2" color="#C084FC" />
            <CornerDiamond className="-bottom-2 -left-2" color="#E5B95C" />
            <CornerDiamond className="-bottom-2 -right-2" color="#E5B95C" />

            <div className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center">
              <div className="sn-header-plaque-crimson">
                <span className="sn-gold-text text-sm font-black uppercase tracking-wide">
                  ХОДЫ ЗАКОНЧИЛИСЬ!
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void finalizeLossAndExit()}
              aria-label="Выйти"
              className="sn-circle-btn sn-circle-red absolute -right-2.5 -top-3 z-30 h-9 w-9"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            <img
              src="/assets/ui/icon_broken_heart.png"
              alt="Закончились ходы"
              className="mx-auto h-28 w-28 object-contain drop-shadow-[0_10px_22px_rgba(244,63,94,0.45)]"
            />

            <div className="space-y-1">
              <p className="text-sm font-extrabold text-white">
                +5 ходов спасут уровень!
              </p>
              <p className="text-[11px] font-medium text-cyan-100/75">
                Ваш баланс: <strong className="text-amber-200">{profile.coins}</strong> монет
              </p>
            </div>

            {/* Decorative Row of 3 Power-Up Icons */}
            <div className="flex items-center justify-center gap-4">
              <img src="/assets/match3/star_gem_gold.png" alt="Звезда" className="h-10 w-10 object-contain drop-shadow" />
              <img src="/assets/match3/star_booster_rocket.png" alt="Ракета" className="h-11 w-11 object-contain drop-shadow" />
              <img src="/assets/ui/icon_hammer.png" alt="Молоток" className="h-10 w-10 object-contain drop-shadow" />
            </div>

            {actionError && (
              <p className="rounded-xl border border-rose-300/45 bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-100">
                {actionError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleBuyExtraMoves}
                className="sn-btn-gold flex h-12 flex-col items-center justify-center leading-tight"
              >
                <span className="text-xs font-black uppercase">+5 ходов</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-black">
                  <img src="/assets/ui/icon_coin.png" alt="М" className="h-3.5 w-3.5 object-contain" />
                  {isAdmin ? 'ADMIN' : EXTRA_MOVES_COST}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void finalizeLossAndRetry()}
                aria-label="Повтор"
                className="sn-btn-img flex h-12 items-center justify-center"
              >
                <img
                  src="/assets/ui/btn_ru_retry.png"
                  alt="ПОВТОР"
                  className="h-12 w-auto object-contain"
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void finalizeLossAndExit()}
              className="text-[11px] font-bold text-cyan-200/80 underline-offset-2 hover:underline"
            >
              Выйти в Святилище
            </button>
          </div>
        </div>
      )}

      {showTutorial && <Match3TutorialModal onClose={dismissTutorial} />}
    </div>
  );
};
