import React, { useEffect, useMemo, useRef } from 'react';
import { ALIEN_PETS, SQUAD_HEROES, type CharacterProfile } from '../data/characters';
import { ROOM_CAMERA_PAN } from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact } from '../lib/telegram';
import type { RoomBlueprint, RoomSlotBlueprint, RoomStateRecord } from '../types/game';

interface LivingRoomSceneProps {
  allRooms: RoomBlueprint[];
  roomsState: RoomStateRecord[];
  activeRoomId: string;
  cameraRequestNonce: number;
  playerStars: number;
  isAdmin: boolean;
  hapticsEnabled: boolean;
  focusSlotId: string | null;
  recentRenovatedSlotId: string | null;
  onVisibleRoomChange?: (roomId: string) => void;
  onSelectSlot: (roomId: string, slot: RoomSlotBlueprint) => void;
}

interface ZoneSpot {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  node: string;
}

const ZONE_SPOTS: Record<string, ZoneSpot> = {
  // Room 1: Звёздная Каюта (left third of 16:9 cutaway)
  'living_room:floor': { nx: 0.21, ny: 0.69, rx: 0.16, ry: 0.13, node: 'cabin_center' },
  'living_room:walls': { nx: 0.21, ny: 0.34, rx: 0.15, ry: 0.19, node: 'cabin_center' },
  'living_room:window': { nx: 0.125, ny: 0.405, rx: 0.085, ry: 0.17, node: 'cabin_left' },
  'living_room:fireplace': { nx: 0.205, ny: 0.475, rx: 0.045, ry: 0.12, node: 'cabin_fireplace' },
  'living_room:sofa': { nx: 0.275, ny: 0.515, rx: 0.068, ry: 0.095, node: 'cabin_fireplace' },
  'living_room:rug': { nx: 0.21, ny: 0.63, rx: 0.11, ry: 0.09, node: 'cabin_center' },
  'living_room:chandelier': { nx: 0.235, ny: 0.295, rx: 0.055, ry: 0.09, node: 'cabin_center' },

  // Room 2: Био-Оранжерея (center third)
  'bedroom:floor': { nx: 0.51, ny: 0.72, rx: 0.17, ry: 0.16, node: 'green_center' },
  'bedroom:walls': { nx: 0.445, ny: 0.49, rx: 0.085, ry: 0.16, node: 'green_center' },
  'bedroom:bed': { nx: 0.41, ny: 0.59, rx: 0.07, ry: 0.1, node: 'green_south' },
  'bedroom:curtains': { nx: 0.555, ny: 0.315, rx: 0.075, ry: 0.14, node: 'green_table' },
  'bedroom:vanity': { nx: 0.57, ny: 0.48, rx: 0.075, ry: 0.095, node: 'green_table' },
  'bedroom:rug': { nx: 0.6, ny: 0.635, rx: 0.075, ry: 0.1, node: 'green_east' },
  'bedroom:lamp': { nx: 0.53, ny: 0.21, rx: 0.14, ry: 0.14, node: 'green_center' },

  // Room 3: Лунная Обсерватория (right third)
  'conservatory:tiles': { nx: 0.82, ny: 0.73, rx: 0.15, ry: 0.14, node: 'obs_center' },
  'conservatory:dome': { nx: 0.815, ny: 0.28, rx: 0.15, ry: 0.14, node: 'obs_center' },
  'conservatory:fountain': { nx: 0.765, ny: 0.545, rx: 0.065, ry: 0.14, node: 'obs_telescope' },
  'conservatory:plants': { nx: 0.93, ny: 0.625, rx: 0.048, ry: 0.09, node: 'obs_crystal' },
  'conservatory:swing': { nx: 0.865, ny: 0.5, rx: 0.065, ry: 0.13, node: 'obs_lounge' },
  'conservatory:tea': { nx: 0.81, ny: 0.695, rx: 0.09, ry: 0.075, node: 'obs_center' },
  'conservatory:lights': { nx: 0.825, ny: 0.415, rx: 0.135, ry: 0.07, node: 'obs_center' },
};

interface WaypointNode {
  id: string;
  nx: number;
  ny: number;
  activityEmoji?: string;
  roomId: string;
}

