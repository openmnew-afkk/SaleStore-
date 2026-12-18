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
  zoomMode: 'overview' | 'closeup';
  designMode: boolean;
  onZoomModeChange?: (mode: 'overview' | 'closeup') => void;
  onSelectSlot: (slot: RoomSlotBlueprint) => void;
}

interface FloorWaypoint {
  id: string;
  nx: number;
  ny: number;
  lookLeft?: boolean;
  activityEmoji?: string;
}

// 10 varied 2D anchors across the cabin (porthole, sofa, shelf, table, pet bed, hearth, stroll spots)
const FLOOR_NODES: FloorWaypoint[] = [
  { id: 'window_view', nx: 0.18, ny: 0.82, lookLeft: true, activityEmoji: '🪐' },
  { id: 'sofa_left', nx: 0.28, ny: 0.85, activityEmoji: '🛋️' },
  { id: 'sofa_spot', nx: 0.39, ny: 0.86, activityEmoji: '☕' },
  { id: 'shelf', nx: 0.44, ny: 0.8, activityEmoji: '🔧' },
  { id: 'center', nx: 0.5, ny: 0.89, activityEmoji: '✨' },
  { id: 'table_spot', nx: 0.58, ny: 0.83, activityEmoji: '📖' },
  { id: 'pet_bed', nx: 0.65, ny: 0.81, activityEmoji: '💤' },
  { id: 'center_r', nx: 0.71, ny: 0.87, activityEmoji: '🐾' },
  { id: 'hearth', nx: 0.78, ny: 0.78, lookLeft: false, activityEmoji: '🔥' },
  { id: 'right', nx: 0.85, ny: 0.84, lookLeft: true, activityEmoji: '💎' },
];

const MAX_CONCURRENT_WALKERS = 2;

const STAR_BACKDROP = Array.from({ length: 30 }, (_, i) => ({
  x: ((i * 37) % 97) / 97,
  y: ((i * 53) % 89) / 89,
  r: 0.9 + (i % 3) * 0.55,
  phase: i * 1.13,
}));

const FLOOR_BY_ID: Record<string, FloorWaypoint> = Object.fromEntries(
  FLOOR_NODES.map((n) => [n.id, n])
);

