import {
  GEM_HEX,
  type GemColor,
  type GoalType,
  type InGameBoosterType,
  type LevelConfig,
  type SpecialKind,
} from '../data/levels';
import type { GameSoundEvent } from './soundEngine';

export interface Piece {
  id: number;
  color: GemColor;
  special: SpecialKind | null;
  x: number;
  y: number;
  vy: number;
  scale: number;
  squash: number;
  popIn: number;
  phase: number;
}

export interface Cell {
  row: number;
  col: number;
  playable: boolean;
  ice: number;
  crate: number;
  piece: Piece | null;
}

export type GamePhase =
  | 'idle'
  | 'swapping'
  | 'reverting'
  | 'resolving'
  | 'falling'
  | 'shuffling'
  | 'bonus_rain'
  | 'won'
  | 'lost';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'shard' | 'spark' | 'ring' | 'star';
}

export interface CellFlash {
  r: number;
  c: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface GoalOrb {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  color: string;
  progress: number;
  duration: number;
}

export interface ComboCallout {
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface BeamEffect {
  orientation: 'h' | 'v';
  index: number;
  life: number;
  maxLife: number;
}

export interface LightningEffect {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlaneProjectile {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  x: number;
  y: number;
  angle: number;
  targetRow: number;
  targetCol: number;
  progress: number;
  duration: number;
  payload: 'none' | 'rocket_h' | 'rocket_v' | 'bomb';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface HudGoalState {
  type: GoalType;
  target: number;
  remaining: number;
  label: string;
  sprite: string;
}

export interface Match3HudSnapshot {
  level: number;
  title: string;
  movesLeft: number;
  movesUsed: number;
  score: number;
  combo: number;
  phase: GamePhase;
  activeTool: InGameBoosterType | null;
  bannerText: string | null;
  goals: HudGoalState[];
}

export type HapticEventKind =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

export interface Match3Callbacks {
  onHudChange: (snapshot: Match3HudSnapshot) => void;
  onHaptic: (kind: HapticEventKind) => void;
  onSound?: (event: GameSoundEvent, combo?: number) => void;
  onBoosterConsumed: (booster: InGameBoosterType) => void;
  onLevelEnd: (result: { won: boolean; movesLeft: number; score: number }) => void;
}

interface SwapState {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  timer: number;
  duration: number;
  freeMove: boolean;
}

interface MatchComponent {
  cells: Array<{ r: number; c: number }>;
  color: GemColor;
  spawnSpecial: SpecialKind | null;
}

interface DetonationTask {
  r: number;
  c: number;
  special: SpecialKind | 'bomb_mega';
  targetColor?: GemColor;
}

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

export class Match3Engine {
  public readonly config: LevelConfig;
  public readonly rows: number;
  public readonly cols: number;
  public grid: Cell[][] = [];
  public phase: GamePhase = 'idle';

  public selectedCell: { r: number; c: number } | null = null;
  public hintPair: [{ r: number; c: number }, { r: number; c: number }] | null =
    null;
  public activeTool: InGameBoosterType | null = null;

  public movesLeft: number;
  public movesUsed = 0;
  public score = 0;
  public combo = 0;

  public particles: Particle[] = [];
  public beams: BeamEffect[] = [];
  public lightnings: LightningEffect[] = [];
  public planes: PlaneProjectile[] = [];
  public floatingTexts: FloatingText[] = [];
  public cellFlashes: CellFlash[] = [];
  public goalOrbs: GoalOrb[] = [];
  public comboCallouts: ComboCallout[] = [];
  public screenShake = 0;

  private callbacks: Match3Callbacks;
  private nextPieceId = 1;
  private goalsRemaining: Map<GoalType, number> = new Map();
  private swapState: SwapState | null = null;
  private resolvePauseTimer = 0;
  private idleHintTimer = 0;
  private shuffleBannerTimer = 0;
  private bonusRainTimer = 0;
  private bonusSalvosLeft = 0;
  private movesLeftAtWin = 0;
  private bannerText: string | null = null;
  private levelEndDispatched = false;
  private fallingBounce: Map<number, number> = new Map();

  constructor(config: LevelConfig, callbacks: Match3Callbacks) {
    this.config = config;
    this.rows = config.rows;
    this.cols = config.cols;
    this.movesLeft = config.moves;
    this.callbacks = callbacks;

    for (const g of config.goals) {
      this.goalsRemaining.set(g.type, g.target);
    }

    this.initBoard();
    this.emitHud();
  }

  public injectStartingBoosters(specials: SpecialKind[]): void {
    if (specials.length === 0) return;
    const pool: Cell[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r]?.[c];
        if (
          cell &&
          cell.playable &&
          cell.ice === 0 &&
          cell.crate === 0 &&
          cell.piece &&
          !cell.piece.special
        ) {
          pool.push(cell);
        }
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const placed = Math.min(specials.length, pool.length);
    for (let k = 0; k < placed; k++) {
      const targetCell = pool[k];
      if (!targetCell.piece) continue;
      targetCell.piece.special = specials[k];
      targetCell.piece.popIn = 0.25;
      this.cellFlashes.push({
        r: targetCell.row,
        c: targetCell.col,
        color: '#E879F9',
        life: 0.45,
        maxLife: 0.45,
      });
      for (let p = 0; p < 8; p++) {
        const ang = (Math.PI * 2 * p) / 8;
        this.particles.push({
          x: targetCell.col + 0.5,
          y: targetCell.row + 0.5,
          vx: Math.cos(ang) * 2.2,
          vy: Math.sin(ang) * 2.2,
          size: 0.14,
          color: p % 2 === 0 ? '#FDE68A' : '#C084FC',
          life: 0.55,
          maxLife: 0.55,
          shape: 'star',
        });
      }
    }

    if (placed > 0) {
      this.bannerText = '🔥 Серия побед! Стартовые бустеры на поле';
      this.shuffleBannerTimer = 2.6;
      this.emitHud();
    }
  }

  private createPiece(color: GemColor, row: number, col: number, yStart?: number): Piece {
    return {
      id: this.nextPieceId++,
      color,
      special: null,
      x: col,
      y: yStart ?? row,
      vy: 0,
      scale: 1,
      squash: 0,
      popIn: yStart !== undefined ? 0.92 : 1,
      phase: Math.random() * Math.PI * 2,
    };
  }