const DECK_NODES: WaypointNode[] = [
  { id: 'cabin_left', nx: 0.135, ny: 0.655, activityEmoji: '🪐', roomId: 'living_room' },
  { id: 'cabin_center', nx: 0.205, ny: 0.65, activityEmoji: '☕', roomId: 'living_room' },
  { id: 'cabin_fireplace', nx: 0.235, ny: 0.605, activityEmoji: '🔥', roomId: 'living_room' },
  { id: 'cabin_front', nx: 0.25, ny: 0.72, roomId: 'living_room' },

  { id: 'arch_1_2_l', nx: 0.285, ny: 0.715, roomId: 'living_room' },
  { id: 'arch_1_2', nx: 0.318, ny: 0.708, roomId: 'bedroom' },
  { id: 'arch_1_2_r', nx: 0.365, ny: 0.725, roomId: 'bedroom' },

  { id: 'green_south', nx: 0.465, ny: 0.765, activityEmoji: '✨', roomId: 'bedroom' },
  { id: 'green_center', nx: 0.505, ny: 0.68, activityEmoji: '🌿', roomId: 'bedroom' },
  { id: 'green_table', nx: 0.53, ny: 0.595, activityEmoji: '🧪', roomId: 'bedroom' },
  { id: 'green_east', nx: 0.595, ny: 0.79, roomId: 'bedroom' },

  { id: 'arch_2_3', nx: 0.685, ny: 0.755, roomId: 'conservatory' },

  { id: 'obs_entry', nx: 0.74, ny: 0.765, roomId: 'conservatory' },
  { id: 'obs_telescope', nx: 0.775, ny: 0.69, activityEmoji: '🔭', roomId: 'conservatory' },
  { id: 'obs_center', nx: 0.825, ny: 0.725, activityEmoji: '🌙', roomId: 'conservatory' },
  { id: 'obs_lounge', nx: 0.865, ny: 0.665, activityEmoji: '💫', roomId: 'conservatory' },
  { id: 'obs_crystal', nx: 0.9, ny: 0.71, activityEmoji: '💎', roomId: 'conservatory' },
];

const NODE_BY_ID: Record<string, WaypointNode> = Object.fromEntries(
  DECK_NODES.map((n) => [n.id, n])
);

const DECK_EDGES: Array<[string, string]> = [
  ['cabin_left', 'cabin_center'],
  ['cabin_left', 'cabin_front'],
  ['cabin_center', 'cabin_fireplace'],
  ['cabin_center', 'cabin_front'],
  ['cabin_fireplace', 'cabin_front'],
  ['cabin_front', 'arch_1_2_l'],
  ['arch_1_2_l', 'arch_1_2'],
  ['arch_1_2', 'arch_1_2_r'],
  ['arch_1_2_r', 'green_south'],
  ['green_south', 'green_center'],
  ['green_center', 'green_table'],
  ['green_south', 'green_east'],
  ['green_center', 'green_east'],
  ['green_east', 'arch_2_3'],
  ['arch_2_3', 'obs_entry'],
  ['obs_entry', 'obs_telescope'],
  ['obs_entry', 'obs_center'],
  ['obs_telescope', 'obs_center'],
  ['obs_center', 'obs_lounge'],
  ['obs_center', 'obs_crystal'],
  ['obs_lounge', 'obs_crystal'],
];

const ADJACENCY: Record<string, string[]> = {};
for (const node of DECK_NODES) {
  ADJACENCY[node.id] = [];
}
for (const [a, b] of DECK_EDGES) {
  ADJACENCY[a]?.push(b);
  ADJACENCY[b]?.push(a);
}

const DESTINATION_NODES = DECK_NODES.filter((n) => Boolean(n.activityEmoji)).map(
  (n) => n.id
);

