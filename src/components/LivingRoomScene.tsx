import React, { useEffect, useMemo, useRef } from 'react';
import { ALIEN_PETS, SQUAD_HEROES, type CharacterProfile } from '../data/characters';
import {
  CABIN_STYLE_IMAGES,
  DECK_STYLE_IMAGES,
  ROOM_ZONE_SPOTS,
  resolveStyleVariant,
  type DeckStyleVariant,
  type RoomZoneSpot,
} from '../data/rooms';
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
  previewSlot: { slotId: string; styleId: string } | null;
  recentRenovatedSlotId: string | null;
  onSelectSlot: (slot: RoomSlotBlueprint) => void;
}

interface FloorWaypoint {
  id: string;
  nx: number;
  ny: number;
  activityEmoji?: string;
}

// Foreground unobstructed floor path of cabin_after_v2.jpg (strictly in front of sofa, table & pet bed)
const FLOOR_NODES: FloorWaypoint[] = [
  { id: 'left', nx: 0.19, ny: 0.84, activityEmoji: '🪐' },
  { id: 'center_l', nx: 0.35, ny: 0.87, activityEmoji: '☕' },
  { id: 'center', nx: 0.51, ny: 0.88, activityEmoji: '✨' },
  { id: 'center_r', nx: 0.67, ny: 0.86, activityEmoji: '🐾' },
  { id: 'right', nx: 0.82, ny: 0.83, activityEmoji: '💎' },
  { id: 'hearth', nx: 0.76, ny: 0.77, activityEmoji: '🔥' },
];

const FLOOR_BY_ID: Record<string, FloorWaypoint> = Object.fromEntries(
  FLOOR_NODES.map((n) => [n.id, n])
);

const FLOOR_EDGES: Array<[string, string]> = [
  ['left', 'center_l'],
  ['center_l', 'center'],
  ['center', 'center_r'],
  ['center_r', 'right'],
  ['center_r', 'hearth'],
  ['right', 'hearth'],
];

const ADJACENCY: Record<string, string[]> = {};
for (const n of FLOOR_NODES) ADJACENCY[n.id] = [];
for (const [a, b] of FLOOR_EDGES) {
  ADJACENCY[a]?.push(b);
  ADJACENCY[b]?.push(a);
}

function findPath(startId: string, endId: string): string[] {
  if (startId === endId) return [endId];
  const q: string[] = [startId];
  const parent: Record<string, string | null> = { [startId]: null };
  while (q.length > 0) {
    const cur = q.shift()!;
    if (cur === endId) break;
    for (const nxt of ADJACENCY[cur] || []) {
      if (!(nxt in parent)) {
        parent[nxt] = cur;
        q.push(nxt);
      }
    }
  }
  if (!(endId in parent)) return [endId];
  const path: string[] = [];
  let trace: string | null = endId;
  while (trace) {
    path.push(trace);
    trace = parent[trace] ?? null;
  }
  path.reverse();
  return path.slice(1);
}

const WALK_SEQUENCE = [0, 1, 2, 1] as const;

const CREW_PAIR_DIALOGUES: Array<{
  aId: string;
  bId: string;
  lineA: string;
  lineB: string;
}> = [
  {
    aId: 'sola',
    bId: 'bron',
    lineA: 'Брон, как тебе уют в нашей каюте?',
    lineB: 'Шикарно, Сола! А диван-облако вообще супер!',
  },
  {
    aId: 'kvint',
    bId: 'sola',
    lineA: 'Сола, зацени плазма-камин в стиле Кибер!',
    lineB: 'Ого, сияет невероятно! И Королевский Люкс тоже хорош!',
  },
  {
    aId: 'kvint',
    bId: 'bron',
    lineA: 'Брон, поможешь поменять люстру на неоновые кольца?',
    lineB: 'Легко! Подавай инструмент, четыре руки!',
  },
  {
    aId: 'sola',
    bId: 'bron',
    lineA: 'Люми снова занял лучшую подушку у камина.',
    lineB: 'Это кошачья привилегия на борту STAR NEST!',
  },
  {
    aId: 'kvint',
    bId: 'sola',
    lineA: 'Мои новые шаги в каюте — огонь, правда?',
    lineB: 'Настоящая космическая походка, механик!',
  },
];

interface WalkingActor {
  char: CharacterProfile;
  xNorm: number;
  yNorm: number;
  currentNodeId: string;
  recentNodes: string[];
  pathQueue: string[];
  speed: number;
  waitTimer: number;
  walkTime: number;
  facingLeft: boolean;
  quoteIndex: number;
  speechText: string | null;
  speechTimer: number;
  pendingReply: { text: string; delay: number } | null;
  customEmoji: string | null;
  screenX: number;
  screenY: number;
  spriteH: number;
}