  private randomColor(): GemColor {
    const arr = this.config.colors;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  private initBoard(): void {
    for (let attempt = 0; attempt < 30; attempt++) {
      this.grid = [];
      for (let r = 0; r < this.rows; r++) {
        const rowArr: Cell[] = [];
        const pattern = this.config.layout[r] || '.'.repeat(this.cols);
        for (let c = 0; c < this.cols; c++) {
          const ch = pattern[c] || '.';
          const playable = ch !== '#';
          const ice = ch === 'I' ? 2 : ch === 'i' ? 1 : 0;
          const crate = ch === 'C' ? 2 : ch === 'c' ? 1 : 0;
          let piece: Piece | null = null;

          if (playable && crate === 0) {
            const forbidden = new Set<GemColor>();
            if (
              c >= 2 &&
              rowArr[c - 1].piece &&
              rowArr[c - 2].piece &&
              rowArr[c - 1].piece!.color === rowArr[c - 2].piece!.color
            ) {
              forbidden.add(rowArr[c - 1].piece!.color);
            }
            if (
              r >= 2 &&
              this.grid[r - 1][c].piece &&
              this.grid[r - 2][c].piece &&
              this.grid[r - 1][c].piece!.color ===
                this.grid[r - 2][c].piece!.color
            ) {
              forbidden.add(this.grid[r - 1][c].piece!.color);
            }

            const allowed = this.config.colors.filter(
              (clr) => !forbidden.has(clr)
            );
            const chosen =
              allowed.length > 0
                ? allowed[Math.floor(Math.random() * allowed.length)]
                : this.randomColor();
            piece = this.createPiece(chosen, r, c);
          }

          rowArr.push({
            row: r,
            col: c,
            playable,
            ice,
            crate,
            piece,
          });
        }
        this.grid.push(rowArr);
      }

      if (this.findValidMove()) {
        return;
      }
    }
  }

  public setActiveTool(tool: InGameBoosterType | null): void {
    if (this.phase === 'won' || this.phase === 'lost' || this.phase === 'bonus_rain') {
      return;
    }
    this.activeTool = this.activeTool === tool ? null : tool;
    this.selectedCell = null;
    this.callbacks.onHaptic('light');
    this.emitHud();
  }

  public triggerShuffleBooster(): boolean {
    if (this.phase !== 'idle') return false;
    this.activeTool = null;
    this.selectedCell = null;
    const ok = this.shuffleBoard(true);
    if (ok) {
      this.callbacks.onBoosterConsumed('shuffle');
      this.callbacks.onHaptic('medium');
      this.bannerText = 'Поле перемешано!';
      this.shuffleBannerTimer = 1.4;
      this.emitHud();
    }
    return ok;
  }

  public handleTapCell(r: number, c: number): void {
    if (this.phase !== 'idle') return;
    if (!this.inBounds(r, c)) return;
    const cell = this.grid[r][c];
    if (!cell.playable) return;

    this.idleHintTimer = 0;
    this.hintPair = null;

    if (this.activeTool === 'hammer') {
      if (cell.crate === 0 && cell.ice === 0 && !cell.piece) return;
      this.activeTool = null;
      this.useHammerAt(r, c);
      return;
    }

    if (cell.crate > 0 || !cell.piece) {
      this.selectedCell = null;
      this.emitHud();
      return;
    }

    if (!this.selectedCell) {
      if (cell.piece.special !== null) {
        this.detonateSingleTapBooster(r, c);
        return;
      }
      this.selectedCell = { r, c };
      this.callbacks.onHaptic('light');
      return;
    }

    const prev = this.selectedCell;
    if (prev.r === r && prev.c === c) {
      if (cell.piece.special !== null) {
        this.selectedCell = null;
        this.detonateSingleTapBooster(r, c);
      } else {
        this.selectedCell = null;
      }
      return;
    }

    const dr = Math.abs(prev.r - r);
    const dc = Math.abs(prev.c - c);
    if (dr + dc === 1) {
      this.selectedCell = null;
      this.attemptSwap(prev.r, prev.c, r, c);
    } else if (cell.piece.special !== null) {
      this.selectedCell = null;
      this.detonateSingleTapBooster(r, c);
    } else {
      this.selectedCell = { r, c };
      this.callbacks.onHaptic('light');
    }
  }

  public handleSwipe(r1: number, c1: number, dr: number, dc: number): void {
    if (this.phase !== 'idle') return;
    const r2 = r1 + dr;
    const c2 = c1 + dc;
    if (!this.inBounds(r1, c1) || !this.inBounds(r2, c2)) return;

    this.idleHintTimer = 0;
    this.hintPair = null;
    this.selectedCell = null;

    if (this.activeTool === 'hammer') {
      const target = this.grid[r1][c1];
      if (target.playable && (target.crate > 0 || target.ice > 0 || target.piece)) {
        this.activeTool = null;
        this.useHammerAt(r1, c1);
      }
      return;
    }

    this.attemptSwap(r1, c1, r2, c2);
  }

  private useHammerAt(r: number, c: number): void {
    this.callbacks.onBoosterConsumed('hammer');
    this.callbacks.onHaptic('heavy');
    this.screenShake = 0.24;

    const queue: DetonationTask[] = [];
    this.hitCell(r, c, true, new Set(), queue);
    this.spawnRing(c + 0.5, r + 0.5, '#F6D28B', 1.4);
    this.addFloatingText(c + 0.5, r + 0.3, 'БАМ!', '#F6D28B');

    this.processDetonationQueue(queue, new Set());
    this.combo = 1;
    this.resolvePauseTimer = 0.14;
    this.phase = 'resolving';
    this.emitHud();
  }

  private detonateSingleTapBooster(r: number, c: number): void {
    const piece = this.grid[r][c].piece;
    if (!piece || !piece.special) return;

    this.movesLeft = Math.max(0, this.movesLeft - 1);
    this.movesUsed++;
    this.combo = 1;
    this.callbacks.onHaptic('medium');

    const queue: DetonationTask[] = [];
    const special = piece.special;
    if (special === 'rainbow') {
      const targetColor = this.pickMostCommonColor();
      queue.push({ r, c, special: 'rainbow', targetColor });
    } else {
      queue.push({ r, c, special });
    }

    this.clearPieceAt(r, c, new Set(), queue, false);
    this.processDetonationQueue(queue, new Set());
    this.resolvePauseTimer = 0.16;
    this.phase = 'resolving';
    this.emitHud();
  }

  private attemptSwap(r1: number, c1: number, r2: number, c2: number): void {
    const cell1 = this.grid[r1][c1];
    const cell2 = this.grid[r2][c2];
    if (
      !cell1.playable ||
      !cell2.playable ||
      cell1.crate > 0 ||
      cell2.crate > 0 ||
      !cell1.piece ||
      !cell2.piece
    ) {
      this.callbacks.onHaptic('warning');
      return;
    }

    const freeMove = this.activeTool === 'glove';
    if (freeMove) {
      this.activeTool = null;
      this.callbacks.onBoosterConsumed('glove');
    }

    const p1 = cell1.piece;
    const p2 = cell2.piece;
    cell1.piece = p2;
    cell2.piece = p1;

    this.callbacks.onHaptic('light');
    this.callbacks.onSound?.('swap');
    this.swapState = {
      r1,
      c1,
      r2,
      c2,
      timer: 0,
      duration: 0.13,
      freeMove,
    };
    this.phase = 'swapping';
    this.emitHud();
  }

  public update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));

    // Update particles & VFX continuously
    this.updateVfx(safeDt);

    if (this.shuffleBannerTimer > 0) {
      this.shuffleBannerTimer -= safeDt;
      if (this.shuffleBannerTimer <= 0) {
        this.bannerText = null;
        this.emitHud();
      }
    }

    // Update in-flight paper airplanes
    this.updatePlanes(safeDt);

    // Pop-in animation on pieces
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const piece = this.grid[r][c].piece;
        if (piece && piece.popIn < 1) {
          piece.popIn = Math.min(1, piece.popIn + safeDt * 5.5);
        }
      }
    }

    if (this.phase === 'idle') {
      if (!this.hintPair) {
        this.idleHintTimer += safeDt;
        if (this.idleHintTimer >= 3.8) {
          this.hintPair = this.findValidMove();
          this.idleHintTimer = 0;
        }
      }
      return;
    }