function findShortestNodePath(startId: string, endId: string): string[] {
  if (startId === endId) return [endId];
  const queue: string[] = [startId];
  const parent: Record<string, string | null> = { [startId]: null };

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === endId) break;
    for (const next of ADJACENCY[cur] || []) {
      if (!(next in parent)) {
        parent[next] = cur;
        queue.push(next);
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

interface WalkingActor {
  char: CharacterProfile;
  xNorm: number;
  yNorm: number;
  currentNodeId: string;
  pathQueue: string[];
  speed: number;
  waitTimer: number;
  walkTime: number;
  facingLeft: boolean;
  quoteIndex: number;
  speechText: string | null;
  speechTimer: number;
  screenX: number;
  screenY: number;
  spriteH: number;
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
  kind: 'mote' | 'ember' | 'burst' | 'ring';
}

interface PinScreenPos {
  roomId: string;
  slot: RoomSlotBlueprint;
  x: number;
  y: number;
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
  allRooms,
  roomsState,
  activeRoomId,
  cameraRequestNonce,
  playerStars,
  isAdmin,
  hapticsEnabled,
  focusSlotId,
  recentRenovatedSlotId,
  onVisibleRoomChange,
  onSelectSlot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const beforeImgRef = useRef<HTMLImageElement | null>(null);
  const afterImgRef = useRef<HTMLImageElement | null>(null);
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animSheetCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const fullBodyCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const hammerIconRef = useRef<HTMLImageElement | null>(null);

  const cameraRef = useRef({
    panNorm: ROOM_CAMERA_PAN[activeRoomId] ?? 0.08,
    targetPanNorm: (ROOM_CAMERA_PAN[activeRoomId] ?? 0.08) as number | null,
    vx: 0,
    zoom: 1,
    targetZoom: 1,
    focusResetTimer: 0,
    drawW: 1600,
    drawH: 900,
    originX: 0,
    originY: 0,
    lastReportedRoom: activeRoomId,
  });

  const initialCrew = [...SQUAD_HEROES, ...ALIEN_PETS];
  const initialNodes = [
    'cabin_center',
    'cabin_fireplace',
    'green_center',
    'cabin_left',
    'obs_center',
  ];

  const actorsRef = useRef<WalkingActor[]>(
    initialCrew.map((char, idx) => {
      const startNodeId = initialNodes[idx] || 'cabin_center';
      const node = NODE_BY_ID[startNodeId] || DECK_NODES[0];
      return {
        char,
        xNorm: node.nx,
        yNorm: node.ny,
        currentNodeId: startNodeId,
        pathQueue: [],
        speed: char.group === 'pet' ? 0.044 : 0.032 + (idx % 2) * 0.004,
        waitTimer: 1.5 + idx * 1.1,
        walkTime: idx * 0.7,
        facingLeft: idx % 2 === 1,
        quoteIndex: 0,
        speechText: idx === 0 ? char.lobbyQuotes[0] : null,
        speechTimer: idx === 0 ? 4.4 : 0,
        screenX: 0,
        screenY: 0,
        spriteH: char.group === 'pet' ? 70 : 112,
      };
    })
  );

  const particlesRef = useRef<SceneParticle[]>(
    Array.from({ length: 24 }, (_, i) => {
      const isEmber = i < 6;
      const roomOffset = i % 3 === 0 ? 0.2 : i % 3 === 1 ? 0.52 : 0.82;
      return {
        x: isEmber
          ? 0.205 + (Math.random() - 0.5) * 0.025
          : roomOffset + (Math.random() - 0.5) * 0.22,
        y: isEmber ? 0.49 - Math.random() * 0.05 : 0.22 + Math.random() * 0.48,
        vx: isEmber ? (Math.random() - 0.5) * 0.004 : ((i % 2 === 0 ? 1 : -1) * 0.003),
        vy: isEmber ? -0.028 - Math.random() * 0.014 : -0.007 - (i % 4) * 0.002,
        size: isEmber ? 1.8 + (i % 2) : 1.6 + (i % 2),
        color: isEmber
          ? '#FDBA74'
          : roomOffset < 0.35
          ? '#F6D28B'
          : roomOffset < 0.7
          ? '#2DD4BF'
          : '#C084FC',
        life: 1,
        maxLife: 1,
        kind: isEmber ? ('ember' as const) : ('mote' as const),
      };
    })
  );

  const bgStarsRef = useRef(
    Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 73) % 97) / 97,
      y: ((i * 41) % 89) / 89,
      r: 0.9 + (i % 3) * 0.55,
      phase: i * 0.8,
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
    allRooms,
    roomsState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    onVisibleRoomChange,
    onSelectSlot,
  });
  latestPropsRef.current = {
    allRooms,
    roomsState,
    playerStars,
    isAdmin,
    hapticsEnabled,
    onVisibleRoomChange,
    onSelectSlot,
  };

  const completedKey = useMemo(() => {
    return allRooms
      .map((room) => {
        const st = roomsState.find((r) => r.room_id === room.id);
        const slots = st?.slots_json || {};
        return room.slots
          .map((s) => `${room.id}:${s.id}=${slots[s.id]?.activeStyle ? '1' : '0'}`)
          .join(',');
      })
      .join('|');
  }, [allRooms, roomsState]);

  const rebuildComposite = () => {
    const beforeImg = beforeImgRef.current;
    const afterImg = afterImgRef.current;
    if (!beforeImg || !afterImg) return;

    const w = afterImg.naturalWidth || 1600;
    const h = afterImg.naturalHeight || 900;

    if (!compositeCanvasRef.current) {
      compositeCanvasRef.current = document.createElement('canvas');
    }
    const comp = compositeCanvasRef.current;
    comp.width = w;
    comp.height = h;
    const cctx = comp.getContext('2d');
    if (!cctx) return;

    // 1. Base cold abandoned 3-room cutaway
    cctx.drawImage(beforeImg, 0, 0, w, h);

    // 2. Feathered illumination mask across all completed zones in all 3 rooms
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const mctx = maskCanvas.getContext('2d');
    if (!mctx) return;

    const { allRooms: curRooms, roomsState: curStates } = latestPropsRef.current;
    curRooms.forEach((room) => {
      const state = curStates.find((r) => r.room_id === room.id);
      const slotsMap = state?.slots_json || {};
      room.slots.forEach((slot) => {
        if (!slotsMap[slot.id]?.activeStyle) return;
        const spot = ZONE_SPOTS[`${room.id}:${slot.id}`];
        if (!spot) return;

        const cx = spot.nx * w;
        const cy = spot.ny * h;
        const r = Math.max(spot.rx * w, spot.ry * h);

        mctx.save();
        mctx.translate(cx, cy);
        mctx.scale((spot.rx * w) / r, (spot.ry * h) / r);
        const grad = mctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.68, 'rgba(255,255,255,0.95)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        mctx.fillStyle = grad;
        mctx.beginPath();
        mctx.arc(0, 0, r, 0, Math.PI * 2);
        mctx.fill();
        mctx.restore();
      });
    });

    // 3. Extract glowing repaired areas
    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = w;
    overlayCanvas.height = h;
    const octx = overlayCanvas.getContext('2d');
    if (!octx) return;
    octx.drawImage(maskCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.drawImage(afterImg, 0, 0, w, h);

    cctx.drawImage(overlayCanvas, 0, 0);
  };

  // Load panoramic deck art, walk strips, and 3D hammer badge
  useEffect(() => {
    const beforeSrc = '/assets/rooms/deck/deck_before.jpg';
    const afterSrc = '/assets/rooms/deck/deck_after.jpg';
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

    if (!hammerIconRef.current) {
      const hm = new Image();
      hm.src = '/assets/ui/icon_hammer.png';
      hammerIconRef.current = hm;
    }

    for (const actorChar of [...SQUAD_HEROES, ...ALIEN_PETS]) {
      if (actorChar.animSheet && !animSheetCacheRef.current.has(actorChar.id)) {
        const sheet = new Image();
        sheet.src = actorChar.animSheet;
        animSheetCacheRef.current.set(actorChar.id, sheet);
      }
      if (actorChar.fullBodySprite && !fullBodyCacheRef.current.has(actorChar.id)) {
        const fb = new Image();
        fb.src = actorChar.fullBodySprite;
        fullBodyCacheRef.current.set(actorChar.id, fb);
      }
    }

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    rebuildComposite();
  }, [completedKey]);

  // Explicit room switch request (tabs/modals)
  useEffect(() => {
    if (cameraRequestNonce === 0) return;
    const targetPan = ROOM_CAMERA_PAN[activeRoomId];
    if (typeof targetPan === 'number') {
      cameraRef.current.targetPanNorm = targetPan;
      cameraRef.current.vx = 0;
    }
  }, [activeRoomId, cameraRequestNonce]);

  // Smooth camera glide to focused slot (zoom gently in)
  useEffect(() => {
    if (!focusSlotId) return;
    const directSpot =
      ZONE_SPOTS[focusSlotId] ||
      ZONE_SPOTS[`${activeRoomId}:${focusSlotId}`];
    if (directSpot) {
      // Map normalized X [0.12..0.88] onto panNorm [0..1]
      const pan = Math.max(0, Math.min(1, (directSpot.nx - 0.14) / 0.72));
      cameraRef.current.targetPanNorm = pan;
      cameraRef.current.targetZoom = 1.07;
      cameraRef.current.focusResetTimer = 1.8;
    }
  }, [focusSlotId, activeRoomId]);

  // Renovation celebration: nearest crew hero walks to zone, fireworks burst!
  useEffect(() => {
    if (!recentRenovatedSlotId) return;
    const spot =
      ZONE_SPOTS[recentRenovatedSlotId] ||
      ZONE_SPOTS[`${activeRoomId}:${recentRenovatedSlotId}`] || {
        nx: 0.25,
        ny: 0.65,
        node: 'cabin_center',
      };

    const pan = Math.max(0, Math.min(1, (spot.nx - 0.14) / 0.72));
    cameraRef.current.targetPanNorm = pan;
    cameraRef.current.targetZoom = 1.09;
    cameraRef.current.focusResetTimer = 2.2;

    particlesRef.current.push({
      x: spot.nx,
      y: spot.ny,
      vx: 0,
      vy: 0,
      size: 0.08,
      color: '#F6D28B',
      life: 0.75,
      maxLife: 0.75,
      kind: 'ring',
    });

    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
      const spd = 0.045 + Math.random() * 0.09;
      particlesRef.current.push({
        x: spot.nx,
        y: spot.ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.03,
        size: 3 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#F6D28B' : '#38BDF8',
        life: 0.8 + Math.random() * 0.35,
        maxLife: 1.15,
        kind: 'burst',
      });
    }

    // Closest squad hero (Sola, Kvint, or Bron) walks over to inspect & cheer
    const squadActors = actorsRef.current.filter((a) => a.char.group === 'squad');
    let closest = squadActors[0];
    let bestDist = Infinity;
    for (const a of squadActors) {
      const d = Math.hypot(a.xNorm - spot.nx, a.yNorm - spot.ny);
      if (d < bestDist) {
        bestDist = d;
        closest = a;
      }
    }
    if (closest) {
      closest.pathQueue = findShortestNodePath(closest.currentNodeId, spot.node);
      closest.waitTimer = 3.8;
      closest.speechText =
        closest.char.matchWinQuotes[0] || 'Прекрасно! Космо-Дом оживает!';
      closest.speechTimer = 4.4;
    }
  }, [recentRenovatedSlotId, activeRoomId]);

  // 60 FPS Isometric Multi-Room Render + Sprite Sheet Walk Loop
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
        allRooms: curRooms,
        roomsState: curStates,
        playerStars: starsNow,
        isAdmin: adminNow,
        onVisibleRoomChange: reportRoom,
      } = latestPropsRef.current;

      // Focus zoom ease-in / return
      if (cam.focusResetTimer > 0) {
        cam.focusResetTimer = Math.max(0, cam.focusResetTimer - dt);
        if (cam.focusResetTimer === 0) cam.targetZoom = 1;
      }
      cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 4.5);

      // Panoramic 16:9 framing (~3 screens across smoothly)
      const baseH = Math.max(viewH * 0.88, 600);
      const drawH = baseH * cam.zoom;
      const drawW = drawH * (16 / 9);
      cam.drawW = drawW;
      cam.drawH = drawH;

      if (cam.targetPanNorm !== null) {
        const diff = cam.targetPanNorm - cam.panNorm;
        cam.panNorm += diff * Math.min(1, dt * 5.2);
        if (Math.abs(diff) < 0.003) {
          cam.panNorm = cam.targetPanNorm;
          cam.targetPanNorm = null;
        }
      } else if (!dragRef.current?.active && Math.abs(cam.vx) > 0.001) {
        cam.panNorm += cam.vx * dt;
        cam.vx *= Math.pow(0.035, dt);
      }
      cam.panNorm = Math.max(0, Math.min(1, cam.panNorm));

      // Report centered room whenever pan crosses room boundaries
      const visibleRoomId =
        cam.panNorm < 0.34
          ? 'living_room'
          : cam.panNorm < 0.68
          ? 'bedroom'
          : 'conservatory';
      if (visibleRoomId !== cam.lastReportedRoom) {
        cam.lastReportedRoom = visibleRoomId;
        reportRoom?.(visibleRoomId);
      }

      const maxPanX = Math.max(0, drawW - viewW);
      const originX = -maxPanX * cam.panNorm;
      const originY = (viewH - drawH) * 0.52;
      cam.originX = originX;
      cam.originY = originY;

      // Update multi-room BFS walking actors
      for (const actor of actorsRef.current) {
        if (actor.speechTimer > 0) {
          actor.speechTimer -= dt;
          if (actor.speechTimer <= 0) actor.speechText = null;
        }

        if (actor.pathQueue.length > 0) {
          const nextNodeId = actor.pathQueue[0];
          const targetNode = NODE_BY_ID[nextNodeId];
          if (!targetNode) {
            actor.pathQueue.shift();
          } else {
            const dx = targetNode.nx - actor.xNorm;
            const dy = targetNode.ny - actor.yNorm;
            const dist = Math.hypot(dx, dy);

            if (dist > 0.004) {
              const step = Math.min(dist, actor.speed * dt);
              if (Math.abs(dx) > 0.0012) {
                actor.facingLeft = dx < 0;
              }
              actor.xNorm += (dx / dist) * step;
              actor.yNorm += (dy / dist) * step;
              actor.walkTime += dt * (actor.char.group === 'pet' ? 9.5 : 7.5);
            } else {
              actor.xNorm = targetNode.nx;
              actor.yNorm = targetNode.ny;
              actor.currentNodeId = nextNodeId;
              actor.pathQueue.shift();
            }
          }
        } else {
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            // Pick an anchor node across all 3 connected rooms!
            const candidates = DESTINATION_NODES.filter(
              (id) => id !== actor.currentNodeId
            );
            const destId =
              candidates[Math.floor(Math.random() * candidates.length)] ||
              'cabin_center';
            actor.pathQueue = findShortestNodePath(actor.currentNodeId, destId);
            actor.waitTimer = 3.2 + Math.random() * 3.8;
            if (!actor.speechText && Math.random() < 0.22) {
              actor.speechText =
                actor.char.lobbyQuotes[
                  actor.quoteIndex % actor.char.lobbyQuotes.length
                ];
              actor.quoteIndex++;
              actor.speechTimer = 4.0;
            }
          }
        }
      }

      // Update embers & ambient stardust / bio-spores
      const fireplaceDone = Boolean(
        curStates.find((r) => r.room_id === 'living_room')?.slots_json?.fireplace
          ?.activeStyle
      );
      const nextParticles: SceneParticle[] = [];
      for (const p of particlesRef.current) {
        if (p.kind === 'ember') {
          p.x += (p.vx + Math.sin(tSec * 4 + p.y * 40) * 0.0015) * dt;
          p.y += p.vy * dt;
          if (p.y < 0.39) {
            p.y = 0.495;
            p.x = 0.205 + (Math.random() - 0.5) * 0.022;
          }
          nextParticles.push(p);
        } else if (p.kind === 'mote') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 0.14) {
            p.y = 0.72;
          }
          nextParticles.push(p);
        } else {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'burst') p.vy += 0.18 * dt;
          if (p.life > 0) nextParticles.push(p);
        }
      }
      particlesRef.current = nextParticles;

      // === RENDER SCENE ===
      // 1. Deep space backdrop (#141A2B matching cutaway periphery)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      bgGrad.addColorStop(0, '#0E1220');
      bgGrad.addColorStop(0.5, '#141A2B');
      bgGrad.addColorStop(1, '#0C101C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Subtle parallax background stars outside cutaway
      for (const s of bgStarsRef.current) {
        const sx =
          ((s.x * viewW * 1.4 - cam.panNorm * viewW * 0.35 + viewW * 2) %
            viewW);
        const sy = s.y * viewH;
        const alpha = 0.25 + 0.45 * Math.abs(Math.sin(tSec * 1.4 + s.phase));
        ctx.fillStyle = `rgba(226, 232, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Unified 3-Room Composite Deck (Before -> After per zone)
      const comp = compositeCanvasRef.current;
      if (comp) {
        ctx.drawImage(comp, originX, originY, drawW, drawH);
      }

      // Fireplace warm ambient pulse when repaired
      if (fireplaceDone) {
        const fx = originX + 0.205 * drawW;
        const fy = originY + 0.485 * drawH;
        const flicker = 0.22 + 0.08 * Math.sin(tSec * 9.5);
        const fireGlow = ctx.createRadialGradient(fx, fy, 4, fx, fy, drawW * 0.065);
        fireGlow.addColorStop(0, `rgba(251, 146, 60, ${flicker.toFixed(2)})`);
        fireGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = fireGlow;
        ctx.beginPath();
        ctx.arc(fx, fy, drawW * 0.065, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Ambient Stardust / Embers / Fireworks
      for (const p of particlesRef.current) {
        if (p.kind === 'ember' && !fireplaceDone) continue;
        const px = originX + p.x * drawW;
        const py = originY + p.y * drawH;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (p.kind === 'mote') {
          const pulse = 0.24 + 0.26 * Math.sin(tSec * 2 + p.x * 24);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'ember') {
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'ring') {
          const prog = 1 - p.life / p.maxLife;
          ctx.globalAlpha = p.life / p.maxLife;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.5;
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

      // 4. Draw Walking Heroes & Pets sorted by floor Y depth
      const sortedActors = [...actorsRef.current].sort(
        (a, b) => a.yNorm - b.yNorm
      );
      for (const actor of sortedActors) {
        const ax = originX + actor.xNorm * drawW;
        const footY = originY + actor.yNorm * drawH;
        const isMoving = actor.pathQueue.length > 0;

        // Proportioned cleanly to pass underneath open illuminated archways
        const baseRatio =
          actor.char.id === 'sola'
            ? 0.165
            : actor.char.id === 'bron'
            ? 0.158
            : actor.char.id === 'kvint'
            ? 0.125
            : actor.char.id === 'lumi'
            ? 0.092
            : 0.095;
        const depthScale = Math.max(
          0.92,
          Math.min(1.12, 0.94 + ((actor.yNorm - 0.59) / 0.21) * 0.18)
        );
        const targetH = Math.round(drawH * baseRatio * depthScale);

        const animSheet = animSheetCacheRef.current.get(actor.char.id);
        const hasSheet = Boolean(
          animSheet &&
            animSheet.complete &&
            animSheet.naturalWidth >= 1024 &&
            animSheet.naturalHeight >= 256
        );

        let drawW_char = Math.round(targetH * 0.85);
        let drawH_char = targetH;

        actor.screenX = ax;
        actor.screenY = footY - targetH * 0.5;
        actor.spriteH = targetH;

        ctx.save();
        // Grounded floor contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(
          ax,
          footY + 1,
          Math.max(15, targetH * 0.28),
          Math.max(5, targetH * 0.09),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        if (hasSheet && animSheet) {
          // Real 4-frame sprite strip (no jumping / no cardboard rotation!)
          const frameIdx = isMoving
            ? WALK_SEQUENCE[Math.floor(actor.walkTime) % WALK_SEQUENCE.length]
            : 3; // Frame 3 = calm standing / sitting idle pose
          const sx = frameIdx * 256;
          drawW_char = targetH; // 256x256 square frame

          // Gentle chest breathing ONLY while standing idle (0.8%)
          const breathe = isMoving
            ? 1
            : 1 + Math.sin(tSec * 2.4 + actor.walkTime) * 0.008;
          drawH_char = targetH * breathe;

          ctx.save();
          ctx.translate(ax, footY);
          if (actor.facingLeft) {
            ctx.scale(-1, 1);
          }
          ctx.drawImage(
            animSheet,
            sx,
            0,
            256,
            256,
            -drawW_char / 2,
            -drawH_char + targetH * 0.03,
            drawW_char,
            drawH_char
          );
          ctx.restore();
        } else {
          // Smooth anti-gravity hover-glide for Kvint (no bouncing!)
          const fb = fullBodyCacheRef.current.get(actor.char.id);
          if (fb && fb.complete && fb.naturalWidth > 0) {
            const aspect = fb.naturalWidth / fb.naturalHeight;
            drawW_char = Math.round(targetH * aspect);
            const hoverOffset = isMoving
              ? 3.5 + Math.sin(tSec * 4.5 + actor.walkTime) * 2.0
              : 0;

            if (isMoving) {
              // Subtle cyan anti-gravity disc glow under hovering Kvint
              ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.beginPath();
              ctx.ellipse(
                ax,
                footY - 1,
                Math.max(14, drawW_char * 0.35),
                4,
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }

            ctx.save();
            ctx.translate(ax, footY - hoverOffset);
            // Kvint sprite naturally faces slightly left; mirror when facing right
            if (!actor.facingLeft) {
              ctx.scale(-1, 1);
            }
            const breathe = isMoving
              ? 1
              : 1 + Math.sin(tSec * 2.4 + actor.walkTime) * 0.01;
            ctx.drawImage(
              fb,
              -drawW_char / 2,
              -targetH * breathe,
              drawW_char,
              targetH * breathe
            );
            ctx.restore();
          }
        }

        // Subtle floating contextual activity emoji pill when idle (no name clutter!)
        if (!isMoving && !actor.speechText) {
          const anchorNode = NODE_BY_ID[actor.currentNodeId];
          if (anchorNode?.activityEmoji && actor.waitTimer < 2.8) {
            const pillAlpha = Math.min(0.9, actor.waitTimer * 0.65);
            const py = footY - targetH - 12 + Math.sin(tSec * 2.2 + ax) * 2;
            ctx.save();
            ctx.globalAlpha = pillAlpha;
            drawRoundedRect(ctx, ax - 13, py - 11, 26, 20, 10);
            ctx.fillStyle = 'rgba(18, 16, 36, 0.78)';
            ctx.fill();
            ctx.strokeStyle = `${actor.char.accentHex}80`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(anchorNode.activityEmoji, ax, py);
            ctx.restore();
          }
        }

        // Clean comic speech bubble above head (with character name label)
        if (actor.speechText) {
          ctx.font = '700 11px Inter, sans-serif';
          const lines = wrapTextLines(ctx, actor.speechText, 164);
          const lineH = 14;
          const bw = Math.max(
            ctx.measureText(actor.char.name).width + 24,
            Math.max(...lines.map((ln) => ctx.measureText(ln).width)) + 20
          );
          const bh = lines.length * lineH + 26;
          const bx = Math.max(10, Math.min(viewW - bw - 10, ax - bw / 2));
          const by = Math.max(108, footY - targetH - bh - 8);

          ctx.save();
          ctx.globalAlpha = Math.min(1, actor.speechTimer * 1.4);
          drawRoundedRect(ctx, bx, by, bw, bh, 12);
          ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
          ctx.fill();
          ctx.strokeStyle = actor.char.accentHex;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '900 9.5px Inter, sans-serif';
          ctx.fillStyle = '#6D28D9';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(actor.char.name.toUpperCase(), bx + 10, by + 6);

          ctx.font = '700 11px Inter, sans-serif';
          ctx.fillStyle = '#18102B';
          lines.forEach((ln, li) => {
            ctx.fillText(ln, bx + 10, by + 19 + li * lineH);
          });
          ctx.restore();
        }

        ctx.restore();
      }

      // 5. Top/bottom subtle gradient scrims for HUD legibility
      const topGrad = ctx.createLinearGradient(0, 0, 0, 118);
      topGrad.addColorStop(0, 'rgba(9, 11, 22, 0.72)');
      topGrad.addColorStop(1, 'rgba(9, 11, 22, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, viewW, 118);

      const botGrad = ctx.createLinearGradient(0, viewH - 120, 0, viewH);
      botGrad.addColorStop(0, 'rgba(9, 11, 22, 0)');
      botGrad.addColorStop(1, 'rgba(9, 11, 22, 0.78)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, viewH - 120, viewW, 120);

      // 6. Clean Playrix Active Task Beacons (max 2 active incomplete tasks across unlocked rooms)
      const activeTasks: Array<{
        roomId: string;
        slot: RoomSlotBlueprint;
        spot: ZoneSpot;
      }> = [];
      for (const room of curRooms) {
        const st = curStates.find((r) => r.room_id === room.id);
        if (!st?.unlocked && !adminNow) continue;
        const sMap = st?.slots_json || {};
        for (const slot of room.slots) {
          if (sMap[slot.id]?.activeStyle) continue;
          const spot = ZONE_SPOTS[`${room.id}:${slot.id}`];
          if (!spot) continue;
          activeTasks.push({ roomId: room.id, slot, spot });
          if (activeTasks.length >= 2) break;
        }
        if (activeTasks.length >= 2) break;
      }

      const pins: PinScreenPos[] = [];
      const hmImg = hammerIconRef.current;
      const hmReady = Boolean(hmImg && hmImg.complete && hmImg.naturalWidth > 0);

      for (const task of activeTasks) {
        const floatY = Math.sin(tSec * 2.8 + task.slot.order) * 3.5;
        const px = originX + task.spot.nx * drawW;
        const py = originY + task.spot.ny * drawH + floatY;
        pins.push({ roomId: task.roomId, slot: task.slot, x: px, y: py });

        const cost = task.slot.styles[0].costStars;
        const canAfford = adminNow || starsNow >= cost;

        ctx.save();
        // Radar ring when affordable
        if (canAfford) {
          const pulseProg = (tSec * 0.85 + task.slot.order * 0.3) % 1;
          ctx.globalAlpha = (1 - pulseProg) * 0.58;
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 21 + pulseProg * 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Playrix 3D rounded badge with soft shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(px, py, 21, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(px - 20, py - 20, px + 20, py + 20);
        if (canAfford) {
          grad.addColorStop(0, '#FFF3C4');
          grad.addColorStop(0.55, '#F6D28B');
          grad.addColorStop(1, '#D49B45');
        } else {
          grad.addColorStop(0, '#3C2D6B');
          grad.addColorStop(1, '#1F163D');
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = canAfford ? '#FFFFFF' : 'rgba(246, 210, 139, 0.55)';
        ctx.stroke();

        if (hmReady && hmImg) {
          ctx.drawImage(hmImg, px - 13, py - 14, 26, 26);
        }

        // Bottom star cost pill
        const tagW = 30;
        const tagH = 15;
        drawRoundedRect(ctx, px - tagW / 2, py + 12, tagW, tagH, 7.5);
        ctx.fillStyle = canAfford ? '#059669' : '#18102B';
        ctx.fill();
        ctx.strokeStyle = canAfford ? '#A7F3D0' : 'rgba(246, 210, 139, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${cost}★`, px, py + 19.8);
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
  }, []);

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

      // 1. Active Playrix task beacons
      for (const pin of pinHitboxesRef.current) {
        if (Math.hypot(tx - pin.x, ty - pin.y) <= 32) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
          latestPropsRef.current.onSelectSlot(pin.roomId, pin.slot);
          return;
        }
      }

      // 2. Tap any walking hero or pet for quote
      for (const actor of actorsRef.current) {
        if (
          Math.abs(tx - actor.screenX) <= 34 &&
          Math.abs(ty - actor.screenY) <= Math.max(38, actor.spriteH * 0.55)
        ) {
          soundEngine.play('ui_click');
          hapticImpact('light', latestPropsRef.current.hapticsEnabled);
          actor.speechText =
            actor.char.lobbyQuotes[
              actor.quoteIndex % actor.char.lobbyQuotes.length
            ];
          actor.quoteIndex++;
          actor.speechTimer = 4.4;
          return;
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none bg-[#141A2B]"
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
