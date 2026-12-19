import { MATCH3_SPRITES } from '../data/rooms';
import type { Match3Engine } from './match3Engine';

const spriteCache = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

export function preloadMatch3Sprites(): Promise<void> {
  if (preloadPromise) return preloadPromise;

  preloadPromise = Promise.all(
    MATCH3_SPRITES.map(
      (item) =>
        new Promise<void>((resolve) => {
          if (spriteCache.has(item.id)) {
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            spriteCache.set(item.id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = item.src;
        })
    )
  ).then(() => undefined);

  return preloadPromise;
}

export interface BoardGeometry {
  originX: number;
  originY: number;
  cellSize: number;
  boardSize: number;
}

export function computeBoardGeometry(
  width: number,
  height: number,
  rows: number,
  cols: number
): BoardGeometry {
  const padding = 10;
  const avail = Math.max(120, Math.min(width, height) - padding * 2);
  const cellSize = Math.floor(avail / Math.max(rows, cols));
  const boardW = cellSize * cols;
  const boardH = cellSize * rows;

  return {
    originX: Math.floor((width - boardW) / 2),
    originY: Math.floor((height - boardH) / 2),
    cellSize,
    boardSize: Math.max(boardW, boardH),
  };
}

export function canvasPointToCell(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  rows: number,
  cols: number
): { r: number; c: number } | null {
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const geom = computeBoardGeometry(rect.width, rect.height, rows, cols);
  const col = Math.floor((x - geom.originX) / geom.cellSize);
  const row = Math.floor((y - geom.originY) / geom.cellSize);
  if (row < 0 || row >= rows || col < 0 || col >= cols) return null;
  return { r: row, c: col };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number
): void {
  const innerR = outerR * 0.28;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function renderMatch3Board(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  engine: Match3Engine,
  timeSec: number
): void {
  ctx.clearRect(0, 0, width, height);

  const geom = computeBoardGeometry(width, height, engine.rows, engine.cols);
  const { originX, originY, cellSize } = geom;

  ctx.save();

  // Subtle camera shake on explosions
  if (engine.screenShake > 0.005) {
    const mag = engine.screenShake * 18;
    const sx = (Math.random() - 0.5) * mag;
    const sy = (Math.random() - 0.5) * mag;
    ctx.translate(sx, sy);
  }

  // 1. Playable cell tiles & ice underlays
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      const cell = engine.grid[r][c];
      if (!cell.playable) continue;

      const x = originX + c * cellSize;
      const y = originY + r * cellSize;
      const pad = 1.5;

      drawRoundedRectPath(
        ctx,
        x + pad,
        y + pad,
        cellSize - pad * 2,
        cellSize - pad * 2,
        cellSize * 0.22
      );
      const isAlt = (r + c) % 2 === 0;
      ctx.fillStyle = isAlt
        ? 'rgba(13, 38, 60, 0.92)'
        : 'rgba(18, 49, 76, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(88, 214, 232, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Selected or hint highlight
      const isSelected =
        engine.selectedCell?.r === r && engine.selectedCell?.c === c;
      const isHint =
        engine.hintPair &&
        ((engine.hintPair[0].r === r && engine.hintPair[0].c === c) ||
          (engine.hintPair[1].r === r && engine.hintPair[1].c === c));

      if (isSelected || isHint) {
        const pulse = isSelected
          ? 0.5
          : 0.25 + 0.22 * Math.sin(timeSec * 6);
        drawRoundedRectPath(
          ctx,
          x + 2,
          y + 2,
          cellSize - 4,
          cellSize - 4,
          cellSize * 0.22
        );
        ctx.fillStyle = `rgba(246, 210, 139, ${pulse * 0.45})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 240, 194, ${0.5 + pulse})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Active tool target highlight
      if (
        engine.activeTool === 'hammer' &&
        (cell.crate > 0 || cell.ice > 0 || cell.piece)
      ) {
        const glow = 0.28 + 0.18 * Math.sin(timeSec * 8);
        drawRoundedRectPath(
          ctx,
          x + 3,
          y + 3,
          cellSize - 6,
          cellSize - 6,
          cellSize * 0.2
        );
        ctx.strokeStyle = `rgba(246, 210, 139, ${glow})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Ice layer underneath gem
      if (cell.ice > 0) {
        drawRoundedRectPath(
          ctx,
          x + 2,
          y + 2,
          cellSize - 4,
          cellSize - 4,
          cellSize * 0.2
        );
        ctx.fillStyle =
          cell.ice === 2
            ? 'rgba(125, 211, 252, 0.44)'
            : 'rgba(186, 230, 253, 0.26)';
        ctx.fill();

        const iceImg = spriteCache.get('blocker_ice');
        if (iceImg) {
          ctx.save();
          ctx.globalAlpha = cell.ice === 2 ? 0.92 : 0.68;
          ctx.drawImage(
            iceImg,
            x + 2,
            y + 2,
            cellSize - 4,
            cellSize - 4
          );
          ctx.restore();
        }
      }
    }
  }

  // 2. Crates & 3D Pieces (with Homescapes nudge hint & squash-stretch)
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      const cell = engine.grid[r][c];
      if (!cell.playable) continue;

      if (cell.crate > 0) {
        const x = originX + c * cellSize;
        const y = originY + r * cellSize;
        const crateImg = spriteCache.get('blocker_crate');
        const inset = cellSize * 0.08;
        if (crateImg) {
          ctx.drawImage(
            crateImg,
            x + inset,
            y + inset,
            cellSize - inset * 2,
            cellSize - inset * 2
          );
        }
        if (cell.crate === 2) {
          drawRoundedRectPath(
            ctx,
            x + 4,
            y + 4,
            cellSize - 8,
            cellSize - 8,
            cellSize * 0.16
          );
          ctx.strokeStyle = 'rgba(246, 210, 139, 0.72)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        continue;
      }

      const piece = cell.piece;
      if (!piece) continue;

      // Living nudge hint between the 2 suggested gems
      let hintOffsetX = 0;
      let hintOffsetY = 0;
      if (engine.hintPair) {
        const [h0, h1] = engine.hintPair;
        const nudge = Math.max(0, Math.sin(timeSec * 4.5)) * (cellSize * 0.15);
        if (h0.r === r && h0.c === c) {
          hintOffsetX = (h1.c - h0.c) * nudge;
          hintOffsetY = (h1.r - h0.r) * nudge;
        } else if (h1.r === r && h1.c === c) {
          hintOffsetX = (h0.c - h1.c) * nudge;
          hintOffsetY = (h0.r - h1.r) * nudge;
        }
      }

      const cx = originX + (piece.x + 0.5) * cellSize + hintOffsetX;
      const cy = originY + (piece.y + 0.5) * cellSize + hintOffsetY;
      const spriteId = piece.special
        ? piece.special === 'rocket_h' || piece.special === 'rocket_v'
          ? 'booster_rocket'
          : `booster_${piece.special}`
        : `gem_${piece.color}`;

      const img = spriteCache.get(spriteId);
      let drawScale = piece.scale * piece.popIn;
      let rot = 0;
      let hoverY = 0;

      if (piece.special === 'rocket_h') {
        // Source Nano Banana rocket points 45deg up-right -> +45deg rotates horizontal
        rot = Math.PI / 4;
      } else if (piece.special === 'rocket_v') {
        // -45deg rotates vertical
        rot = -Math.PI / 4;
      } else if (piece.special === 'bomb') {
        drawScale *= 1 + 0.06 * Math.sin(timeSec * 7 + piece.phase);
      } else if (piece.special === 'rainbow') {
        rot = timeSec * 1.1;
      } else if (piece.special === 'plane') {
        hoverY = Math.sin(timeSec * 4.8 + piece.phase) * (cellSize * 0.05);
      }

      ctx.save();
      ctx.translate(cx, cy + hoverY);

      // Soft contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(
        0,
        cellSize * 0.34,
        cellSize * 0.28 * drawScale,
        cellSize * 0.1 * drawScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Special aura glow behind boosters
      if (piece.special) {
        const pulse = 0.32 + 0.18 * Math.sin(timeSec * 5 + piece.phase);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, cellSize * 0.54);
        grad.addColorStop(0, `rgba(246, 210, 139, ${pulse})`);
        grad.addColorStop(1, 'rgba(246, 210, 139, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.54, 0, Math.PI * 2);
        ctx.fill();
      }

      // Direction guide arrows for rockets so H vs V is instantly readable
      if (piece.special === 'rocket_h' || piece.special === 'rocket_v') {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 240, 194, 0.88)';
        const off = cellSize * 0.38;
        const arr = cellSize * 0.095;
        if (piece.special === 'rocket_h') {
          ctx.beginPath();
          ctx.moveTo(-off - arr, 0);
          ctx.lineTo(-off + 2, -arr);
          ctx.lineTo(-off + 2, arr);
          ctx.moveTo(off + arr, 0);
          ctx.lineTo(off - 2, -arr);
          ctx.lineTo(off - 2, arr);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -off - arr);
          ctx.lineTo(-arr, -off + 2);
          ctx.lineTo(arr, -off + 2);
          ctx.moveTo(0, off + arr);
          ctx.lineTo(-arr, off - 2);
          ctx.lineTo(arr, off - 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Squash & stretch on landing
      const sx = 1 + piece.squash * 0.8;
      const sy = 1 - piece.squash * 0.55;
      ctx.scale(sx, sy);
      ctx.rotate(rot);

      const size = cellSize * (piece.special ? 0.88 : 0.84) * drawScale;

      if (img) {
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = '#F6D28B';
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Periodic glossy gem shimmer
      const shimmerCycle = (timeSec * 0.9 + piece.phase * 0.6) % 4.5;
      if (!piece.special && shimmerCycle < 0.35) {
        const sProg = shimmerCycle / 0.35;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.sin(sProg * Math.PI) * 0.38;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, -size * 0.14, size * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  // 3. Additive Cell Flashes
  if (engine.cellFlashes.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fl of engine.cellFlashes) {
      const ratio = Math.max(0, fl.life / fl.maxLife);
      const x = originX + fl.c * cellSize;
      const y = originY + fl.r * cellSize;
      ctx.globalAlpha = ratio * 0.72;
      drawRoundedRectPath(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, cellSize * 0.2);
      ctx.fillStyle = fl.color;
      ctx.fill();
      ctx.globalAlpha = ratio * 0.45;
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Sci-Fi Plasma Beams (additive glow)
  for (const beam of engine.beams) {
    const alpha = Math.max(0, beam.life / beam.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    if (beam.orientation === 'h') {
      const y = originY + (beam.index + 0.5) * cellSize;
      const bw = engine.cols * cellSize;
      const grad = ctx.createLinearGradient(0, y - cellSize * 0.44, 0, y + cellSize * 0.44);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.3, 'rgba(56, 189, 248, 0.78)');
      grad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.7, 'rgba(246, 210, 139, 0.78)');
      grad.addColorStop(1, 'rgba(246, 210, 139, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(originX, y - cellSize * 0.44, bw, cellSize * 0.88);
    } else {
      const x = originX + (beam.index + 0.5) * cellSize;
      const bh = engine.rows * cellSize;
      const grad = ctx.createLinearGradient(x - cellSize * 0.44, 0, x + cellSize * 0.44, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.3, 'rgba(56, 189, 248, 0.78)');
      grad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.7, 'rgba(246, 210, 139, 0.78)');
      grad.addColorStop(1, 'rgba(246, 210, 139, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - cellSize * 0.44, originY, cellSize * 0.88, bh);
    }
    ctx.restore();
  }

  // 5. Rainbow Lightnings (additive glow)
  for (const bolt of engine.lightnings) {
    const alpha = Math.max(0, bolt.life / bolt.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = bolt.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 14;
    const x1 = originX + bolt.fromX * cellSize;
    const y1 = originY + bolt.fromY * cellSize;
    const x2 = originX + bolt.toX * cellSize;
    const y2 = originY + bolt.toY * cellSize;
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * 20;
    const my = (y1 + y2) / 2 + (Math.random() - 0.5) * 20;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Particles, 4-point Stars & Shockwave Rings (additive glow)
  for (const p of engine.particles) {
    const ratio = Math.max(0, p.life / p.maxLife);
    const px = originX + p.x * cellSize;
    const py = originY + p.y * cellSize;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = ratio;

    if (p.shape === 'ring') {
      const r = (1 - ratio) * p.size * cellSize + cellSize * 0.25;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5 * ratio + 1;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'star') {
      ctx.fillStyle = '#FFFBEB';
      ctx.translate(px, py);
      ctx.rotate(p.life * 6);
      drawFourPointStar(ctx, 0, 0, p.size * (0.7 + 0.6 * ratio));
    } else if (p.shape === 'spark') {
      ctx.fillStyle = '#FFF6D6';
      ctx.beginPath();
      ctx.arc(px, py, p.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.translate(px, py);
      ctx.rotate(p.life * 8);
      const s = p.size * (0.5 + 0.5 * ratio);
      ctx.fillRect(-s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  // 7. Flying Planes / Drones (using 3D Nano Banana booster_plane.png)
  const planeImg = spriteCache.get('booster_plane');
  for (const plane of engine.planes) {
    const px = originX + plane.x * cellSize;
    const py = originY + plane.y * cellSize;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(plane.angle + Math.PI / 4);

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, cellSize * 0.58);
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.58, 0, Math.PI * 2);
    ctx.fill();

    const size = cellSize * 1.02;
    if (planeImg) {
      ctx.drawImage(planeImg, -size / 2, -size / 2, size, size);
    }
    ctx.restore();
  }

  // 8. Flying Goal Orbs heading up to the Goals HUD
  for (const orb of engine.goalOrbs) {
    const ox = originX + orb.x * cellSize;
    const oy = originY + orb.y * cellSize;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(ox, oy, 1, ox, oy, cellSize * 0.34);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, orb.color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ox, oy, cellSize * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Floating Score Texts
  for (const ft of engine.floatingTexts) {
    const ratio = Math.max(0, ft.life / ft.maxLife);
    const fx = originX + ft.x * cellSize;
    const fy = originY + ft.y * cellSize;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.4);
    ctx.font = `900 ${Math.round(cellSize * 0.33)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(13, 10, 26, 0.9)';
    ctx.strokeText(ft.text, fx, fy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy);
    ctx.restore();
  }

  // 10. Big Center Combo Callout Banner
  for (const cc of engine.comboCallouts) {
    const prog = 1 - Math.max(0, cc.life / cc.maxLife);
    const popScale =
      prog < 0.18
        ? 0.6 + (prog / 0.18) * 0.55
        : prog < 0.32
        ? 1.15 - ((prog - 0.18) / 0.14) * 0.15
        : 1;
    const alpha = prog > 0.72 ? (1 - prog) / 0.28 : 1;

    const cx = originX + (engine.cols * cellSize) / 2;
    const cy = originY + (engine.rows * cellSize) * 0.44 - prog * 18;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = `900 ${Math.round(cellSize * 0.68)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = cc.color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(13, 10, 26, 0.95)';
    ctx.strokeText(cc.text, 0, 0);
    ctx.fillStyle = cc.color;
    ctx.fillText(cc.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