    if (this.phase === 'swapping' && this.swapState) {
      this.swapState.timer += safeDt;
      const t = Math.min(1, this.swapState.timer / this.swapState.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const { r1, c1, r2, c2 } = this.swapState;
      const pAt1 = this.grid[r1][c1].piece;
      const pAt2 = this.grid[r2][c2].piece;
      if (pAt1) {
        pAt1.x = c2 + (c1 - c2) * ease;
        pAt1.y = r2 + (r1 - r2) * ease;
      }
      if (pAt2) {
        pAt2.x = c1 + (c2 - c1) * ease;
        pAt2.y = r1 + (r2 - r1) * ease;
      }

      if (t >= 1) {
        if (pAt1) {
          pAt1.x = c1;
          pAt1.y = r1;
        }
        if (pAt2) {
          pAt2.x = c2;
          pAt2.y = r2;
        }
        this.finishSwap(this.swapState);
      }
      return;
    }

    if (this.phase === 'reverting' && this.swapState) {
      this.swapState.timer += safeDt;
      const t = Math.min(1, this.swapState.timer / this.swapState.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const { r1, c1, r2, c2 } = this.swapState;
      const pAt1 = this.grid[r1][c1].piece;
      const pAt2 = this.grid[r2][c2].piece;
      if (pAt1) {
        pAt1.x = c2 + (c1 - c2) * ease;
        pAt1.y = r2 + (r1 - r2) * ease;
      }
      if (pAt2) {
        pAt2.x = c1 + (c2 - c1) * ease;
        pAt2.y = r1 + (r2 - r1) * ease;
      }

      if (t >= 1) {
        if (pAt1) {
          pAt1.x = c1;
          pAt1.y = r1;
        }
        if (pAt2) {
          pAt2.x = c2;
          pAt2.y = r2;
        }
        this.swapState = null;
        this.phase = 'idle';
      }
      return;
    }

    if (this.phase === 'resolving') {
      this.resolvePauseTimer -= safeDt;
      if (this.resolvePauseTimer <= 0) {
        this.startGravity();
      }
      return;
    }

    if (this.phase === 'falling') {
      let stillFalling = false;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const piece = this.grid[r][c].piece;
          if (!piece) continue;

          if (Math.abs(piece.x - c) > 0.01) {
            const dx = c - piece.x;
            piece.x += Math.sign(dx) * Math.min(Math.abs(dx), safeDt * 12);
            stillFalling = true;
          } else {
            piece.x = c;
          }

          if (piece.y < r - 0.01) {
            piece.vy += 38 * safeDt;
            piece.y += piece.vy * safeDt;
            if (piece.y >= r) {
              piece.y = r;
              piece.vy = 0;
              this.fallingBounce.set(piece.id, 0.14);
            } else {
              stillFalling = true;
            }
          } else {
            piece.y = r;
            piece.vy = 0;
          }

          const bounceLeft = this.fallingBounce.get(piece.id);
          if (bounceLeft && bounceLeft > 0) {
            const nextBounce = Math.max(0, bounceLeft - safeDt);
            this.fallingBounce.set(piece.id, nextBounce);
            const prog = 1 - nextBounce / 0.14;
            piece.squash = Math.sin(prog * Math.PI) * 0.22;
            piece.scale = 1 + Math.sin(prog * Math.PI) * 0.06;
          } else {
            piece.squash = 0;
            piece.scale = 1;
            this.fallingBounce.delete(piece.id);
          }
        }
      }

      if (!stillFalling && this.planes.length === 0) {
        this.afterFallCheck();
      }
      return;
    }

    if (this.phase === 'shuffling') {
      this.resolvePauseTimer -= safeDt;
      if (this.resolvePauseTimer <= 0) {
        this.phase = 'idle';
      }
      return;
    }

    if (this.phase === 'bonus_rain') {
      this.bonusRainTimer -= safeDt;
      if (this.bonusRainTimer <= 0) {
        if (this.bonusSalvosLeft > 0) {
          this.bonusSalvosLeft--;
          this.movesLeft = Math.max(0, this.movesLeft - 1);
          this.bonusRainTimer = 0.13;
          this.fireBonusSalvo();
          this.emitHud();
        } else {
          this.phase = 'won';
          this.dispatchLevelEnd(true);
          this.emitHud();
        }
      }
    }
  }

  private finishSwap(swap: SwapState): void {
    const { r1, c1, r2, c2, freeMove } = swap;
    this.swapState = null;

    const p1 = this.grid[r1][c1].piece;
    const p2 = this.grid[r2][c2].piece;
    if (!p1 || !p2) {
      this.phase = 'idle';
      return;
    }

    const s1 = p1.special;
    const s2 = p2.special;

    // 1. Both specials or Rainbow + anything -> guaranteed combo!
    if ((s1 && s2) || s1 === 'rainbow' || s2 === 'rainbow') {
      if (!freeMove) {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        this.movesUsed++;
      }
      this.combo = 1;
      this.triggerSpecialCombo(r1, c1, p1, r2, c2, p2);
      this.resolvePauseTimer = 0.18;
      this.phase = 'resolving';
      this.emitHud();
      return;
    }

    // 2. Single booster swiped with regular gem -> detonate booster at its destination!
    const singleSpecial = (s1 && !s2) || (s2 && !s1);
    if (singleSpecial && !freeMove) {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
      this.movesUsed++;
      this.combo = 1;

      const boosterPos = s1 ? { r: r1, c: c1 } : { r: r2, c: c2 };
      const boosterKind = (s1 || s2)!;

      const groups = this.findMatchComponents();
      if (groups.length > 0) {
        this.resolveComponents(groups, [
          { r: r2, c: c2 },
          { r: r1, c: c1 },
        ]);
      }

      // Ensure the swiped booster always fires even if outside a regular match
      if (this.grid[boosterPos.r][boosterPos.c].piece) {
        const extraQueue: DetonationTask[] = [];
        const bPiece = this.grid[boosterPos.r][boosterPos.c].piece!;
        this.grid[boosterPos.r][boosterPos.c].piece = null;
        this.decrementGoal(bPiece.color, boosterPos.r, boosterPos.c);
        extraQueue.push({
          r: boosterPos.r,
          c: boosterPos.c,
          special: boosterKind,
        });
        this.processDetonationQueue(extraQueue, new Set());
      }

      this.resolvePauseTimer = 0.16;
      this.phase = 'resolving';
      this.emitHud();
      return;
    }

    // 3. Standard match check
    const groups = this.findMatchComponents();
    if (groups.length > 0) {
      if (!freeMove) {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        this.movesUsed++;
      }
      this.combo = 1;
      this.resolveComponents(groups, [
        { r: r2, c: c2 },
        { r: r1, c: c1 },
      ]);
      this.resolvePauseTimer = 0.15;
      this.phase = 'resolving';
      this.emitHud();
      return;
    }

    // 4. Glove free swap without match stays swapped (so player can align combos)!
    if (freeMove) {
      this.phase = 'idle';
      this.emitHud();
      return;
    }

    // 4. Invalid swap -> revert animation
    this.grid[r1][c1].piece = p2;
    this.grid[r2][c2].piece = p1;
    this.callbacks.onHaptic('warning');
    this.callbacks.onSound?.('invalid');
    this.swapState = {
      r1,
      c1,
      r2,
      c2,
      timer: 0,
      duration: 0.13,
      freeMove: false,
    };
    this.phase = 'reverting';
  }

