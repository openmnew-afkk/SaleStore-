import React, { useEffect, useMemo, useRef } from 'react';
import { SQUAD_HEROES, type CharacterProfile } from '../data/characters';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';
import type { RoomBlueprint, RoomSlotBlueprint, RoomStateRecord } from '../types/game';

interface LivingRoomSceneProps {
  room: RoomBlueprint;
  roomState: RoomStateRecord | undefined;
  playerStars: number;
  isAdmin: boolean;
  hapticsEnabled: boolean;
  focusSlotId: string | null;
  recentRenovatedSlotId: string | null;
  onSelectSlot: (slot: RoomSlotBlueprint) => void;
}

interface ZoneSpot {
  id: string;
  nx: number;
  ny: number;
  rx: number;
  ry: number;
}

const ZONE_SPOTS: Record<string, ZoneSpot> = {
  chandelier: { id: 'chandelier', nx: 0.5, ny: 0.16, rx: 0.25, ry: 0.15 },
  window: { id: 'window', nx: 0.23, ny: 0.36, rx: 0.23, ry: 0.24 },
  walls: { id: 'walls', nx: 0.52, ny: 0.3, rx: 0.36, ry: 0.26 },
  fireplace: { id: 'fireplace', nx: 0.77, ny: 0.49, rx: 0.23, ry: 0.23 },
  sofa: { id: 'sofa', nx: 0.49, ny: 0.6, rx: 0.29, ry: 0.18 },
  rug: { id: 'rug', nx: 0.49, ny: 0.75, rx: 0.32, ry: 0.16 },
  floor: { id: 'floor', nx: 0.5, ny: 0.87, rx: 0.48, ry: 0.19 },
  tiles: { id: 'tiles', nx: 0.5, ny: 0.87, rx: 0.48, ry: 0.19 },
  dome: { id: 'dome', nx: 0.5, ny: 0.16, rx: 0.26, ry: 0.16 },
  bed: { id: 'bed', nx: 0.49, ny: 0.6, rx: 0.3, ry: 0.19 },
  curtains: { id: 'curtains', nx: 0.23, ny: 0.36, rx: 0.23, ry: 0.24 },
  vanity: { id: 'vanity', nx: 0.77, ny: 0.49, rx: 0.23, ry: 0.23 },
  lamp: { id: 'lamp', nx: 0.5, ny: 0.16, rx: 0.24, ry: 0.15 },
  fountain: { id: 'fountain', nx: 0.77, ny: 0.49, rx: 0.23, ry: 0.23 },
  plants: { id: 'plants', nx: 0.23, ny: 0.36, rx: 0.23, ry: 0.24 },
  swing: { id: 'swing', nx: 0.49, ny: 0.6, rx: 0.28, ry: 0.19 },
  tea: { id: 'tea', nx: 0.49, ny: 0.75, rx: 0.3, ry: 0.16 },
  lights: { id: 'lights', nx: 0.52, ny: 0.28, rx: 0.36, ry: 0.24 },
};

interface WalkingActor {
  char: CharacterProfile;
  xNorm: number;
  yNorm: number;
  targetX: number;
  targetY: number;
  speed: number;
  waitTimer: number;
  walkPhase: number;
  hopTimer: number;
  quoteIndex: number;
  speechText: string | null;
  speechTimer: number;
  screenX: number;
  screenY: number;
}

interface SceneParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'mote' | 'burst' | 'ring';
}

interface PinScreenPos {
  slot: RoomSlotBlueprint;
  x: number;
  y: number;
}

function drawRoundedBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export const LivingRoomScene: React.FC<LivingRoomSceneProps> = ({
  room,
  roomState,
  playerStars,
  isAdmin,
  hapticsEnabled,
  focusSlotId,
  recentRenovatedSlotId,
  onSelectSlot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const beforeImgRef = useRef<HTMLImageElement | null>(null);
  const afterImgRef = useRef<HTMLImageElement | null>(null);
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const avatarCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const cameraRef = useRef({
    panNorm: 0.5, // 0..1 horizontal scroll
    targetPanNorm: 0.5 as number | null,
    vx: 0,
    drawW: 900,
    drawH: 1200,
    originX: 0,
    originY: 0,
  });

  const actorsRef = useRef<WalkingActor[]>(
    SQUAD_HEROES.map((char, idx) => ({
      char,
      xNorm: 0.25 + idx * 0.25,
      yNorm: idx === 1 ? 0.67 : 0.73,
      targetX: 0.25 + idx * 0.25,
      targetY: idx === 1 ? 0.67 : 0.73,
      speed: 0.045 + idx * 0.008,
      waitTimer: 0.8 + idx * 1.1,
      walkPhase: idx * 2,
      hopTimer: 0,
      quoteIndex: 0,
      speechText: idx === 0 ? char.lobbyQuotes[0] : null,
      speechTimer: idx === 0 ? 4.2 : 0,
      screenX: 0,
      screenY: 0,
    }))
  );

  const particlesRef = useRef<SceneParticle[]>(
    Array.from({ length: 18 }, (_, i) => ({
      x: 0.12 + ((i * 37) % 76) / 100,
      y: 0.18 + ((i * 29) % 68) / 100,
      vx: ((i % 2 === 0 ? 1 : -1) * 0.006),
      vy: -0.012 - (i % 4) * 0.003,
      size: 2 + (i % 3),
      color: i % 3 === 0 ? '#F6D28B' : '#C084FC',
      life: 1,
      maxLife: 1,
      kind: 'mote' as const,
    }))
  );

  const pinHitboxesRef = useRef<PinScreenPos[]>([]);
  const dragRef = useRef<{
    active: boolean;
    id: number;
    startX: number;
    lastX: number;
    startY: number;
    movedDist: number;
  } | null>(null);

  const latestPropsRef = useRef({
    room,
    roomState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    onSelectSlot,
  });
  latestPropsRef.current = {
    room,
    roomState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    onSelectSlot,
  };

  const completedKey = useMemo(() => {
    const slots = roomState?.slots_json || {};
    return room.slots
      .map((s) => `${s.id}:${slots[s.id]?.activeStyle ? '1' : '0'}`)
      .join('|');
  }, [room.slots, roomState?.slots_json]);

  // Rebuild feathered "Before -> After" room composite whenever slots change
  const rebuildComposite = () => {
    const beforeImg = beforeImgRef.current;
    const afterImg = afterImgRef.current;
    if (!beforeImg || !afterImg) return;

    const w = afterImg.naturalWidth || 900;
    const h = afterImg.naturalHeight || 1200;

    if (!compositeCanvasRef.current) {
      compositeCanvasRef.current = document.createElement('canvas');
    }
    const comp = compositeCanvasRef.current;
    comp.width = w;
    comp.height = h;
    const cctx = comp.getContext('2d');
    if (!cctx) return;

    const slotsState = latestPropsRef.current.roomState?.slots_json || {};
    const doneSlots = latestPropsRef.current.room.slots.filter((s) =>
      Boolean(slotsState[s.id]?.activeStyle)
    );

    if (doneSlots.length === 0) {
      cctx.clearRect(0, 0, w, h);
      cctx.drawImage(beforeImg, 0, 0, w, h);
      return;
    }

    if (doneSlots.length >= latestPropsRef.current.room.slots.length) {
      cctx.clearRect(0, 0, w, h);
      cctx.drawImage(afterImg, 0, 0, w, h);
      return;
    }

    // 1. Base ruined room
    cctx.clearRect(0, 0, w, h);
    cctx.drawImage(beforeImg, 0, 0, w, h);

    // 2. Build soft feathered mask of unlocked furniture zones
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const mctx = maskCanvas.getContext('2d');
    if (!mctx) return;

    for (const s of doneSlots) {
      const spot = ZONE_SPOTS[s.id] || { id: s.id, nx: 0.5, ny: 0.5, rx: 0.25, ry: 0.2 };
      const cx = spot.nx * w;
      const cy = spot.ny * h;
      const rad = Math.max(spot.rx * w, spot.ry * h);

      mctx.save();
      mctx.translate(cx, cy);
      mctx.scale(1, (spot.ry * h) / rad);
      const grad = mctx.createRadialGradient(0, 0, rad * 0.35, 0, 0, rad);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.65, 'rgba(255,255,255,0.88)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      mctx.fillStyle = grad;
      mctx.beginPath();
      mctx.arc(0, 0, rad, 0, Math.PI * 2);
      mctx.fill();
      mctx.restore();
    }

    // 3. Multiply "after" image with the mask
    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = w;
    overlayCanvas.height = h;
    const octx = overlayCanvas.getContext('2d');
    if (!octx) return;
    octx.drawImage(maskCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.drawImage(afterImg, 0, 0, w, h);

    // 4. Composite onto "before" room
    cctx.drawImage(overlayCanvas, 0, 0);
  };

  // Load room art & character avatars
  useEffect(() => {
    const beforeSrc = room.beforeImage || '/assets/rooms/living_room/before.jpg';
    const afterSrc = room.afterImages?.neo || '/assets/rooms/living_room/neo.jpg';

    let mounted = true;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img);
        img.src = src;
      });

    void Promise.all([loadImg(beforeSrc), loadImg(afterSrc)]).then(([b, a]) => {
      if (!mounted) return;
      beforeImgRef.current = b;
      afterImgRef.current = a;
      rebuildComposite();
    });

    for (const hero of SQUAD_HEROES) {
      if (hero.avatar && !avatarCacheRef.current.has(hero.id)) {
        const av = new Image();
        av.src = hero.avatar;
        avatarCacheRef.current.set(hero.id, av);
      }
    }

    return () => {
      mounted = false;
    };
  }, [room.id, room.beforeImage, room.afterImages?.neo]);

  useEffect(() => {
    rebuildComposite();
  }, [completedKey]);

  // Smooth camera pan to focused slot
  useEffect(() => {
    if (!focusSlotId) return;
    const spot = ZONE_SPOTS[focusSlotId];
    if (spot) {
      cameraRef.current.targetPanNorm = Math.max(0, Math.min(1, spot.nx));
    }
  }, [focusSlotId]);

  // Fireworks burst on newly renovated zone
  useEffect(() => {
    if (!recentRenovatedSlotId) return;
    const spot = ZONE_SPOTS[recentRenovatedSlotId] || { nx: 0.5, ny: 0.5 };
    cameraRef.current.targetPanNorm = Math.max(0, Math.min(1, spot.nx));

    particlesRef.current.push({
      x: spot.nx,
      y: spot.ny,
      vx: 0,
      vy: 0,
      size: 0.14,
      color: '#F6D28B',
      life: 0.65,
      maxLife: 0.65,
      kind: 'ring',
    });

    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
      const spd = 0.08 + Math.random() * 0.16;
      particlesRef.current.push({
        x: spot.nx,
        y: spot.ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.06,
        size: 4 + Math.random() * 4,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#F6D28B' : '#C084FC',
        life: 0.8 + Math.random() * 0.35,
        maxLife: 1.15,
        kind: 'burst',
      });
    }

    // Nearby actor cheers!
    const cheering = actorsRef.current[Math.floor(Math.random() * actorsRef.current.length)];
    if (cheering) {
      cheering.hopTimer = 0.45;
      cheering.speechText =
        cheering.char.matchWinQuotes[0] || 'Вот это стиль! Становится уютнее!';
      cheering.speechTimer = 4.0;
    }
  }, [recentRenovatedSlotId]);

  // 60 FPS Render & Walking AI loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewW = container.clientWidth || 390;
    let viewH = container.clientHeight || 780;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      viewW = Math.max(280, rect.width);
      viewH = Math.max(360, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let prevMs = performance.now();

    const loop = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const tSec = nowMs / 1000;

      const cam = cameraRef.current;
      const {
        room: curRoom,
        roomState: curRoomState,
        playerStars: starsNow,
        isAdmin: adminNow,
      } = latestPropsRef.current;

      // Room draw dimensions (allow horizontal panning!)
      const imgW = 900;
      const imgH = 1200;
      const ratio = imgW / imgH;
      const drawW = Math.max(viewW * 1.28, viewH * ratio);
      const drawH = drawW / ratio;
      cam.drawW = drawW;
      cam.drawH = drawH;

      // Update camera pan with target or inertia
      if (cam.targetPanNorm !== null) {
        const diff = cam.targetPanNorm - cam.panNorm;
        cam.panNorm += diff * Math.min(1, dt * 6.5);
        if (Math.abs(diff) < 0.004) {
          cam.panNorm = cam.targetPanNorm;
          cam.targetPanNorm = null;
        }
      } else if (!dragRef.current?.active && Math.abs(cam.vx) > 0.001) {
        cam.panNorm += cam.vx * dt;
        cam.vx *= Math.pow(0.04, dt);
      }
      cam.panNorm = Math.max(0, Math.min(1, cam.panNorm));

      const maxPanX = Math.max(0, drawW - viewW);
      const originX = -maxPanX * cam.panNorm;
      const originY = viewH > drawH ? (viewH - drawH) / 2 : (viewH - drawH) * 0.42;
      cam.originX = originX;
      cam.originY = originY;

      // Update walking heroes AI
      for (const actor of actorsRef.current) {
        if (actor.hopTimer > 0) {
          actor.hopTimer = Math.max(0, actor.hopTimer - dt);
        }
        if (actor.speechTimer > 0) {
          actor.speechTimer -= dt;
          if (actor.speechTimer <= 0) actor.speechText = null;
        }

        const dx = actor.targetX - actor.xNorm;
        const dy = actor.targetY - actor.yNorm;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.01) {
          const step = Math.min(dist, actor.speed * dt);
          actor.xNorm += (dx / dist) * step;
          actor.yNorm += (dy / dist) * step;
          actor.walkPhase += dt * 9;
        } else {
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            actor.targetX = 0.18 + Math.random() * 0.64;
            actor.targetY = 0.66 + Math.random() * 0.13;
            actor.waitTimer = 2.4 + Math.random() * 3.0;
            if (!actor.speechText && Math.random() < 0.35) {
              actor.speechText =
                actor.char.lobbyQuotes[
                  actor.quoteIndex % actor.char.lobbyQuotes.length
                ];
              actor.quoteIndex++;
              actor.speechTimer = 3.8;
            }
          }
        }
      }

      // Update atmospheric & burst particles
      const nextParticles: SceneParticle[] = [];
      for (const p of particlesRef.current) {
        if (p.kind === 'mote') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 0.08) {
            p.y = 0.88;
            p.x = 0.12 + Math.random() * 0.76;
          }
          nextParticles.push(p);
        } else {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'burst') p.vy += 0.25 * dt;
          if (p.life > 0) nextParticles.push(p);
        }
      }
      particlesRef.current = nextParticles;

      // === RENDER ===
      ctx.clearRect(0, 0, viewW, viewH);

      // 1. Composite Room Canvas (Before -> After per zone)
      const comp = compositeCanvasRef.current;
      if (comp) {
        ctx.drawImage(comp, originX, originY, drawW, drawH);
      } else {
        ctx.fillStyle = '#0D0A1A';
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // Gentle vignette around edges for HUD readability
      const topGrad = ctx.createLinearGradient(0, 0, 0, 115);
      topGrad.addColorStop(0, 'rgba(9, 6, 20, 0.78)');
      topGrad.addColorStop(1, 'rgba(9, 6, 20, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, viewW, 115);

      const botGrad = ctx.createLinearGradient(0, viewH - 135, 0, viewH);
      botGrad.addColorStop(0, 'rgba(9, 6, 20, 0)');
      botGrad.addColorStop(1, 'rgba(9, 6, 20, 0.84)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, viewH - 135, viewW, 135);

      // 2. Ambient Stardust & Renovation Fireworks
      for (const p of particlesRef.current) {
        const px = originX + p.x * drawW;
        const py = originY + p.y * drawH;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (p.kind === 'mote') {
          const pulse = 0.28 + 0.3 * Math.sin(tSec * 2.2 + p.x * 20);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'ring') {
          const prog = 1 - p.life / p.maxLife;
          ctx.globalAlpha = p.life / p.maxLife;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(px, py, prog * p.size * drawW, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Draw Walking Heroes sorted by Y depth
      const sortedActors = [...actorsRef.current].sort(
        (a, b) => a.yNorm - b.yNorm
      );
      for (const actor of sortedActors) {
        const ax = originX + actor.xNorm * drawW;
        const isMoving =
          Math.hypot(actor.targetX - actor.xNorm, actor.targetY - actor.yNorm) >
          0.01;
        const bob = isMoving ? Math.abs(Math.sin(actor.walkPhase)) * 5 : 0;
        const hop =
          actor.hopTimer > 0
            ? Math.sin((actor.hopTimer / 0.45) * Math.PI) * 18
            : 0;
        const ay = originY + actor.yNorm * drawH - bob - hop;
        actor.screenX = ax;
        actor.screenY = ay;

        const r = actor.char.id === 'bron' ? 28 : actor.char.id === 'sola' ? 26 : 24;

        ctx.save();
        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.ellipse(
          ax,
          originY + actor.yNorm * drawH + r + 4,
          r * 0.9,
          r * 0.3,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Glowing halo
        const glow = ctx.createRadialGradient(ax, ay, r * 0.4, ax, ay, r * 1.45);
        glow.addColorStop(0, `${actor.char.accentHex}66`);
        glow.addColorStop(1, `${actor.char.accentHex}00`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ax, ay, r * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Character avatar token with subtle walk sway
        ctx.save();
        ctx.translate(ax, ay);
        if (isMoving) {
          ctx.rotate(Math.sin(actor.walkPhase) * 0.06);
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#140E28';
        ctx.fill();
        ctx.save();
        ctx.clip();
        const avImg = avatarCacheRef.current.get(actor.char.id);
        if (avImg && avImg.complete) {
          ctx.drawImage(avImg, -r, -r, r * 2, r * 2);
        }
        ctx.restore();
        ctx.lineWidth = 3;
        ctx.strokeStyle = actor.char.accentHex;
        ctx.stroke();
        ctx.restore();

        // Name pill beneath hero
        ctx.font = '800 10px Inter, sans-serif';
        const nameW = ctx.measureText(actor.char.name).width + 14;
        drawRoundedBubble(ctx, ax - nameW / 2, ay + r - 3, nameW, 17, 8);
        ctx.fillStyle = 'rgba(13, 10, 26, 0.88)';
        ctx.fill();
        ctx.strokeStyle = `${actor.char.accentHex}88`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(actor.char.name, ax, ay + r + 5.5);

        // Comic speech bubble above hero
        if (actor.speechText) {
          ctx.font = '700 11px Inter, sans-serif';
          const lines = wrapTextLines(ctx, actor.speechText, 152);
          const lineH = 14;
          const bw =
            Math.max(...lines.map((ln) => ctx.measureText(ln).width)) + 20;
          const bh = lines.length * lineH + 14;
          const bx = Math.max(10, Math.min(viewW - bw - 10, ax - bw / 2));
          const by = Math.max(82, ay - r - bh - 12);

          ctx.globalAlpha = Math.min(1, actor.speechTimer * 1.5);
          drawRoundedBubble(ctx, bx, by, bw, bh, 12);
          ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
          ctx.fill();
          ctx.strokeStyle = actor.char.accentHex;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#18102B';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          lines.forEach((ln, li) => {
            ctx.fillText(ln, bx + 10, by + 7 + li * lineH);
          });
        }
        ctx.restore();
      }

      // 4. Floating Interactive Renovation Pins on Room Furniture
      const pins: PinScreenPos[] = [];
      const slotsMap = curRoomState?.slots_json || {};
      curRoom.slots.forEach((slot) => {
        const spot = ZONE_SPOTS[slot.id];
        if (!spot) return;
        const done = Boolean(slotsMap[slot.id]?.activeStyle);
        if (done) return; // Keep completed furniture clean and unobstructed!

        const floatY = Math.sin(tSec * 3.2 + slot.order) * 4;
        const px = originX + spot.nx * drawW;
        const py = originY + spot.ny * drawH + floatY;
        pins.push({ slot, x: px, y: py });

        const cost = slot.styles[0].costStars;
        const canAfford = adminNow || starsNow >= cost;

        ctx.save();
        // Outer radar pulse if player has enough stars
        if (canAfford) {
          const pulseProg = (tSec * 0.9 + slot.order * 0.25) % 1;
          ctx.globalAlpha = (1 - pulseProg) * 0.6;
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 20 + pulseProg * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Gold circular renovation marker
        ctx.beginPath();
        ctx.arc(px, py, 19, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(px - 18, py - 18, px + 18, py + 18);
        if (canAfford) {
          grad.addColorStop(0, '#FFF3C4');
          grad.addColorStop(0.5, '#F6D28B');
          grad.addColorStop(1, '#D49B45');
        } else {
          grad.addColorStop(0, '#4C3F75');
          grad.addColorStop(1, '#271E47');
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = canAfford ? '#FFFFFF' : 'rgba(246, 210, 139, 0.5)';
        ctx.stroke();

        // Star cost text inside marker
        ctx.fillStyle = canAfford ? '#1F1406' : '#F6D28B';
        ctx.font = '900 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${cost}★`, px, py + 0.5);
        ctx.restore();
      });
      pinHitboxesRef.current = pins;

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [room.id]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    soundEngine.unlock();
    cameraRef.current.targetPanNorm = null;
    dragRef.current = {
      active: true,
      id: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      startY: e.clientY,
      movedDist: 0,
    };
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || !drag.active || drag.id !== e.pointerId) return;

    const dx = e.clientX - drag.lastX;
    drag.lastX = e.clientX;
    drag.movedDist += Math.abs(dx) + Math.abs(e.clientY - drag.startY) * 0.2;

    const canvas = canvasRef.current;
    const viewW = canvas?.clientWidth || 390;
    const maxPanX = Math.max(120, cameraRef.current.drawW - viewW);
    cameraRef.current.panNorm = Math.max(
      0,
      Math.min(1, cameraRef.current.panNorm - dx / maxPanX)
    );
    cameraRef.current.vx = -(dx / maxPanX) * 14;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;

    if (drag.movedDist < 12 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const tx = e.clientX - rect.left;
      const ty = e.clientY - rect.top;

      // 1. Check renovation pins first
      for (const pin of pinHitboxesRef.current) {
        if (Math.hypot(tx - pin.x, ty - pin.y) <= 28) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
          latestPropsRef.current.onSelectSlot(pin.slot);
          return;
        }
      }

      // 2. Check walking heroes tap reaction
      for (const actor of actorsRef.current) {
        if (Math.hypot(tx - actor.screenX, ty - actor.screenY) <= 36) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
          actor.hopTimer = 0.42;
          actor.speechText =
            actor.char.lobbyQuotes[
              actor.quoteIndex % actor.char.lobbyQuotes.length
            ];
          actor.quoteIndex++;
          actor.speechTimer = 4.2;
          return;
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none bg-[#0D0A1A]"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        style={{ touchAction: 'none' }}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />
    </div>
  );
};