const FLOOR_EDGES: Array<[string, string]> = [
  ['window_view', 'sofa_left'],
  ['sofa_left', 'sofa_spot'],
  ['sofa_spot', 'shelf'],
  ['sofa_spot', 'center'],
  ['shelf', 'table_spot'],
  ['center', 'table_spot'],
  ['center', 'center_r'],
  ['table_spot', 'pet_bed'],
  ['pet_bed', 'center_r'],
  ['pet_bed', 'hearth'],
  ['center_r', 'right'],
  ['center_r', 'hearth'],
  ['hearth', 'right'],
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
    lineA: 'Брон, как тебе наше новое Святилище?',
    lineB: 'Космос, Сола! А парящий диван вообще огонь!',
  },
  {
    aId: 'kvint',
    bId: 'sola',
    lineA: 'Сола, зацени очаг-портал в стиле Бирюзовая Аврора!',
    lineB: 'Сияет волшебно! И Звёздный Закат тоже супер!',
  },
  {
    aId: 'kvint',
    bId: 'bron',
    lineA: 'Брон, зажжём орбитальную голо-люстру?',
    lineB: 'Легко! Включай питание, четыре руки!',
  },
  {
    aId: 'sola',
    bId: 'bron',
    lineA: 'Люми снова спит у неоновой капсулы.',
    lineB: 'Главный хозяин Звёздного Святилища!',
  },
  {
    aId: 'kvint',
    bId: 'sola',
    lineA: 'Смотри, какие кристаллы в портале!',
    lineB: 'Лучшее место во всей галактике, механик!',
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
  zoomMode,
  designMode,
  onZoomModeChange,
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
  const popAnimRef = useRef<PopAnimation | null>(null);
  const dialogueCooldownRef = useRef<number>(5);
  const prevPreviewKeyRef = useRef<string | null>(null);

  const cameraRef = useRef({
    panNorm: 0.5,
    panYNorm: 0.5,
    targetPanNorm: 0.5 as number | null,
    vx: 0,
    vy: 0,
    zoom: zoomMode === 'closeup' ? 1.32 : 1.0,
    targetZoom: zoomMode === 'closeup' ? 1.32 : 1.0,
    drawW: 900,
    drawH: 1200,
    originX: 0,
    originY: 0,
  });

  // Sync camera targetZoom when user toggles Overview / Close-up button
  useEffect(() => {
    cameraRef.current.targetZoom = zoomMode === 'closeup' ? 1.32 : 1.0;
    if (zoomMode === 'overview') {
      cameraRef.current.targetPanNorm = 0.5;
      cameraRef.current.panYNorm = 0.5;
    }
  }, [zoomMode]);

  // All 5 characters now have genuine 4-frame walk animations (including Kvint!)
  const walkableCrew = [...SQUAD_HEROES, ...ALIEN_PETS].filter((c) =>
    Boolean(c.animSheet)
  );
  const startNodes = ['sofa_spot', 'hearth', 'window_view', 'pet_bed', 'center_r'];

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
        speed: char.group === 'pet' ? 0.048 : 0.036 + (idx % 2) * 0.005,
        waitTimer: 8.5 + idx * 3.8,
        walkTime: idx * 0.9,
        facingLeft: node.lookLeft ?? idx % 2 === 1,
        quoteIndex: 0,
        speechText: idx === 0 ? char.lobbyQuotes[0] : null,
        speechTimer: idx === 0 ? 4.2 : 0,
        pendingReply: null,
        customEmoji: nodeId === 'pet_bed' && char.group === 'pet' ? '💤' : null,
        screenX: 0,
        screenY: 0,
        spriteH: char.group === 'pet' ? 76 : 132,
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
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const dragRef = useRef<{
    active: boolean;
    id: number;
    startX: number;
    lastX: number;
    startY: number;
    lastY: number;
    movedDist: number;
  } | null>(null);

  const latestPropsRef = useRef({
    room,
    roomState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    previewSlot,
    designMode,
    onZoomModeChange,
    onSelectSlot,
  });
  latestPropsRef.current = {
    room,
    roomState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    previewSlot,
    designMode,
    onZoomModeChange,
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
    // Crisp solid core (0 -> 0.78) with smooth feathered outer rim (0.78 -> 1.0)
    const grad = pctx.createRadialGradient(0, 0, r * 0.78, 0, 0, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.92)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    pctx.fillStyle = grad;
    pctx.beginPath();
    pctx.arc(0, 0, r, 0, Math.PI * 2);
    pctx.fill();
    pctx.restore();

    // Clamp source coordinates inside [0..w, 0..h] so Safari/WebKit never drops out-of-bounds patches
    const srcX = Math.max(0, left);
    const srcY = Math.max(0, top);
    const srcRight = Math.min(w, left + patchW);
    const srcBottom = Math.min(h, top + patchH);
    const srcW = Math.max(1, srcRight - srcX);
    const srcH = Math.max(1, srcBottom - srcY);

    pctx.globalCompositeOperation = 'source-in';
    pctx.drawImage(
      styleImg,
      srcX,
      srcY,
      srcW,
      srcH,
      srcX - left,
      srcY - top,
      srcW,
      srcH
    );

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

    // 1. Base unrenovated room — or 100% renovated base fill when every slot is finished
    //    so zero dirty ceiling/corner pixels ever remain visible!
    const { room: curRoom, roomState: curState, previewSlot: curPreview } =
      latestPropsRef.current;
    const slotsMap = curState?.slots_json || {};

    const getEffectiveStyle = (slotId: string): string =>
      curPreview && curPreview.slotId === slotId
        ? curPreview.styleId
        : slotsMap[slotId]?.activeStyle || '';

    const allDone =
      curRoom.slots.length > 0 &&
      curRoom.slots.every((s) => Boolean(getEffectiveStyle(s.id)));

    if (allDone) {
      const baseStyleId =
        getEffectiveStyle('walls') || getEffectiveStyle('floor') || '';
      const baseVariant = resolveStyleVariant(baseStyleId);
      const baseImg = styleImgsRef.current[baseVariant] || defaultAfter;
      cctx.drawImage(baseImg, 0, 0, w, h);
    } else {
      cctx.drawImage(beforeImg, 0, 0, w, h);
    }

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
      room.beforeImage || '/assets/rooms/living_room/base_v3_before.jpg';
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

      // Smoothly interpolate zoom (Overview <-> Close-up toggle or pinch release)
      if (!pinchRef.current) {
        const zDiff = cam.targetZoom - cam.zoom;
        if (Math.abs(zDiff) > 0.002) {
          cam.zoom += zDiff * Math.min(1, dt * 7);
        } else {
          cam.zoom = cam.targetZoom;
        }
      }

      // Refined floating 3D diorama size: breathes cleanly between top HUD and bottom dock
      const baseDrawW = isWideRoom
        ? Math.max(viewW * 1.12, viewH * 0.85 * ratio)
        : Math.min(viewW * 0.94, viewH * 0.64 * ratio);
      const drawW = baseDrawW * cam.zoom;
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
      if (!dragRef.current?.active && Math.abs(cam.vy) > 0.001) {
        cam.panYNorm += cam.vy * dt;
        cam.vy *= Math.pow(0.04, dt);
      }
      cam.panNorm = Math.max(0, Math.min(1, cam.panNorm));
      cam.panYNorm = Math.max(0, Math.min(1, cam.panYNorm));

      const maxPanX = Math.max(0, drawW - viewW);
      const maxPanY = Math.max(0, drawH - viewH);
      const originX =
        viewW > drawW ? (viewW - drawW) / 2 : -maxPanX * cam.panNorm;
      const originY =
        viewH > drawH ? (viewH - drawH) * 0.51 : -maxPanY * cam.panYNorm;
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

      // Calm, unscripted AI: max 2 simultaneous walkers + longer serene dwells at room anchors
      dialogueCooldownRef.current = Math.max(0, dialogueCooldownRef.current - dt);
      const currentWalkers = actorsRef.current.filter(
        (a) => a.pathQueue.length > 0
      ).length;
      let startedWalksThisTick = 0;

      for (const actor of actorsRef.current) {
        if (actor.speechTimer > 0) {
          actor.speechTimer -= dt;
          if (actor.speechTimer <= 0) actor.speechText = null;
        }
        if (actor.pendingReply) {
          actor.pendingReply.delay -= dt;
          if (actor.pendingReply.delay <= 0) {
            actor.speechText = actor.pendingReply.text;
            actor.speechTimer = 4.2;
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
              actor.walkTime += dt * ease * (actor.char.group === 'pet' ? 8.8 : 7.0);
            } else {
              actor.xNorm = node.nx;
              actor.yNorm = node.ny;
              actor.currentNodeId = nextId;
              actor.pathQueue.shift();
              if (actor.pathQueue.length === 0) {
                if (typeof node.lookLeft === 'boolean') {
                  actor.facingLeft = node.lookLeft;
                }
                if (actor.char.group === 'pet' && nextId === 'pet_bed') {
                  actor.customEmoji = '💤';
                  actor.waitTimer = 14 + Math.random() * 6;
                }
              }
            }
          }
        } else {
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            if (currentWalkers + startedWalksThisTick >= MAX_CONCURRENT_WALKERS) {
              // Stay calmly engaged in current spot until a walker finishes
              actor.waitTimer = 4.0 + Math.random() * 4.5;
              continue;
            }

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
              if (roll < 0.32 && actor.currentNodeId !== 'pet_bed') {
                destId = 'pet_bed';
              } else if (roll < 0.6) {
                const heroes = actorsRef.current.filter(
                  (a) => a.char.group === 'squad' && a.currentNodeId !== actor.currentNodeId
                );
                const pick = heroes[Math.floor(Math.random() * heroes.length)];
                if (pick) {
                  destId = pick.currentNodeId;
                  actor.customEmoji = '🐾';
                }
              } else if (roll < 0.78) {
                actor.customEmoji = '💤';
                actor.waitTimer = 13 + Math.random() * 6;
              }
            }

            if (actor.waitTimer <= 0) {
              actor.pathQueue = findPath(actor.currentNodeId, destId);
              actor.recentNodes = [...actor.recentNodes.slice(-3), destId];
              actor.waitTimer =
                actor.char.group === 'pet'
                  ? 11 + Math.random() * 14
                  : 10 + Math.random() * 12;
              startedWalksThisTick += 1;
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

      // Dynamic crystal hearth-portal glow matching selected style
      const curPreview = latestPropsRef.current.previewSlot;
      const fireplaceStyleId =
        curPreview?.slotId === 'fireplace'
          ? curPreview.styleId
          : curRoomState?.slots_json?.fireplace?.activeStyle || '';
      const fireplaceDone = Boolean(fireplaceStyleId);
      const fireVariant = resolveStyleVariant(fireplaceStyleId);
      const emberHex =
        fireVariant === 'neo'
          ? '#67E8F9'
          : fireVariant === 'luxe'
          ? '#FDA4AF'
          : '#C4B5FD';
      const fireGlowRgb =
        fireVariant === 'neo'
          ? '56, 189, 248'
          : fireVariant === 'luxe'
          ? '244, 114, 182'
          : '167, 139, 250';
      const nextParticles: SceneParticle[] = [];
      for (const p of particlesRef.current) {
        if (p.kind === 'ember') {
          p.x += (p.vx + Math.sin(tSec * 4.2 + p.y * 35) * 0.002) * dt;
          p.y += p.vy * dt;
          if (p.y < 0.38) {
            p.y = 0.59;
            p.x = 0.87 + (Math.random() - 0.5) * 0.05;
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
      // Luminous cosmic twilight nebula backdrop behind the floating 3D diorama
      const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      bgGrad.addColorStop(0, '#0B0720');
      bgGrad.addColorStop(0.45, '#191040');
      bgGrad.addColorStop(1, '#090616');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Soft ambient nebula clouds framing the diorama
      const nebLeft = ctx.createRadialGradient(
        viewW * 0.14,
        viewH * 0.28,
        10,
        viewW * 0.14,
        viewH * 0.28,
        viewW * 0.72
      );
      nebLeft.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
      nebLeft.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = nebLeft;
      ctx.fillRect(0, 0, viewW, viewH);

      const nebRight = ctx.createRadialGradient(
        viewW * 0.88,
        viewH * 0.72,
        10,
        viewW * 0.88,
        viewH * 0.72,
        viewW * 0.65
      );
      nebRight.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
      nebRight.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = nebRight;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      for (const st of STAR_BACKDROP) {
        const sx = st.x * viewW;
        const sy = st.y * viewH;
        const tw = 0.28 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 1.45 + st.phase));
        ctx.globalAlpha = tw;
        ctx.fillStyle = st.r > 1.3 ? '#E9D5FF' : '#FFF8DB';
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const isFramedCard = !isWideRoom && cam.zoom < 1.12;
      const cardRadius = isFramedCard ? 28 : 0;

      const comp = compositeCanvasRef.current;
      if (comp) {
        if (isFramedCard) {
          // Outer soft neon aura halo behind the floating diorama card
          ctx.save();
          ctx.shadowColor = 'rgba(139, 92, 246, 0.44)';
          ctx.shadowBlur = 38;
          ctx.shadowOffsetY = 14;
          drawRoundedRect(ctx, originX, originY, drawW, drawH, cardRadius);
          ctx.fillStyle = '#0D0820';
          ctx.fill();
          ctx.restore();

          // Clip room artwork cleanly inside rounded diorama card
          ctx.save();
          drawRoundedRect(ctx, originX, originY, drawW, drawH, cardRadius);
          ctx.clip();
          ctx.drawImage(comp, originX, originY, drawW, drawH);

          // Soft atmospheric twilight sunbeam from the arched window to lift mood even before renovating
          const winBeam = ctx.createRadialGradient(
            originX + drawW * 0.2,
            originY + drawH * 0.42,
            12,
            originX + drawW * 0.36,
            originY + drawH * 0.54,
            drawW * 0.58
          );
          winBeam.addColorStop(0, 'rgba(196, 181, 253, 0.16)');
          winBeam.addColorStop(1, 'rgba(196, 181, 253, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = winBeam;
          ctx.fillRect(originX, originY, drawW, drawH);
          ctx.restore();

          // Sleek illuminated glass rim around the floating diorama card
          ctx.save();
          drawRoundedRect(ctx, originX, originY, drawW, drawH, cardRadius);
          ctx.strokeStyle = 'rgba(221, 214, 254, 0.3)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.drawImage(comp, originX, originY, drawW, drawH);
        }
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

      // Dynamic crystal hearth-portal pulse matching selected style
      if (fireplaceDone && curRoom.id === 'living_room') {
        const fx = originX + 0.87 * drawW;
        const fy = originY + 0.53 * drawH;
        const flicker = 0.24 + 0.08 * Math.sin(tSec * 6.5);
        const fireGlow = ctx.createRadialGradient(fx, fy, 6, fx, fy, drawW * 0.14);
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
          ctx.fillStyle = p.color;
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
            ? 0.148
            : actor.char.id === 'bron'
            ? 0.142
            : actor.char.id === 'kvint'
            ? 0.118
            : actor.char.id === 'lumi'
            ? 0.082
            : 0.086;
        const depthScale = Math.max(
          0.92,
          Math.min(1.12, 0.94 + ((actor.yNorm - 0.77) / 0.12) * 0.16)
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
            : 1 +
              Math.sin(
                tSec * (actor.waitTimer > 3 ? 2.1 : 2.5) + actor.walkTime
              ) *
                0.008;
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

        // Animated floating Zzz bubbles for sleeping pets or subtle activity pill
        if (!isMoving && !actor.speechText) {
          const displayEmoji =
            actor.customEmoji || FLOOR_BY_ID[actor.currentNodeId]?.activityEmoji;
          if (displayEmoji === '💤') {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let zi = 0; zi < 3; zi++) {
              const phase = (tSec * 0.55 + zi * 0.33) % 1;
              const zx = ax + 8 + zi * 7 + Math.sin(tSec * 1.8 + zi) * 3;
              const zy = footY - targetH - 2 - phase * 26;
              ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.9;
              ctx.font = `900 ${10 + zi * 2}px Inter, sans-serif`;
              ctx.fillStyle = '#0B061B';
              ctx.fillText(zi === 2 ? 'Z' : 'z', zx + 1, zy + 1);
              ctx.fillStyle = zi === 1 ? '#FDE68A' : '#BAE6FD';
              ctx.fillText(zi === 2 ? 'Z' : 'z', zx, zy);
            }
            ctx.restore();
          } else if (displayEmoji && actor.waitTimer < 5.5) {
            const py = footY - targetH - 12 + Math.sin(tSec * 2.2 + ax) * 2;
            ctx.save();
            ctx.globalAlpha = Math.min(0.92, actor.waitTimer * 0.65);
            drawRoundedRect(ctx, ax - 14, py - 11, 28, 21, 10.5);
            ctx.fillStyle = 'rgba(22, 16, 54, 0.88)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(displayEmoji, ax, py);
            ctx.restore();
          }
        }

        // Modern frosted dark-indigo glass speech bubble
        if (actor.speechText) {
          ctx.font = '600 11.5px Inter, sans-serif';
          const lines = wrapTextLines(ctx, actor.speechText, 174);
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
          ctx.shadowColor = 'rgba(4, 2, 16, 0.55)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 6;
          drawRoundedRect(ctx, bx, by, bw, bh, 16);
          ctx.fillStyle = 'rgba(22, 16, 54, 0.90)';
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.font = '700 9.5px Inter, sans-serif';
          ctx.fillStyle = '#C4B5FD';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(actor.char.name.toUpperCase(), bx + 11, by + 6);

          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillStyle = '#F8F7FF';
          lines.forEach((ln, li) => {
            ctx.fillText(ln, bx + 11, by + 19 + li * lineH);
          });
          ctx.restore();
        }
        ctx.restore();
      }

      // Cosmic Neon-Glass Task Orbs: up to 2 pending zones normally, or ALL zones in designMode
      const pins: PinScreenPos[] = [];
      const slotsMap = curRoomState?.slots_json || {};
      const isDesignMode = latestPropsRef.current.designMode;
      const nextTasks = latestPropsRef.current.previewSlot
        ? []
        : isDesignMode
        ? curRoom.slots
        : curRoom.slots.filter((s) => !slotsMap[s.id]?.activeStyle).slice(0, 2);

      for (const slot of nextTasks) {
        const spot = ROOM_ZONE_SPOTS[`${curRoom.id}:${slot.id}`];
        if (!spot) continue;
        const isDoneSlot = Boolean(slotsMap[slot.id]?.activeStyle);
        const floatY = Math.sin(tSec * 2.5 + slot.order) * (isDesignMode ? 2.5 : 4);
        const px = originX + spot.nx * drawW;
        const py = originY + spot.ny * drawH + floatY;
        pins.push({ slot, x: px, y: py });

        const cost = slot.styles[0].costStars;
        const canAfford = adminNow || starsNow >= cost;
        const isCyanStylePin = isDesignMode && isDoneSlot;

        ctx.save();
        // Soft pulsing neon halo ring
        const pulseProg = (tSec * 0.72 + slot.order * 0.35) % 1;
        ctx.globalAlpha = (1 - pulseProg) * (canAfford || isCyanStylePin ? 0.65 : 0.3);
        ctx.strokeStyle = isCyanStylePin
          ? '#38BDF8'
          : canAfford
          ? '#C084FC'
          : '#818CF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, (isDesignMode ? 18 : 20) + pulseProg * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Luminous glass orb
        const orbR = isDesignMode ? 17 : 20;
        ctx.shadowColor = isCyanStylePin
          ? 'rgba(56, 189, 248, 0.78)'
          : canAfford
          ? 'rgba(168, 85, 247, 0.78)'
          : 'rgba(15, 10, 40, 0.7)';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(px, py, orbR, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(px - 5, py - 6, 2, px, py, orbR + 2);
        if (isCyanStylePin) {
          grad.addColorStop(0, '#BAE6FD');
          grad.addColorStop(0.48, '#0EA5E9');
          grad.addColorStop(1, '#1D4ED8');
        } else if (canAfford) {
          grad.addColorStop(0, '#E9D5FF');
          grad.addColorStop(0.45, '#9333EA');
          grad.addColorStop(1, '#4C1D95');
        } else {
          grad.addColorStop(0, 'rgba(99, 102, 241, 0.55)');
          grad.addColorStop(1, 'rgba(22, 16, 54, 0.88)');
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = isCyanStylePin
          ? 'rgba(224, 242, 254, 0.92)'
          : canAfford
          ? 'rgba(243, 232, 255, 0.92)'
          : 'rgba(196, 181, 253, 0.45)';
        ctx.stroke();

        // Clean 4-point star sparkle glyph inside orb
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        const sr = isDesignMode ? 7.2 : 8.5;
        const ir = isDesignMode ? 2.5 : 3.0;
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? sr : ir;
          const ang = (k * Math.PI) / 4 - Math.PI / 2;
          const sx = px + Math.cos(ang) * rad;
          const sy = py - 0.5 + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();

        // Sleek frosted cost / "Стиль" badge
        const badgeLabel = isCyanStylePin ? 'Стиль' : `${cost}★`;
        const tagW = isCyanStylePin ? 40 : 30;
        const tagH = 15;
        drawRoundedRect(ctx, px - tagW / 2, py + (isDesignMode ? 12 : 14), tagW, tagH, 7.5);
        ctx.fillStyle = 'rgba(22, 16, 54, 0.92)';
        ctx.fill();
        ctx.strokeStyle = isCyanStylePin
          ? 'rgba(125, 211, 252, 0.8)'
          : canAfford
          ? 'rgba(216, 180, 254, 0.8)'
          : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = isCyanStylePin ? '#BAE6FD' : canAfford ? '#FDE68A' : '#E2E8F0';
        ctx.font = '700 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, px, py + (isDesignMode ? 19.6 : 21.8));
        ctx.restore();
      }
      pinHitboxesRef.current = pins;

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [room.id]);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    soundEngine.unlock();
    clearLongPress();
    longPressTriggeredRef.current = false;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = { startDist: Math.max(20, dist), startZoom: cameraRef.current.zoom };
      dragRef.current = null;
      return;
    }

    cameraRef.current.targetPanNorm = null;
    dragRef.current = {
      active: true,
      id: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      movedDist: 0,
    };

    // 380ms long-press lets player restyle ANY room zone directly without toggling designMode
    const downX = e.clientX;
    const downY = e.clientY;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cam = cameraRef.current;
      const nx = (downX - rect.left - cam.originX) / Math.max(1, cam.drawW);
      const ny = (downY - rect.top - cam.originY) / Math.max(1, cam.drawH);
      const { room: curRoom } = latestPropsRef.current;

      let bestSlot: RoomSlotBlueprint | null = null;
      let bestScore = 1.15;
      for (const slot of curRoom.slots) {
        const sp = ROOM_ZONE_SPOTS[`${curRoom.id}:${slot.id}`];
        if (!sp) continue;
        const score = Math.hypot((nx - sp.nx) / Math.max(0.1, sp.rx), (ny - sp.ny) / Math.max(0.1, sp.ry));
        if (score < bestScore) {
          bestScore = score;
          bestSlot = slot;
        }
      }

      if (bestSlot) {
        longPressTriggeredRef.current = true;
        dragRef.current = null;
        soundEngine.play('ui_click');
        hapticImpact('medium', latestPropsRef.current.hapticsEnabled);
        latestPropsRef.current.onSelectSlot(bestSlot);
      }
    }, 380);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current && activePointersRef.current.size === 2) {
      clearLongPress();
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(0.94, Math.min(1.45, pinchRef.current.startZoom * ratio));
      cameraRef.current.zoom = nextZoom;
      cameraRef.current.targetZoom = nextZoom;
      return;
    }

    const drag = dragRef.current;
    if (!drag || !drag.active || drag.id !== e.pointerId) return;

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.movedDist += Math.abs(dx) + Math.abs(dy);
    if (drag.movedDist > 10) {
      clearLongPress();
    }

    const canvas = canvasRef.current;
    const viewW = canvas?.clientWidth || 390;
    const viewH = canvas?.clientHeight || 780;
    const maxPanX = Math.max(120, cameraRef.current.drawW - viewW);
    cameraRef.current.panNorm = Math.max(
      0,
      Math.min(1, cameraRef.current.panNorm - dx / maxPanX)
    );
    cameraRef.current.vx = -(dx / maxPanX) * 14;

    if (cameraRef.current.drawH > viewH + 8) {
      const maxPanY = Math.max(80, cameraRef.current.drawH - viewH);
      cameraRef.current.panYNorm = Math.max(
        0,
        Math.min(1, cameraRef.current.panYNorm - dy / maxPanY)
      );
      cameraRef.current.vy = -(dy / maxPanY) * 12;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    clearLongPress();
    activePointersRef.current.delete(e.pointerId);
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      dragRef.current = null;
      return;
    }
    if (pinchRef.current && activePointersRef.current.size < 2) {
      pinchRef.current = null;
      const nextMode = cameraRef.current.zoom > 1.15 ? 'closeup' : 'overview';
      latestPropsRef.current.onZoomModeChange?.(nextMode);
      return;
    }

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
      className="relative h-full w-full overflow-hidden select-none bg-[#090616]"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(e) => {
          clearLongPress();
          longPressTriggeredRef.current = false;
          activePointersRef.current.delete(e.pointerId);
          pinchRef.current = null;
          dragRef.current = null;
        }}
        style={{ touchAction: 'none' }}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />
    </div>
  );
};