interface PopAnimation {
  slotId: string;
  styleId: string;
  progress: number;
  duration: number;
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
  kind: 'mote' | 'ember' | 'puff' | 'spark';
}

interface PinScreenPos {
  slot: RoomSlotBlueprint;
  x: number;
  y: number;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function drawRoundedRect(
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
  previewSlot,
  recentRenovatedSlotId,
  onSelectSlot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const beforeImgRef = useRef<HTMLImageElement | null>(null);
  const styleImgsRef = useRef<Partial<Record<DeckStyleVariant, HTMLImageElement>>>({});
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const extractedPatchCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const animSheetCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const hammerIconRef = useRef<HTMLImageElement | null>(null);
  const popAnimRef = useRef<PopAnimation | null>(null);
  const dialogueCooldownRef = useRef<number>(5);
  const prevPreviewKeyRef = useRef<string | null>(null);

  const cameraRef = useRef({
    panNorm: 0.5,
    targetPanNorm: 0.5 as number | null,
    vx: 0,
    drawW: 900,
    drawH: 1200,
    originX: 0,
    originY: 0,
  });

  // All 5 characters now have genuine 4-frame walk animations (including Kvint!)
  const walkableCrew = [...SQUAD_HEROES, ...ALIEN_PETS].filter((c) =>
    Boolean(c.animSheet)
  );
  const startNodes = ['center_l', 'hearth', 'right', 'left', 'center_r'];

  const actorsRef = useRef<WalkingActor[]>(
    walkableCrew.map((char, idx) => {
      const nodeId = startNodes[idx] || 'center';
      const node = FLOOR_BY_ID[nodeId] || FLOOR_NODES[0];
      return {
        char,
        xNorm: node.nx,
        yNorm: node.ny,
        currentNodeId: nodeId,
        recentNodes: [nodeId],
        pathQueue: [],
        speed: char.group === 'pet' ? 0.052 : 0.04 + (idx % 2) * 0.006,
        waitTimer: 2.0 + idx * 1.3,
        walkTime: idx * 0.9,
        facingLeft: idx % 2 === 1,
        quoteIndex: 0,
        speechText: idx === 0 ? char.lobbyQuotes[0] : null,
        speechTimer: idx === 0 ? 4.2 : 0,
        pendingReply: null,
        customEmoji: null,
        screenX: 0,
        screenY: 0,
        spriteH: char.group === 'pet' ? 88 : 148,
      };
    })
  );

  const particlesRef = useRef<SceneParticle[]>(
    Array.from({ length: 18 }, (_, i) => {
      const isEmber = i < 6;
      return {
        x: isEmber
          ? 0.74 + (Math.random() - 0.5) * 0.06
          : 0.14 + Math.random() * 0.72,
        y: isEmber ? 0.52 - Math.random() * 0.05 : 0.2 + Math.random() * 0.65,
        vx: isEmber ? (Math.random() - 0.5) * 0.008 : (i % 2 === 0 ? 1 : -1) * 0.004,
        vy: isEmber ? -0.04 - Math.random() * 0.02 : -0.01 - (i % 3) * 0.003,
        size: isEmber ? 2 + (i % 2) : 1.8 + (i % 2),
        color: isEmber ? '#FDBA74' : i % 2 === 0 ? '#F6D28B' : '#C084FC',
        life: 1,
        maxLife: 1,
        kind: isEmber ? ('ember' as const) : ('mote' as const),
      };
    })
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
    previewSlot,
    onSelectSlot,
  });
  latestPropsRef.current = {
    room,
    roomState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    previewSlot,
    onSelectSlot,
  };

  const completedKey = useMemo(() => {
    const slots = roomState?.slots_json || {};
    const base = room.slots
      .map((s) => `${s.id}:${slots[s.id]?.activeStyle || ''}`)
      .join('|');
    const prev = previewSlot ? `|P=${previewSlot.slotId}:${previewSlot.styleId}` : '';
    return base + prev;
  }, [room.slots, roomState?.slots_json, previewSlot]);