  private triggerSpecialCombo(
    r1: number,
    c1: number,
    p1: Piece,
    r2: number,
    c2: number,
    p2: Piece
  ): void {
    const s1 = p1.special;
    const s2 = p2.special;
    const queue: DetonationTask[] = [];
    const protectedKeys = new Set<string>();

    this.callbacks.onHaptic('heavy');
    this.screenShake = 0.28;

    // Rainbow + Rainbow -> full board sweep
    if (s1 === 'rainbow' && s2 === 'rainbow') {
      this.spawnComboCallout('СВЕРХНОВАЯ!', '#F6D28B');
      this.addFloatingText(c2 + 0.5, r2 + 0.2, 'СВЕРХНОВАЯ!', '#F6D28B');
      this.grid[r1][c1].piece = null;
      this.grid[r2][c2].piece = null;
      this.addScore(1000);
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (this.grid[r][c].playable) {
            if (Math.random() < 0.45) {
              this.lightnings.push({
                fromX: c2 + 0.5,
                fromY: r2 + 0.5,
                toX: c + 0.5,
                toY: r + 0.5,
                color: GEM_HEX[this.randomColor()],
                life: 0.34,
                maxLife: 0.34,
              });
            }
            this.hitCell(r, c, true, protectedKeys, queue);
          }
        }
      }
      this.processDetonationQueue(queue, protectedKeys);
      return;
    }

    // Rainbow + single booster -> convert all gems of most common color into that booster!
    if (
      (s1 === 'rainbow' && s2 && s2 !== 'rainbow') ||
      (s2 === 'rainbow' && s1 && s1 !== 'rainbow')
    ) {
      const otherKind = (s1 === 'rainbow' ? s2 : s1)!;
      const rainbowPos = s1 === 'rainbow' ? { r: r1, c: c1 } : { r: r2, c: c2 };
      const targetColor = this.pickMostCommonColor();
      this.addFloatingText(
        rainbowPos.c + 0.5,
        rainbowPos.r + 0.2,
        'ГИПЕР-ВИХРЬ!',
        '#F6D28B'
      );

      this.grid[r1][c1].piece = null;
      this.grid[r2][c2].piece = null;
      this.addScore(600);

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const piece = this.grid[r][c].piece;
          if (!piece || piece.color !== targetColor) continue;
          const spawnedKind: SpecialKind =
            otherKind === 'rocket_h' || otherKind === 'rocket_v'
              ? Math.random() < 0.5
                ? 'rocket_h'
                : 'rocket_v'
              : otherKind;
          this.lightnings.push({
            fromX: rainbowPos.c + 0.5,
            fromY: rainbowPos.r + 0.5,
            toX: c + 0.5,
            toY: r + 0.5,
            color: GEM_HEX[targetColor],
            life: 0.3,
            maxLife: 0.3,
          });
          queue.push({ r, c, special: spawnedKind });
        }
      }
      this.processDetonationQueue(queue, protectedKeys);
      return;
    }

    // Rainbow + regular gem
    if (s1 === 'rainbow' || s2 === 'rainbow') {
      const targetColor = s1 === 'rainbow' ? p2.color : p1.color;
      const origin = s1 === 'rainbow' ? { r: r1, c: c1 } : { r: r2, c: c2 };
      this.grid[origin.r][origin.c].piece = null;
      queue.push({
        r: origin.r,
        c: origin.c,
        special: 'rainbow',
        targetColor,
      });
      this.processDetonationQueue(queue, protectedKeys);
      return;
    }

    // Two non-rainbow specials
    this.grid[r1][c1].piece = null;
    this.grid[r2][c2].piece = null;

    const isRocket = (k: SpecialKind | null) =>
      k === 'rocket_h' || k === 'rocket_v';

    if (isRocket(s1) && isRocket(s2)) {
      this.addFloatingText(c2 + 0.5, r2 + 0.3, 'КРЕСТ-УДАР!', '#F6D28B');
      queue.push({ r: r2, c: c2, special: 'rocket_h' });
      queue.push({ r: r2, c: c2, special: 'rocket_v' });
    } else if (
      (s1 === 'bomb' && isRocket(s2)) ||
      (s2 === 'bomb' && isRocket(s1))
    ) {
      this.addFloatingText(c2 + 0.5, r2 + 0.3, 'МЕГА-ЗАЛП!', '#F6D28B');
      for (let d = -1; d <= 1; d++) {
        if (this.inBounds(r2 + d, c2)) {
          queue.push({ r: r2 + d, c: c2, special: 'rocket_h' });
        }
        if (this.inBounds(r2, c2 + d)) {
          queue.push({ r: r2, c: c2 + d, special: 'rocket_v' });
        }
      }
    } else if (s1 === 'bomb' && s2 === 'bomb') {
      this.addFloatingText(c2 + 0.5, r2 + 0.3, 'СУПЕР-ВЗРЫВ!', '#FF4D6D');
      queue.push({ r: r2, c: c2, special: 'bomb_mega' });
    } else if (s1 === 'plane' || s2 === 'plane') {
      const other = s1 === 'plane' ? s2 : s1;
      if (other === 'plane') {
        this.addFloatingText(c2 + 0.5, r2 + 0.3, 'ФЛОТ НЛО ×3!', '#2DD4BF');
        this.launchPlane(r2, c2, 'none');
        this.launchPlane(r2, c2, 'none');
        this.launchPlane(r2, c2, 'none');
      } else if (other === 'bomb') {
        this.addFloatingText(c2 + 0.5, r2 + 0.3, 'ГРАВИ-НЛО!', '#F6D28B');
        this.launchPlane(r2, c2, 'bomb');
      } else {
        this.addFloatingText(c2 + 0.5, r2 + 0.3, 'ПЛАЗМА-НЛО!', '#38BDF8');
        this.launchPlane(r2, c2, other === 'rocket_v' ? 'rocket_v' : 'rocket_h');
      }
      this.hitOrthogonalTakeoff(r2, c2, protectedKeys, queue);
    }

    this.addScore(350);
    this.processDetonationQueue(queue, protectedKeys);
  }

  private findMatchComponents(): MatchComponent[] {
    interface Run {
      cells: Array<{ r: number; c: number }>;
      color: GemColor;
      dir: 'h' | 'v';
    }

    const hRuns: Run[] = [];
    const vRuns: Run[] = [];
    const squares: Array<{ cells: Array<{ r: number; c: number }>; color: GemColor }> =
      [];

    // Horizontal runs
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        const piece = this.grid[r][c].piece;
        if (!piece || piece.special === 'rainbow') {
          c++;
          continue;
        }
        const clr = piece.color;
        const cells = [{ r, c }];
        let k = c + 1;
        while (k < this.cols) {
          const next = this.grid[r][k].piece;
          if (next && next.special !== 'rainbow' && next.color === clr) {
            cells.push({ r, c: k });
            k++;
          } else {
            break;
          }
        }
        if (cells.length >= 3) {
          hRuns.push({ cells, color: clr, dir: 'h' });
        }
        c = k;
      }
    }

    // Vertical runs
    for (let c = 0; c < this.cols; c++) {
      let r = 0;
      while (r < this.rows) {
        const piece = this.grid[r][c].piece;
        if (!piece || piece.special === 'rainbow') {
          r++;
          continue;
        }
        const clr = piece.color;
        const cells = [{ r, c }];
        let k = r + 1;
        while (k < this.rows) {
          const next = this.grid[k][c].piece;
          if (next && next.special !== 'rainbow' && next.color === clr) {
            cells.push({ r: k, c });
            k++;
          } else {
            break;
          }
        }
        if (cells.length >= 3) {
          vRuns.push({ cells, color: clr, dir: 'v' });
        }
        r = k;
      }
    }

    // 2x2 squares for paper airplanes
    for (let r = 0; r < this.rows - 1; r++) {
      for (let c = 0; c < this.cols - 1; c++) {
        const p0 = this.grid[r][c].piece;
        const p1 = this.grid[r][c + 1].piece;
        const p2 = this.grid[r + 1][c].piece;
        const p3 = this.grid[r + 1][c + 1].piece;
        if (
          p0 &&
          p1 &&
          p2 &&
          p3 &&
          p0.special !== 'rainbow' &&
          p1.special !== 'rainbow' &&
          p2.special !== 'rainbow' &&
          p3.special !== 'rainbow' &&
          p0.color === p1.color &&
          p0.color === p2.color &&
          p0.color === p3.color
        ) {
          squares.push({
            color: p0.color,
            cells: [
              { r, c },
              { r, c: c + 1 },
              { r: r + 1, c },
              { r: r + 1, c: c + 1 },
            ],
          });
        }
      }
    }

    // Group connected runs by color
    const allRuns = [...hRuns, ...vRuns];
    const usedRun = new Array(allRuns.length).fill(false);
    const cellToRunIdx = new Map<string, number[]>();

    allRuns.forEach((run, idx) => {
      for (const cell of run.cells) {
        const k = `${run.color}:${keyOf(cell.r, cell.c)}`;
        const arr = cellToRunIdx.get(k);
        if (arr) arr.push(idx);
        else cellToRunIdx.set(k, [idx]);
      }
    });

    const components: MatchComponent[] = [];

    for (let i = 0; i < allRuns.length; i++) {
      if (usedRun[i]) continue;
      const color = allRuns[i].color;
      const stack = [i];
      usedRun[i] = true;
      const compCellsMap = new Map<string, { r: number; c: number }>();
      let maxH = 0;
      let maxV = 0;

      while (stack.length > 0) {
        const curIdx = stack.pop()!;
        const run = allRuns[curIdx];
        if (run.dir === 'h') maxH = Math.max(maxH, run.cells.length);
        else maxV = Math.max(maxV, run.cells.length);

        for (const cell of run.cells) {
          const ck = keyOf(cell.r, cell.c);
          compCellsMap.set(ck, cell);

          const neighbors = cellToRunIdx.get(`${color}:${ck}`) || [];
          for (const nIdx of neighbors) {
            if (!usedRun[nIdx]) {
              usedRun[nIdx] = true;
              stack.push(nIdx);
            }
          }
        }
      }

      let spawnSpecial: SpecialKind | null = null;
      if (maxH >= 5 || maxV >= 5) {
        spawnSpecial = 'rainbow';
      } else if (maxH >= 3 && maxV >= 3) {
        spawnSpecial = 'bomb';
      } else if (maxH === 4) {
        spawnSpecial = 'rocket_h';
      } else if (maxV === 4) {
        spawnSpecial = 'rocket_v';
      }

      components.push({
        cells: Array.from(compCellsMap.values()),
        color,
        spawnSpecial,
      });
    }

    // Add 2x2 squares that are not overshadowed by stronger line boosters
    for (const sq of squares) {
      const overlapsLineBooster = components.some(
        (comp) =>
          comp.spawnSpecial !== null &&
          comp.color === sq.color &&
          sq.cells.some((c) =>
            comp.cells.some((cc) => cc.r === c.r && cc.c === c.c)
          )
      );
      if (overlapsLineBooster) continue;

      components.push({
        cells: sq.cells,
        color: sq.color,
        spawnSpecial: 'plane',
      });
    }

    return components;
  }

  private resolveComponents(
    components: MatchComponent[],
    pivots: Array<{ r: number; c: number }>
  ): void {
    const queue: DetonationTask[] = [];
    const protectedKeys = new Set<string>();
    const hitOnceKeys = new Set<string>();
    const matchAllCells: Array<{ r: number; c: number }> = [];

    for (const comp of components) {
      let spawnTarget: { r: number; c: number } | null = null;

      if (comp.spawnSpecial) {
        spawnTarget =
          pivots.find((p) =>
            comp.cells.some((cell) => cell.r === p.r && cell.c === p.c)
          ) ?? comp.cells[Math.floor(comp.cells.length / 2)];
      }

      for (const cell of comp.cells) {
        matchAllCells.push(cell);
        if (
          spawnTarget &&
          cell.r === spawnTarget.r &&
          cell.c === spawnTarget.c
        ) {
          continue;
        }
        const ck = keyOf(cell.r, cell.c);
        if (hitOnceKeys.has(ck)) continue;
        hitOnceKeys.add(ck);
        this.hitCell(cell.r, cell.c, false, protectedKeys, queue);
      }

      if (spawnTarget && comp.spawnSpecial) {
        const targetCell = this.grid[spawnTarget.r][spawnTarget.c];
        // If an old booster was sitting at spawn location, trigger it first
        if (targetCell.piece?.special) {
          const oldSpecial = targetCell.piece.special;
          queue.push({
            r: spawnTarget.r,
            c: spawnTarget.c,
            special: oldSpecial,
            targetColor:
              oldSpecial === 'rainbow' ? this.pickMostCommonColor() : undefined,
          });
        }
        if (targetCell.ice > 0) {
          this.damageIce(spawnTarget.r, spawnTarget.c);
        }
        const forged: Piece = {
          id: this.nextPieceId++,
          color: comp.color,
          special: comp.spawnSpecial,
          x: spawnTarget.c,
          y: spawnTarget.r,
          vy: 0,
          scale: 1,
          squash: 0,
          popIn: 0.4,
          phase: 0,
        };
        targetCell.piece = forged;
        protectedKeys.add(keyOf(spawnTarget.r, spawnTarget.c));
        this.spawnRing(spawnTarget.c + 0.5, spawnTarget.r + 0.5, '#F6D28B', 1.3);
        this.callbacks.onSound?.('booster_create');
        this.addScore(120 * this.combo);
      }
    }

    // Damage crates orthogonally adjacent to any matched cell
    const crateHitKeys = new Set<string>();
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const mc of matchAllCells) {
      for (const [dr, dc] of dirs) {
        const nr = mc.r + dr;
        const nc = mc.c + dc;
        if (!this.inBounds(nr, nc)) continue;
        const k = keyOf(nr, nc);
        if (crateHitKeys.has(k)) continue;
        if (this.grid[nr][nc].crate > 0) {
          crateHitKeys.add(k);
          this.damageCrate(nr, nc);
        }
      }
    }

    if (this.combo >= 2) {
      const mid = matchAllCells[0] ?? { r: 3, c: 3 };
      const calloutText =
        this.combo >= 5
          ? 'ЛЕГЕНДАРНО!'
          : this.combo === 4
          ? 'КОСМОС!'
          : this.combo === 3
          ? 'СУПЕР!'
          : 'ОТЛИЧНО!';
      const calloutColor =
        this.combo >= 4 ? '#FF6B8B' : this.combo === 3 ? '#C084FC' : '#F6D28B';
      this.spawnComboCallout(calloutText, calloutColor);
      this.addFloatingText(
        mid.c + 0.5,
        mid.r + 0.2,
        `КОМБО ×${this.combo}!`,
        '#F6D28B'
      );
      this.callbacks.onHaptic('medium');
    } else {
      this.callbacks.onHaptic('light');
    }
    this.callbacks.onSound?.('match', this.combo);

    this.processDetonationQueue(queue, protectedKeys);
  }

  private hitCell(
    r: number,
    c: number,
    canBreakCrate: boolean,
    protectedKeys: Set<string>,
    queue: DetonationTask[]
  ): void {
    if (!this.inBounds(r, c)) return;
    const cell = this.grid[r][c];
    if (!cell.playable) return;
    if (protectedKeys.has(keyOf(r, c))) return;

    if (cell.crate > 0) {
      if (canBreakCrate) {
        this.damageCrate(r, c);
      }
      return;
    }

    if (cell.ice > 0) {
      this.damageIce(r, c);
    }

    if (cell.piece) {
      this.clearPieceAt(r, c, protectedKeys, queue, true);
    }
  }

  private clearPieceAt(
    r: number,
    c: number,
    protectedKeys: Set<string>,
    queue: DetonationTask[],
    triggerSpecial: boolean
  ): void {
    if (protectedKeys.has(keyOf(r, c))) return;
    const cell = this.grid[r][c];
    const piece = cell.piece;
    if (!piece) return;

    cell.piece = null;
    this.decrementGoal(piece.color, r, c);
    this.addScore(40 * Math.max(1, this.combo));
    this.spawnCellFlash(r, c, GEM_HEX[piece.color]);
    this.spawnGemBurst(c + 0.5, r + 0.5, GEM_HEX[piece.color]);

    if (triggerSpecial && piece.special) {
      queue.push({
        r,
        c,
        special: piece.special,
        targetColor:
          piece.special === 'rainbow' ? this.pickMostCommonColor() : undefined,
      });
    }
  }

  private damageIce(r: number, c: number): void {
    const cell = this.grid[r][c];
    if (cell.ice <= 0) return;
    cell.ice--;
    this.addScore(60);
    this.callbacks.onSound?.('obstacle');
    this.spawnCellFlash(r, c, '#BAE6FD');
    this.spawnGemBurst(c + 0.5, r + 0.5, '#BAE6FD');
    if (cell.ice === 0) {
      this.decrementGoal('ice', r, c);
    }
  }

  private damageCrate(r: number, c: number): void {
    const cell = this.grid[r][c];
    if (cell.crate <= 0) return;
    cell.crate--;
    this.addScore(80);
    this.callbacks.onSound?.('obstacle');
    this.spawnCellFlash(r, c, '#F59E0B');
    this.spawnGemBurst(c + 0.5, r + 0.5, '#D97706');
    if (cell.crate === 0) {
      this.decrementGoal('crate', r, c);
    }
  }

  private processDetonationQueue(
    queue: DetonationTask[],
    protectedKeys: Set<string>
  ): void {
    const detonated = new Set<string>();

    while (queue.length > 0) {
      const task = queue.shift()!;
      const taskKey = `${task.r},${task.c},${task.special}`;
      if (detonated.has(taskKey)) continue;
      detonated.add(taskKey);

      this.callbacks.onHaptic('medium');
      this.screenShake = Math.max(this.screenShake, 0.16);

      if (task.special === 'rocket_h') {
        this.callbacks.onSound?.('rocket');
        this.beams.push({ orientation: 'h', index: task.r, life: 0.28, maxLife: 0.28 });
        this.addScore(160);
        this.addFloatingText(task.c + 0.5, task.r + 0.3, 'ПЛАЗМА-ЛУЧ!', '#38BDF8');
        for (let col = 0; col < this.cols; col++) {
          this.spawnCellFlash(task.r, col, '#38BDF8');
          this.hitCell(task.r, col, true, protectedKeys, queue);
        }
        this.hitCell(task.r - 1, task.c, true, protectedKeys, queue);
        this.hitCell(task.r + 1, task.c, true, protectedKeys, queue);
      } else if (task.special === 'rocket_v') {
        this.callbacks.onSound?.('rocket');
        this.beams.push({ orientation: 'v', index: task.c, life: 0.28, maxLife: 0.28 });
        this.addScore(160);
        this.addFloatingText(task.c + 0.5, task.r + 0.3, 'ПЛАЗМА-ЛУЧ!', '#38BDF8');
        for (let row = 0; row < this.rows; row++) {
          this.spawnCellFlash(row, task.c, '#38BDF8');
          this.hitCell(row, task.c, true, protectedKeys, queue);
        }
        this.hitCell(task.r, task.c - 1, true, protectedKeys, queue);
        this.hitCell(task.r, task.c + 1, true, protectedKeys, queue);
      } else if (task.special === 'bomb' || task.special === 'bomb_mega') {
        this.callbacks.onSound?.('bomb');
        const isMega = task.special === 'bomb_mega';
        this.screenShake = Math.max(this.screenShake, isMega ? 0.36 : 0.26);
        this.spawnRing(
          task.c + 0.5,
          task.r + 0.5,
          '#C084FC',
          isMega ? 2.9 : 2.1
        );
        this.spawnRing(
          task.c + 0.5,
          task.r + 0.5,
          '#FFFBEB',
          isMega ? 2.1 : 1.4
        );
        this.addScore(isMega ? 450 : 240);
        if (!isMega) {
          this.addFloatingText(task.c + 0.5, task.r + 0.25, 'ГРАВИ-ЯДРО!', '#C084FC');
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              if (Math.abs(dr) + Math.abs(dc) <= 2) {
                this.spawnCellFlash(task.r + dr, task.c + dc, '#C084FC');
                this.hitCell(task.r + dr, task.c + dc, true, protectedKeys, queue);
              }
            }
          }
        } else {
          this.spawnComboCallout('МЕГА-ВЗРЫВ!', '#FF6B8B');
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              this.spawnCellFlash(task.r + dr, task.c + dc, '#FF6B8B');
              this.hitCell(task.r + dr, task.c + dc, true, protectedKeys, queue);
            }
          }
        }
      } else if (task.special === 'plane') {
        this.callbacks.onSound?.('plane');
        this.hitOrthogonalTakeoff(task.r, task.c, protectedKeys, queue);
        this.launchPlane(task.r, task.c, 'none');
        this.addScore(190);
      } else if (task.special === 'rainbow') {
        this.callbacks.onSound?.('rainbow');
        const targetColor = task.targetColor || this.pickMostCommonColor();
        this.spawnComboCallout('ЧЁРНАЯ ДЫРА!', '#F6D28B');
        this.addFloatingText(task.c + 0.5, task.r + 0.25, 'ЧЁРНАЯ ДЫРА!', '#F6D28B');
        this.spawnRing(task.c + 0.5, task.r + 0.5, '#A855F7', 1.9);
        this.addScore(360);
        const adjacentCrateHit = new Set<string>();
        const orthDirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const p = this.grid[r][c].piece;
            if (p && p.color === targetColor) {
              this.lightnings.push({
                fromX: task.c + 0.5,
                fromY: task.r + 0.5,
                toX: c + 0.5,
                toY: r + 0.5,
                color: GEM_HEX[targetColor],
                life: 0.28,
                maxLife: 0.28,
              });
              this.hitCell(r, c, true, protectedKeys, queue);
              // Sola black hole gravity also damages adjacent sci-fi crates!
              for (const [dr, dc] of orthDirs) {
                const nr = r + dr;
                const nc = c + dc;
                const ck = keyOf(nr, nc);
                if (
                  this.inBounds(nr, nc) &&
                  !adjacentCrateHit.has(ck) &&
                  this.grid[nr][nc].crate > 0
                ) {
                  adjacentCrateHit.add(ck);
                  this.damageCrate(nr, nc);
                }
              }
            }
          }
        }
      }
    }
  }

  private hitOrthogonalTakeoff(
    r: number,
    c: number,
    protectedKeys: Set<string>,
    queue: DetonationTask[]
  ): void {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      this.hitCell(r + dr, c + dc, true, protectedKeys, queue);
    }
  }

  private launchPlane(
    fromR: number,
    fromC: number,
    payload: PlaneProjectile['payload']
  ): void {
    const target = this.pickPlaneTarget(fromR, fromC);
    const sx = fromC + 0.5;
    const sy = fromR + 0.5;
    const tx = target.c + 0.5;
    const ty = target.r + 0.5;
    const midX = (sx + tx) * 0.5 + (Math.random() - 0.5) * 2.2;
    const midY = Math.min(sy, ty) - 1.4;

    this.planes.push({
      startX: sx,
      startY: sy,
      ctrlX: midX,
      ctrlY: midY,
      x: sx,
      y: sy,
      angle: 0,
      targetRow: target.r,
      targetCol: target.c,
      progress: 0,
      duration: 0.42,
      payload,
    });
  }

  private pickPlaneTarget(
    excludeR: number,
    excludeC: number
  ): { r: number; c: number } {
    const crates: Array<{ r: number; c: number }> = [];
    const ices: Array<{ r: number; c: number }> = [];
    const goalGems: Array<{ r: number; c: number }> = [];
    const anyCells: Array<{ r: number; c: number }> = [];

    const neededColors = new Set<GemColor>();
    for (const g of this.config.goals) {
      if (
        g.type !== 'ice' &&
        g.type !== 'crate' &&
        (this.goalsRemaining.get(g.type) ?? 0) > 0
      ) {
        neededColors.add(g.type);
      }
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (r === excludeR && c === excludeC) continue;
        const cell = this.grid[r][c];
        if (!cell.playable) continue;
        if (cell.crate > 0) crates.push({ r, c });
        else if (cell.ice > 0) ices.push({ r, c });
        else if (cell.piece && neededColors.has(cell.piece.color)) {
          goalGems.push({ r, c });
        } else if (cell.piece) {
          anyCells.push({ r, c });
        }
      }
    }

    const pool =
      crates.length > 0
        ? crates
        : ices.length > 0
        ? ices
        : goalGems.length > 0
        ? goalGems
        : anyCells;

    if (pool.length === 0) return { r: excludeR, c: excludeC };
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private updatePlanes(dt: number): void {
    if (this.planes.length === 0) return;

    const remainingPlanes: PlaneProjectile[] = [];
    let anyImpacted = false;

    for (const plane of this.planes) {
      const prevX = plane.x;
      const prevY = plane.y;
      plane.progress = Math.min(1, plane.progress + dt / plane.duration);
      const t = plane.progress;
      const inv = 1 - t;
      const tx = plane.targetCol + 0.5;
      const ty = plane.targetRow + 0.5;

      plane.x = inv * inv * plane.startX + 2 * inv * t * plane.ctrlX + t * t * tx;
      plane.y = inv * inv * plane.startY + 2 * inv * t * plane.ctrlY + t * t * ty;
      plane.angle = Math.atan2(plane.y - prevY, plane.x - prevX);

      if (Math.random() < 0.55) {
        this.particles.push({
          x: plane.x,
          y: plane.y,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2,
          size: 2.5,
          color: '#FFF0C2',
          life: 0.25,
          maxLife: 0.25,
          shape: 'spark',
        });
      }

      if (plane.progress >= 1) {
        anyImpacted = true;
        const queue: DetonationTask[] = [];
        const protectedKeys = new Set<string>();
        this.hitCell(plane.targetRow, plane.targetCol, true, protectedKeys, queue);

        // Lumi's Mini-UFO also zaps one adjacent obstacle if nearby
        if (plane.payload === 'none') {
          const adjDirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dr, dc] of adjDirs) {
            const nr = plane.targetRow + dr;
            const nc = plane.targetCol + dc;
            if (
              this.inBounds(nr, nc) &&
              (this.grid[nr][nc].crate > 0 || this.grid[nr][nc].ice > 0)
            ) {
              this.hitCell(nr, nc, true, protectedKeys, queue);
              break;
            }
          }
        } else {
          queue.push({
            r: plane.targetRow,
            c: plane.targetCol,
            special: plane.payload,
          });
        }
        this.spawnRing(tx, ty, '#2DD4BF', 1.35);
        this.processDetonationQueue(queue, protectedKeys);
      } else {
        remainingPlanes.push(plane);
      }
    }

    this.planes = remainingPlanes;
    if (anyImpacted && (this.phase === 'idle' || this.phase === 'falling')) {
      this.startGravity();
    }
  }

  private startGravity(): void {
    // 1. Vertical drop inside each column (crates stop pieces!)
    for (let c = 0; c < this.cols; c++) {
      let writeR = this.rows - 1;
      for (let r = this.rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (!cell.playable || cell.crate > 0) {
          writeR = r - 1;
          continue;
        }
        while (
          writeR > r &&
          (!this.grid[writeR][c].playable || this.grid[writeR][c].crate > 0)
        ) {
          writeR--;
        }
        if (cell.piece) {
          const piece = cell.piece;
          if (writeR > r && this.grid[writeR][c].playable && this.grid[writeR][c].crate === 0 && !this.grid[writeR][c].piece) {
            this.grid[writeR][c].piece = piece;
            cell.piece = null;
            writeR--;
          } else {
            writeR = r - 1;
          }
        }
      }
    }

    // 2. Diagonal slide under blockers + column refills in alternating passes
    for (let pass = 0; pass < this.rows; pass++) {
      let moved = false;

      // Refill top reachable empty playable cells in each column
      for (let c = 0; c < this.cols; c++) {
        let topR = -1;
        for (let r = 0; r < this.rows; r++) {
          const cell = this.grid[r][c];
          if (!cell.playable || cell.crate > 0) break;
          if (!cell.piece) {
            topR = r;
          } else {
            break;
          }
        }
        if (topR >= 0) {
          let spawnOffset = 1;
          for (let r = topR; r >= 0; r--) {
            if (!this.grid[r][c].piece && this.grid[r][c].playable && this.grid[r][c].crate === 0) {
              this.grid[r][c].piece = this.createPiece(
                this.randomColor(),
                r,
                c,
                -spawnOffset * 0.9
              );
              spawnOffset++;
              moved = true;
            }
          }
        }
      }

      // Slide diagonally into pockets beneath crates or holes
      for (let r = 1; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (!cell.playable || cell.crate > 0 || cell.piece) continue;
          const diagDirs = pass % 2 === 0 ? [-1, 1] : [1, -1];
          for (const dc of diagDirs) {
            const sc = c + dc;
            if (!this.inBounds(r - 1, sc)) continue;
            const src = this.grid[r - 1][sc];
            if (src.playable && src.crate === 0 && src.piece) {
              cell.piece = src.piece;
              src.piece = null;
              moved = true;
              break;
            }
          }
        }
      }

      if (!moved) break;
    }

    this.phase = 'falling';
  }

  private afterFallCheck(): void {
    const groups = this.findMatchComponents();
    if (groups.length > 0) {
      this.combo++;
      this.resolveComponents(groups, []);
      this.resolvePauseTimer = 0.14;
      this.phase = 'resolving';
      this.emitHud();
      return;
    }

    // Check win
    if (this.isAllGoalsComplete()) {
      this.movesLeftAtWin = this.movesLeft;
      if (this.movesLeft > 0) {
        this.bonusSalvosLeft = Math.min(10, this.movesLeft);
        this.bonusRainTimer = 0.08;
        this.bannerText = 'Уровень пройден! Бонусный салют!';
        this.phase = 'bonus_rain';
        this.callbacks.onHaptic('success');
        this.emitHud();
      } else {
        this.phase = 'won';
        this.callbacks.onHaptic('success');
        this.dispatchLevelEnd(true);
        this.emitHud();
      }
      return;
    }

    // Check loss
    if (this.movesLeft <= 0) {
      this.phase = 'lost';
      this.callbacks.onHaptic('error');
      this.dispatchLevelEnd(false);
      this.emitHud();
      return;
    }

    // Deadlock guard
    if (!this.findValidMove()) {
      this.shuffleBoard(false);
      this.bannerText = 'Нет ходов · Перемешиваем!';
      this.shuffleBannerTimer = 1.5;
      this.resolvePauseTimer = 0.35;
      this.phase = 'shuffling';
      this.emitHud();
      return;
    }

    this.combo = 0;
    this.phase = 'idle';
    this.emitHud();
  }

  private fireBonusSalvo(): void {
    const candidates: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c].piece) candidates.push({ r, c });
      }
    }
    const pick =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : { r: 3, c: 3 };
    const color = this.grid[pick.r]?.[pick.c]?.piece?.color ?? 'gold';
    this.spawnGemBurst(pick.c + 0.5, pick.r + 0.5, GEM_HEX[color]);
    this.spawnRing(pick.c + 0.5, pick.r + 0.5, '#F6D28B', 1.1);
    this.addScore(150);
    this.addFloatingText(pick.c + 0.5, pick.r + 0.3, '+150', '#F6D28B');
    this.callbacks.onHaptic('light');
  }

  private shuffleBoard(preferNoInstantMatch: boolean): boolean {
    const pieces: Piece[] = [];
    const positions: Array<{ r: number; c: number }> = [];

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.playable && cell.crate === 0 && cell.piece) {
          pieces.push(cell.piece);
          positions.push({ r, c });
        }
      }
    }

    if (pieces.length < 2) return false;

    for (let attempt = 0; attempt < 25; attempt++) {
      for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
      }

      positions.forEach((pos, idx) => {
        const p = pieces[idx];
        p.x = pos.c;
        p.y = pos.r;
        p.popIn = 0.55;
        this.grid[pos.r][pos.c].piece = p;
      });

      const hasMove = this.findValidMove() !== null;
      const hasMatch = this.findMatchComponents().length > 0;
      if (hasMove && (!preferNoInstantMatch || !hasMatch)) {
        return true;
      }
    }

    return this.findValidMove() !== null;
  }

  public findValidMove():
    | [{ r: number; c: number }, { r: number; c: number }]
    | null {
    const trySwapCreatesMatch = (
      r1: number,
      c1: number,
      r2: number,
      c2: number
    ): boolean => {
      const a = this.grid[r1][c1];
      const b = this.grid[r2][c2];
      if (!a.playable || !b.playable || a.crate > 0 || b.crate > 0) return false;
      if (!a.piece || !b.piece) return false;

      if (a.piece.special !== null || b.piece.special !== null) {
        return true;
      }

      const pa = a.piece;
      const pb = b.piece;
      a.piece = pb;
      b.piece = pa;
      const ok = this.hasLineOrSquareAt(r1, c1) || this.hasLineOrSquareAt(r2, c2);
      a.piece = pa;
      b.piece = pb;
      return ok;
    };

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (c + 1 < this.cols && trySwapCreatesMatch(r, c, r, c + 1)) {
          return [
            { r, c },
            { r, c: c + 1 },
          ];
        }
        if (r + 1 < this.rows && trySwapCreatesMatch(r, c, r + 1, c)) {
          return [
            { r, c },
            { r: r + 1, c },
          ];
        }
      }
    }

    return null;
  }

  private hasLineOrSquareAt(r: number, c: number): boolean {
    const p = this.grid[r][c].piece;
    if (!p || p.special === 'rainbow') return false;
    const clr = p.color;

    let h = 1;
    for (let cc = c - 1; cc >= 0; cc--) {
      const np = this.grid[r][cc].piece;
      if (np && np.special !== 'rainbow' && np.color === clr) h++;
      else break;
    }
    for (let cc = c + 1; cc < this.cols; cc++) {
      const np = this.grid[r][cc].piece;
      if (np && np.special !== 'rainbow' && np.color === clr) h++;
      else break;
    }
    if (h >= 3) return true;

    let v = 1;
    for (let rr = r - 1; rr >= 0; rr--) {
      const np = this.grid[rr][c].piece;
      if (np && np.special !== 'rainbow' && np.color === clr) v++;
      else break;
    }
    for (let rr = r + 1; rr < this.rows; rr++) {
      const np = this.grid[rr][c].piece;
      if (np && np.special !== 'rainbow' && np.color === clr) v++;
      else break;
    }
    if (v >= 3) return true;

    // 2x2 check
    const offsets = [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ];
    for (const [dr, dc] of offsets) {
      const sr = r + dr;
      const sc = c + dc;
      if (!this.inBounds(sr, sc) || !this.inBounds(sr + 1, sc + 1)) continue;
      const corners = [
        this.grid[sr][sc].piece,
        this.grid[sr][sc + 1].piece,
        this.grid[sr + 1][sc].piece,
        this.grid[sr + 1][sc + 1].piece,
      ];
      if (
        corners.every(
          (cp) => cp && cp.special !== 'rainbow' && cp.color === clr
        )
      ) {
        return true;
      }
    }

    return false;
  }

  private pickMostCommonColor(): GemColor {
    const counts = new Map<GemColor, number>();
    for (const row of this.grid) {
      for (const cell of row) {
        if (cell.piece && cell.piece.special !== 'rainbow') {
          counts.set(cell.piece.color, (counts.get(cell.piece.color) ?? 0) + 1);
        }
      }
    }
    let best: GemColor = this.config.colors[0];
    let bestCount = -1;
    for (const [clr, cnt] of counts.entries()) {
      if (cnt > bestCount) {
        best = clr;
        bestCount = cnt;
      }
    }
    return best;
  }

  private decrementGoal(type: GoalType, r?: number, c?: number): void {
    const cur = this.goalsRemaining.get(type);
    if (cur !== undefined && cur > 0) {
      this.goalsRemaining.set(type, cur - 1);
      if (r !== undefined && c !== undefined) {
        const goalIdx = Math.max(
          0,
          this.config.goals.findIndex((g) => g.type === type)
        );
        const startX = c + 0.5;
        const startY = r + 0.5;
        const color =
          type === 'ice'
            ? '#7DD3FC'
            : type === 'crate'
            ? '#F6D28B'
            : GEM_HEX[type];
        this.goalOrbs.push({
          x: startX,
          y: startY,
          startX,
          startY,
          targetX: Math.min(this.cols - 0.8, 1.4 + goalIdx * 1.65),
          targetY: -0.65,
          color,
          progress: 0,
          duration: 0.42,
        });
      }
    }
  }

  private isAllGoalsComplete(): boolean {
    for (const g of this.config.goals) {
      if ((this.goalsRemaining.get(g.type) ?? 0) > 0) return false;
    }
    return true;
  }

  private addScore(points: number): void {
    this.score += Math.round(points);
  }

  private dispatchLevelEnd(won: boolean): void {
    if (this.levelEndDispatched) return;
    this.levelEndDispatched = true;
    this.callbacks.onSound?.(won ? 'win' : 'lose');
    this.callbacks.onLevelEnd({
      won,
      movesLeft: won ? this.movesLeftAtWin : 0,
      score: this.score,
    });
  }

  public addExtraMoves(extraMoves: number): void {
    const safeExtra = Math.max(1, Math.trunc(extraMoves));
    this.movesLeft += safeExtra;
    this.levelEndDispatched = false;
    this.phase = 'idle';
    this.bannerText = `+${safeExtra} ходов! Вперёд!`;
    this.shuffleBannerTimer = 1.6;
    this.callbacks.onSound?.('renovate');
    this.callbacks.onHaptic('success');
    if (!this.findValidMove()) {
      this.shuffleBoard(false);
    }
    this.emitHud();
  }

  private spawnGemBurst(x: number, y: number, color: string): void {
    for (let i = 0; i < 11; i++) {
      const ang = (Math.PI * 2 * i) / 11 + (Math.random() - 0.5) * 0.4;
      const spd = 2.2 + Math.random() * 3.1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.9,
        size: 3.4 + Math.random() * 4.2,
        color,
        life: 0.4 + Math.random() * 0.16,
        maxLife: 0.56,
        shape: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'spark' : 'shard',
      });
    }
  }

  private spawnCellFlash(r: number, c: number, color: string): void {
    if (!this.inBounds(r, c) || !this.grid[r][c].playable) return;
    this.cellFlashes.push({
      r,
      c,
      color,
      life: 0.22,
      maxLife: 0.22,
    });
  }

  private spawnComboCallout(text: string, color: string): void {
    this.comboCallouts = [
      {
        text,
        color,
        life: 0.95,
        maxLife: 0.95,
      },
    ];
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      life: 0.36,
      maxLife: 0.36,
      shape: 'ring',
    });
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string
  ): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private updateVfx(dt: number): void {
    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      if (p.shape !== 'ring') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 6.5 * dt;
      }
      return p.life > 0;
    });

    this.cellFlashes = this.cellFlashes.filter((f) => {
      f.life -= dt;
      return f.life > 0;
    });

    this.goalOrbs = this.goalOrbs.filter((orb) => {
      orb.progress = Math.min(1, orb.progress + dt / orb.duration);
      const t = orb.progress;
      const ease = 1 - Math.pow(1 - t, 3);
      const arc = Math.sin(t * Math.PI) * 0.45;
      orb.x = orb.startX + (orb.targetX - orb.startX) * ease + arc;
      orb.y = orb.startY + (orb.targetY - orb.startY) * ease;
      return orb.progress < 1;
    });

    this.comboCallouts = this.comboCallouts.filter((cc) => {
      cc.life -= dt;
      return cc.life > 0;
    });

    this.beams = this.beams.filter((b) => {
      b.life -= dt;
      return b.life > 0;
    });

    this.lightnings = this.lightnings.filter((l) => {
      l.life -= dt;
      return l.life > 0;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      ft.y -= dt * 0.9;
      return ft.life > 0;
    });
  }

  private inBounds(r: number, c: number): boolean {
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols;
  }

  public getHudSnapshot(): Match3HudSnapshot {
    return {
      level: this.config.level,
      title: this.config.title,
      movesLeft: this.movesLeft,
      movesUsed: this.movesUsed,
      score: this.score,
      combo: this.combo,
      phase: this.phase,
      activeTool: this.activeTool,
      bannerText: this.bannerText,
      goals: this.config.goals.map((g) => ({
        type: g.type,
        target: g.target,
        remaining: this.goalsRemaining.get(g.type) ?? 0,
        label: g.label,
        sprite: g.sprite,
      })),
    };
  }

  private emitHud(): void {
    this.callbacks.onHudChange(this.getHudSnapshot());
  }
}