  const spawnFurniturePop = (slotId: string, styleId: string, strong = false) => {
    const spot = ROOM_ZONE_SPOTS[`${room.id}:${slotId}`];
    popAnimRef.current = {
      slotId,
      styleId,
      progress: 0,
      duration: strong ? 0.62 : 0.48,
    };
    if (!spot) return;

    // Soft white/cream construction dust puffs around furniture
    const puffCount = strong ? 18 : 12;
    for (let i = 0; i < puffCount; i++) {
      const ang = (Math.PI * 2 * i) / puffCount + Math.random() * 0.3;
      const spd = 0.05 + Math.random() * 0.08;
      particlesRef.current.push({
        x: spot.nx + (Math.random() - 0.5) * spot.rx * 0.35,
        y: spot.ny + (Math.random() - 0.5) * spot.ry * 0.35,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.02,
        size: 10 + Math.random() * 12,
        color: '#FFF7E8',
        life: 0.48 + Math.random() * 0.25,
        maxLife: 0.72,
        kind: 'puff',
      });
    }

    // Golden sparks
    const sparkCount = strong ? 26 : 14;
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.25;
      const spd = 0.08 + Math.random() * 0.14;
      particlesRef.current.push({
        x: spot.nx,
        y: spot.ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.04,
        size: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#FFE066' : '#FFFFFF',
        life: 0.65 + Math.random() * 0.3,
        maxLife: 0.95,
        kind: 'spark',
      });
    }
  };

  // Extract feathered zone patch for a specific 3D style variant so pop-in animates the actual new model!
  const getOrExtractZonePatch = (
    slotId: string,
    variant: DeckStyleVariant
  ): HTMLCanvasElement | null => {
    const cacheKey = `${room.id}:${slotId}:${variant}`;
    const existing = extractedPatchCacheRef.current.get(cacheKey);
    if (existing) return existing;

    const styleImg =
      styleImgsRef.current[variant] || styleImgsRef.current.scandi;
    const spot = ROOM_ZONE_SPOTS[`${room.id}:${slotId}`];
    if (!styleImg || !styleImg.complete || !spot) return null;

    const w = styleImg.naturalWidth || 900;
    const h = styleImg.naturalHeight || 1200;
    const patchW = Math.max(40, Math.round(spot.rx * 2 * w));
    const patchH = Math.max(40, Math.round(spot.ry * 2 * h));
    const left = Math.round(spot.nx * w - patchW / 2);
    const top = Math.round(spot.ny * h - patchH / 2);

    const patch = document.createElement('canvas');
    patch.width = patchW;
    patch.height = patchH;
    const pctx = patch.getContext('2d');
    if (!pctx) return null;

    pctx.save();
    pctx.translate(patchW / 2, patchH / 2);
    const r = Math.max(patchW, patchH) / 2;
    pctx.scale((patchW / 2) / r, (patchH / 2) / r);
    const grad = pctx.createRadialGradient(0, 0, r * 0.28, 0, 0, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.74, 'rgba(255,255,255,0.96)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    pctx.fillStyle = grad;
    pctx.beginPath();
    pctx.arc(0, 0, r, 0, Math.PI * 2);
    pctx.fill();
    pctx.restore();

    pctx.globalCompositeOperation = 'source-in';
    pctx.drawImage(styleImg, left, top, patchW, patchH, 0, 0, patchW, patchH);

    extractedPatchCacheRef.current.set(cacheKey, patch);
    return patch;
  };

  const rebuildComposite = (excludeSlotId?: string) => {
    const beforeImg = beforeImgRef.current;
    const defaultAfter =
      styleImgsRef.current.scandi || styleImgsRef.current.neo;
    if (!beforeImg || !defaultAfter) return;

    const w = defaultAfter.naturalWidth || 900;
    const h = defaultAfter.naturalHeight || 1200;

    if (!compositeCanvasRef.current) {
      compositeCanvasRef.current = document.createElement('canvas');
    }
    const comp = compositeCanvasRef.current;
    comp.width = w;
    comp.height = h;
    const cctx = comp.getContext('2d');
    if (!cctx) return;

    // 1. Base unrenovated room
    cctx.drawImage(beforeImg, 0, 0, w, h);

    const { room: curRoom, roomState: curState, previewSlot: curPreview } =
      latestPropsRef.current;
    const slotsMap = curState?.slots_json || {};

    // 2. Draw repaired layers in depth order, each pulling its own real 3D style image
    const activeLayers: Array<{
      slotId: string;
      styleId: string;
      spot: RoomZoneSpot;
    }> = [];

    curRoom.slots.forEach((slot) => {
      if (excludeSlotId && slot.id === excludeSlotId) return;
      const isPrev = curPreview && curPreview.slotId === slot.id;
      const styleId = isPrev
        ? curPreview!.styleId
        : slotsMap[slot.id]?.activeStyle;
      if (!styleId) return;
      const spot = ROOM_ZONE_SPOTS[`${curRoom.id}:${slot.id}`];
      if (!spot) return;
      activeLayers.push({ slotId: slot.id, styleId, spot });
    });

    activeLayers.sort((a, b) => a.spot.zY - b.spot.zY);

    for (const layer of activeLayers) {
      const slotMeta = curRoom.slots.find((s) => s.id === layer.slotId);
      const styleMeta = slotMeta?.styles.find((st) => st.id === layer.styleId);
      const spriteImg = styleMeta?.spriteUrl
        ? spriteImgCacheRef.current.get(styleMeta.spriteUrl)
        : null;

      if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
        const sw = layer.spot.rx * 2 * w;
        const sh = layer.spot.ry * 2 * h;
        cctx.drawImage(
          spriteImg,
          layer.spot.nx * w - sw / 2,
          layer.spot.ny * h - sh / 2,
          sw,
          sh
        );
      } else {
        const variant = resolveStyleVariant(layer.styleId);
        const patch = getOrExtractZonePatch(layer.slotId, variant);
        if (patch) {
          cctx.drawImage(
            patch,
            layer.spot.nx * w - patch.width / 2,
            layer.spot.ny * h - patch.height / 2
          );
        }
      }
    }
  };

  // Load room base art + all 3 physically distinct 3D style masters + walk sheets + 3D hammer badge
  useEffect(() => {
    const beforeSrc =
      room.beforeImage || '/assets/rooms/living_room/cabin_before_v2.jpg';
    const styleUrls =
      room.id === 'living_room' ? CABIN_STYLE_IMAGES : DECK_STYLE_IMAGES;

    let mounted = true;
    extractedPatchCacheRef.current.clear();

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img);
        img.src = src;
      });

    void Promise.all([
      loadImg(beforeSrc),
      loadImg(styleUrls.scandi),
      loadImg(styleUrls.neo),
      loadImg(styleUrls.luxe),
    ]).then(([b, sc, ne, lx]) => {
      if (!mounted) return;
      beforeImgRef.current = b;
      styleImgsRef.current = { scandi: sc, neo: ne, luxe: lx };
      rebuildComposite(popAnimRef.current?.slotId);
    });

    for (const slot of room.slots) {
      for (const st of slot.styles) {
        if (st.spriteUrl && !spriteImgCacheRef.current.has(st.spriteUrl)) {
          const sp = new Image();
          sp.onload = () => rebuildComposite(popAnimRef.current?.slotId);
          sp.src = st.spriteUrl;
          spriteImgCacheRef.current.set(st.spriteUrl, sp);
        }
      }
    }

    if (!hammerIconRef.current) {
      const hm = new Image();
      hm.src = '/assets/ui/icon_hammer.png';
      hammerIconRef.current = hm;
    }

    for (const char of walkableCrew) {
      if (char.animSheet && !animSheetCacheRef.current.has(char.id)) {
        const sheet = new Image();
        sheet.src = char.animSheet;
        animSheetCacheRef.current.set(char.id, sheet);
      }
    }

    return () => {
      mounted = false;
    };
  }, [room.id, room.beforeImage, room.afterImages?.neo]);

  useEffect(() => {
    rebuildComposite(popAnimRef.current?.slotId);
  }, [completedKey]);

  // Trigger live spring pop-in animation whenever user selects a furniture option in RenovateSheet
  useEffect(() => {
    if (!previewSlot) {
      prevPreviewKeyRef.current = null;
      return;
    }
    const key = `${previewSlot.slotId}:${previewSlot.styleId}`;
    if (prevPreviewKeyRef.current !== key) {
      prevPreviewKeyRef.current = key;
      spawnFurniturePop(previewSlot.slotId, previewSlot.styleId, false);
      rebuildComposite(previewSlot.slotId);
    }
  }, [previewSlot]);

  // Smooth pan to focused slot
  useEffect(() => {
    if (!focusSlotId) return;
    const spot = ROOM_ZONE_SPOTS[`${room.id}:${focusSlotId}`];
    if (spot) {
      cameraRef.current.targetPanNorm = Math.max(0, Math.min(1, spot.nx));
    }
  }, [focusSlotId, room.id]);

  // Fireworks + celebratory spring pop-in on confirm
  useEffect(() => {
    if (!recentRenovatedSlotId) return;
    const spot = ROOM_ZONE_SPOTS[`${room.id}:${recentRenovatedSlotId}`];
    if (spot) {
      cameraRef.current.targetPanNorm = Math.max(0, Math.min(1, spot.nx));
    }
    const styleId = roomState?.slots_json?.[recentRenovatedSlotId]?.activeStyle || '';
    spawnFurniturePop(recentRenovatedSlotId, styleId, true);
    rebuildComposite(recentRenovatedSlotId);

    const cheering = actorsRef.current[0];
    if (cheering) {
      cheering.pendingReply = null;
      if (spot?.node) {
        cheering.pathQueue = findPath(cheering.currentNodeId, spot.node);
        cheering.recentNodes = [...cheering.recentNodes.slice(-2), spot.node];
      }
      cheering.waitTimer = 4.6;
      cheering.speechText =
        cheering.char.matchWinQuotes[0] || 'Как же круто смотрится!';
      cheering.speechTimer = 4.2;
    }
  }, [recentRenovatedSlotId]);

  // 60 FPS Render & Unscripted Walk Loop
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

      const isWideRoom = curRoom.id !== 'living_room';
      const imgW = isWideRoom ? 1600 : 900;
      const imgH = isWideRoom ? 900 : 1200;
      const ratio = imgW / imgH;
      const drawW = Math.max(viewW * 1.24, viewH * ratio);
      const drawH = drawW / ratio;
      cam.drawW = drawW;
      cam.drawH = drawH;

      if (cam.targetPanNorm !== null) {
        const diff = cam.targetPanNorm - cam.panNorm;
        cam.panNorm += diff * Math.min(1, dt * 6);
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

      // Advance active pop-in animation
      if (popAnimRef.current) {
        popAnimRef.current.progress += dt / popAnimRef.current.duration;
        if (popAnimRef.current.progress >= 1) {
          popAnimRef.current = null;
          rebuildComposite();
        }
      }

      // Unscripted AI for 4 real-walk characters
      dialogueCooldownRef.current = Math.max(0, dialogueCooldownRef.current - dt);
      for (const actor of actorsRef.current) {
        if (actor.speechTimer > 0) {
          actor.speechTimer -= dt;
          if (actor.speechTimer <= 0) actor.speechText = null;
        }
        if (actor.pendingReply) {
          actor.pendingReply.delay -= dt;
          if (actor.pendingReply.delay <= 0) {
            actor.speechText = actor.pendingReply.text;
            actor.speechTimer = 4.0;
            actor.pendingReply = null;
          }
        }

        if (actor.pathQueue.length > 0) {
          actor.customEmoji = null;
          const nextId = actor.pathQueue[0];
          const node = FLOOR_BY_ID[nextId];
          if (!node) {
            actor.pathQueue.shift();
          } else {
            const dx = node.nx - actor.xNorm;
            const dy = node.ny - actor.yNorm;
            const dist = Math.hypot(dx, dy);

            if (dist > 0.005) {
              const ease =
                actor.pathQueue.length === 1
                  ? Math.max(0.45, Math.min(1, dist / 0.06))
                  : 1;
              const step = Math.min(dist, actor.speed * ease * dt);
              if (Math.abs(dx) > 0.002) {
                actor.facingLeft = dx < 0;
              }
              actor.xNorm += (dx / dist) * step;
              actor.yNorm += (dy / dist) * step;
              actor.walkTime += dt * ease * (actor.char.group === 'pet' ? 9.2 : 7.4);
            } else {
              actor.xNorm = node.nx;
              actor.yNorm = node.ny;
              actor.currentNodeId = nextId;
              actor.pathQueue.shift();
            }
          }
        } else {
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            actor.customEmoji = null;
            const candidates = FLOOR_NODES.map((n) => n.id).filter(
              (id) => id !== actor.currentNodeId && !actor.recentNodes.includes(id)
            );
            const fallback = FLOOR_NODES.map((n) => n.id).filter(
              (id) => id !== actor.currentNodeId
            );
            const pool = candidates.length > 0 ? candidates : fallback;
            let destId = pool[Math.floor(Math.random() * pool.length)] || 'center';

            if (actor.char.group === 'pet') {
              const roll = Math.random();
              if (roll < 0.32) {
                const heroes = actorsRef.current.filter(
                  (a) => a.char.group === 'squad' && a.currentNodeId !== actor.currentNodeId
                );
                const pick = heroes[Math.floor(Math.random() * heroes.length)];
                if (pick) {
                  destId = pick.currentNodeId;
                  actor.customEmoji = '🐾';
                }
              } else if (roll < 0.56) {
                actor.customEmoji = '💤';
                actor.waitTimer = 6.5 + Math.random() * 4.5;
              }
            }

            if (actor.waitTimer <= 0) {
              actor.pathQueue = findPath(actor.currentNodeId, destId);
              actor.recentNodes = [...actor.recentNodes.slice(-2), destId];
              actor.waitTimer = 4.2 + Math.random() * 5.8;
            }
          }
        }
      }

      // Occasional pair mini-dialogue between idle squad heroes (Sola, Kvint, Bron)
      if (dialogueCooldownRef.current <= 0) {
        const idleSquad = actorsRef.current.filter(
          (a) =>
            a.char.group === 'squad' &&
            a.pathQueue.length === 0 &&
            !a.speechText &&
            !a.pendingReply
        );
        if (idleSquad.length >= 2) {
          for (let i = 0; i < idleSquad.length; i++) {
            for (let j = i + 1; j < idleSquad.length; j++) {
              const a = idleSquad[i];
              const b = idleSquad[j];
              const pair = CREW_PAIR_DIALOGUES.find(
                (d) =>
                  (d.aId === a.char.id && d.bId === b.char.id) ||
                  (d.aId === b.char.id && d.bId === a.char.id)
              );
              if (pair) {
                const first = pair.aId === a.char.id ? a : b;
                const second = first === a ? b : a;
                first.facingLeft = second.xNorm < first.xNorm;
                second.facingLeft = first.xNorm < second.xNorm;
                first.waitTimer = Math.max(first.waitTimer, 6.2);
                second.waitTimer = Math.max(second.waitTimer, 7.2);
                first.speechText = pair.lineA;
                first.speechTimer = 3.5;
                second.pendingReply = { text: pair.lineB, delay: 2.3 };
                dialogueCooldownRef.current = 18;
                break;
              }
            }
            if (dialogueCooldownRef.current > 0) break;
          }
        }
      }

      // Dynamic fireplace style & embers color
      const curPreview = latestPropsRef.current.previewSlot;
      const fireplaceStyleId =
        curPreview?.slotId === 'fireplace'
          ? curPreview.styleId
          : curRoomState?.slots_json?.fireplace?.activeStyle || '';
      const fireplaceDone = Boolean(fireplaceStyleId);
      const fireVariant = resolveStyleVariant(fireplaceStyleId);
      const emberHex =
        fireVariant === 'neo'
          ? '#7DD3FC'
          : fireVariant === 'luxe'
          ? '#F0ABFC'
          : '#FDBA74';
      const fireGlowRgb =
        fireVariant === 'neo'
          ? '56, 189, 248'
          : fireVariant === 'luxe'
          ? '192, 132, 252'
          : '251, 146, 60';
      const nextParticles: SceneParticle[] = [];
      for (const p of particlesRef.current) {
        if (p.kind === 'ember') {
          p.x += (p.vx + Math.sin(tSec * 4.2 + p.y * 35) * 0.002) * dt;
          p.y += p.vy * dt;
          if (p.y < 0.36) {
            p.y = 0.52;
            p.x = 0.74 + (Math.random() - 0.5) * 0.05;
          }
          nextParticles.push(p);
        } else if (p.kind === 'mote') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 0.1) p.y = 0.85;
          nextParticles.push(p);
        } else {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'puff') {
            p.size += 18 * dt;
          } else {
            p.vy += 0.22 * dt;
          }
          if (p.life > 0) nextParticles.push(p);
        }
      }
      particlesRef.current = nextParticles;

      // === RENDER ===
      ctx.clearRect(0, 0, viewW, viewH);

      const comp = compositeCanvasRef.current;
      if (comp) {
        ctx.drawImage(comp, originX, originY, drawW, drawH);
      } else {
        ctx.fillStyle = '#0D0A1A';
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // Active Spring Pop-In Furniture Layer (pops in the actual distinct 3D furniture model!)
      const activePop = popAnimRef.current;
      if (activePop) {
        const pSpot = ROOM_ZONE_SPOTS[`${curRoom.id}:${activePop.slotId}`];
        if (pSpot) {
          const variant = resolveStyleVariant(activePop.styleId);
          const patch = getOrExtractZonePatch(activePop.slotId, variant);
          if (patch) {
            const styleImg =
              styleImgsRef.current[variant] || styleImgsRef.current.scandi;
            const natW = styleImg?.naturalWidth || imgW;
            const natH = styleImg?.naturalHeight || imgH;
            const pw = (patch.width / natW) * drawW;
            const ph = (patch.height / natH) * drawH;
            const cx = originX + pSpot.nx * drawW;
            const cy = originY + pSpot.ny * drawH;
            const rawScale = easeOutBack(Math.min(1, activePop.progress));
            const s = 0.36 + 0.64 * rawScale;
            const lift = (1 - Math.min(1, activePop.progress)) * -14;

            ctx.save();
            ctx.translate(cx, cy + lift);
            ctx.scale(s, s);
            ctx.shadowColor = 'rgba(255, 224, 120, 0.7)';
            ctx.shadowBlur = 18;
            ctx.drawImage(patch, -pw / 2, -ph / 2, pw, ph);
            ctx.restore();
          }
        }
      }

      // Dynamic fireplace light pulse matching selected style
      if (fireplaceDone && curRoom.id === 'living_room') {
        const fx = originX + 0.74 * drawW;
        const fy = originY + 0.51 * drawH;
        const flicker = 0.24 + 0.08 * Math.sin(tSec * 9);
        const fireGlow = ctx.createRadialGradient(fx, fy, 6, fx, fy, drawW * 0.12);
        fireGlow.addColorStop(0, `rgba(${fireGlowRgb}, ${flicker.toFixed(2)})`);
        fireGlow.addColorStop(1, `rgba(${fireGlowRgb}, 0)`);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = fireGlow;
        ctx.beginPath();
        ctx.arc(fx, fy, drawW * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft edge scrims for airy top HUD & bottom Playrix buttons
      const topGrad = ctx.createLinearGradient(0, 0, 0, 105);
      topGrad.addColorStop(0, 'rgba(9, 6, 20, 0.68)');
      topGrad.addColorStop(1, 'rgba(9, 6, 20, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, viewW, 105);

      const botGrad = ctx.createLinearGradient(0, viewH - 125, 0, viewH);
      botGrad.addColorStop(0, 'rgba(9, 6, 20, 0)');
      botGrad.addColorStop(1, 'rgba(9, 6, 20, 0.72)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, viewH - 125, viewW, 125);

      // Dust puffs & sparkles
      for (const p of particlesRef.current) {
        if (p.kind === 'ember' && !fireplaceDone) continue;
        const px = originX + p.x * drawW;
        const py = originY + p.y * drawH;
        ctx.save();
        if (p.kind === 'puff') {
          ctx.globalAlpha = Math.max(0, (p.life / p.maxLife) * 0.45);
          ctx.fillStyle = p.kind === 'ember' ? emberHex : p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha =
            p.kind === 'mote'
              ? 0.24 + 0.25 * Math.sin(tSec * 2 + p.x * 20)
              : Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.kind === 'ember' ? emberHex : p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw 4 Real-Walk Characters sorted by depth
      const sortedActors = [...actorsRef.current].sort((a, b) => a.yNorm - b.yNorm);
      for (const actor of sortedActors) {
        const ax = originX + actor.xNorm * drawW;
        const footY = originY + actor.yNorm * drawH;
        const isMoving = actor.pathQueue.length > 0;

        const baseRatio =
          actor.char.id === 'sola'
            ? 0.185
            : actor.char.id === 'bron'
            ? 0.175
            : actor.char.id === 'kvint'
            ? 0.148
            : actor.char.id === 'lumi'
            ? 0.102
            : 0.106;
        const depthScale = Math.max(
          0.92,
          Math.min(1.12, 0.94 + ((actor.yNorm - 0.77) / 0.11) * 0.16)
        );
        const targetH = Math.round(drawH * baseRatio * depthScale);

        const sheet = animSheetCacheRef.current.get(actor.char.id);
        const sheetReady = Boolean(
          sheet && sheet.complete && sheet.naturalWidth >= 1024
        );

        actor.screenX = ax;
        actor.screenY = footY - targetH * 0.5;
        actor.spriteH = targetH;

        ctx.save();
        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(
          ax,
          footY + 2,
          Math.max(16, targetH * 0.28),
          Math.max(5, targetH * 0.09),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        if (sheetReady && sheet) {
          const frameIdx = isMoving
            ? WALK_SEQUENCE[Math.floor(actor.walkTime) % WALK_SEQUENCE.length]
            : 3;
          const sx = frameIdx * 256;
          const breathe = isMoving
            ? 1
            : 1 + Math.sin(tSec * 2.4 + actor.walkTime) * 0.008;
          const frameH = targetH * breathe;

          ctx.save();
          ctx.translate(ax, footY);
          if (actor.facingLeft) {
            ctx.scale(-1, 1);
          }
          ctx.drawImage(
            sheet,
            sx,
            0,
            256,
            256,
            -targetH / 2,
            -frameH + targetH * 0.03,
            targetH,
            frameH
          );
          ctx.restore();
        }

        // Subtle activity pill when idle (only when no dialogue open)
        if (!isMoving && !actor.speechText) {
          const displayEmoji =
            actor.customEmoji || FLOOR_BY_ID[actor.currentNodeId]?.activityEmoji;
          if (displayEmoji && actor.waitTimer < 4.5) {
            const py = footY - targetH - 12 + Math.sin(tSec * 2.2 + ax) * 2;
            ctx.save();
            ctx.globalAlpha = Math.min(0.92, actor.waitTimer * 0.65);
            drawRoundedRect(ctx, ax - 14, py - 11, 28, 21, 10.5);
            ctx.fillStyle = '#FFFDF8';
            ctx.fill();
            ctx.strokeStyle = actor.char.accentHex;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(displayEmoji, ax, py);
            ctx.restore();
          }
        }

        // Playrix-style warm cream comic speech bubble
        if (actor.speechText) {
          ctx.font = '700 11.5px Inter, sans-serif';
          const lines = wrapTextLines(ctx, actor.speechText, 170);
          const lineH = 14.5;
          const bw = Math.max(
            ctx.measureText(actor.char.name).width + 26,
            Math.max(...lines.map((ln) => ctx.measureText(ln).width)) + 22
          );
          const bh = lines.length * lineH + 27;
          const bx = Math.max(10, Math.min(viewW - bw - 10, ax - bw / 2));
          const by = Math.max(82, footY - targetH - bh - 10);

          ctx.save();
          ctx.globalAlpha = Math.min(1, actor.speechTimer * 1.5);
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;
          drawRoundedRect(ctx, bx, by, bw, bh, 14);
          ctx.fillStyle = '#FFFDF8';
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = '#E2CFA9';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '900 9.5px Inter, sans-serif';
          ctx.fillStyle = '#7C3AED';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(actor.char.name.toUpperCase(), bx + 11, by + 6);

          ctx.font = '700 11px Inter, sans-serif';
          ctx.fillStyle = '#2C1D48';
          lines.forEach((ln, li) => {
            ctx.fillText(ln, bx + 11, by + 19 + li * lineH);
          });
          ctx.restore();
        }
        ctx.restore();
      }

      // Max 2 Clean Glossy Task Beacons (hidden while preview picker is open)
      const pins: PinScreenPos[] = [];
      const slotsMap = curRoomState?.slots_json || {};
      const nextTasks = latestPropsRef.current.previewSlot
        ? []
        : curRoom.slots.filter((s) => !slotsMap[s.id]?.activeStyle).slice(0, 2);
      const hmImg = hammerIconRef.current;
      const hmReady = Boolean(hmImg && hmImg.complete && hmImg.naturalWidth > 0);

      for (const slot of nextTasks) {
        const spot = ROOM_ZONE_SPOTS[`${curRoom.id}:${slot.id}`];
        if (!spot) continue;
        const floatY = Math.sin(tSec * 2.8 + slot.order) * 3.5;
        const px = originX + spot.nx * drawW;
        const py = originY + spot.ny * drawH + floatY;
        pins.push({ slot, x: px, y: py });

        const cost = slot.styles[0].costStars;
        const canAfford = adminNow || starsNow >= cost;

        ctx.save();
        if (canAfford) {
          const pulseProg = (tSec * 0.85 + slot.order * 0.3) % 1;
          ctx.globalAlpha = (1 - pulseProg) * 0.6;
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py, 22 + pulseProg * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(px, py, 22, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(px - 20, py - 20, px + 20, py + 20);
        if (canAfford) {
          grad.addColorStop(0, '#FFF8DB');
          grad.addColorStop(0.55, '#F6D28B');
          grad.addColorStop(1, '#D97706');
        } else {
          grad.addColorStop(0, '#5B439E');
          grad.addColorStop(1, '#2B1B59');
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFDF5';
        ctx.stroke();

        if (hmReady && hmImg) {
          ctx.drawImage(hmImg, px - 14, py - 15, 28, 28);
        }

        // Bottom star price pill
        const tagW = 32;
        const tagH = 16;
        drawRoundedRect(ctx, px - tagW / 2, py + 13, tagW, tagH, 8);
        ctx.fillStyle = canAfford ? '#16A34A' : '#1E143B';
        ctx.fill();
        ctx.strokeStyle = '#FFF8DB';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${cost}★`, px, py + 21.2);
        ctx.restore();
      }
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

      for (const pin of pinHitboxesRef.current) {
        if (Math.hypot(tx - pin.x, ty - pin.y) <= 32) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
          latestPropsRef.current.onSelectSlot(pin.slot);
          return;
        }
      }

      for (const actor of actorsRef.current) {
        if (
          Math.abs(tx - actor.screenX) <= 38 &&
          Math.abs(ty - actor.screenY) <= Math.max(44, actor.spriteH * 0.55)
        ) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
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
