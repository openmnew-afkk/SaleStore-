import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ArenaVfxHandle {
  fireBobBurst: (isCrit: boolean, heavy?: boolean) => void;
  fireEnemyAttack: (isBoss: boolean, blockedByShield: boolean) => void;
  spawnCoinRain: (count?: number) => void;
  spawnHealBurst: () => void;
  spawnCritShockwave: (xPct: number, yPct: number) => void;
}

interface AmbientBubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobble: number;
  phase: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  core: string;
  life: number;
  maxLife: number;
  owner: 'bob' | 'enemy';
  isCrit: boolean;
  blocked: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'coin' | 'plus' | 'bubble';
  spin: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FlashStar {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export const ArenaVfxCanvas = forwardRef<ArenaVfxHandle>(function ArenaVfxCanvas(_props, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ w: 390, h: 280 });
  const bubblesRef = useRef<AmbientBubble[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const flashesRef = useRef<FlashStar[]>([]);

  const spawnBurstAt = (x: number, y: number, count: number, palette: string[], speed: number, kind: Particle['kind'] = 'spark') => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.45 + Math.random() * 0.85);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (kind === 'plus' ? 40 : 12),
        r: kind === 'coin' ? 6 : 3 + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.36 + Math.random() * 0.35,
        gravity: kind === 'plus' ? -90 : 210,
        kind,
        spin: Math.random() * Math.PI * 2,
      });
    }
  };

  useImperativeHandle(ref, () => ({
    fireBobBurst(isCrit, heavy = false) {
      const { w, h } = sizeRef.current;
      const startX = w * 0.35;
      const startY = h * 0.67;
      const targetX = w * 0.72;
      const targetY = h * 0.64;
      const count = heavy ? 10 : isCrit ? 7 : 4;

      flashesRef.current.push({
        x: startX,
        y: startY,
        r: heavy ? 34 : isCrit ? 28 : 20,
        life: 0,
        maxLife: 0.16,
        color: isCrit ? '#FFE654' : '#7DD3FC',
      });

      for (let i = 0; i < count; i++) {
        const spreadY = (Math.random() - 0.5) * (heavy ? 52 : 28);
        const dur = 0.24 + i * 0.032;
        const vx = (targetX - startX) / dur;
        const vy = (targetY + spreadY - startY) / dur;
        projectilesRef.current.push({
          x: startX - i * 8,
          y: startY + (Math.random() - 0.5) * 14,
          vx,
          vy,
          r: heavy ? 9.5 : isCrit ? 8 : 6.2,
          color: isCrit || heavy ? '#FACC15' : i % 2 === 0 ? '#FF4FA3' : '#22D3EE',
          core: '#FFFFFF',
          life: 0,
          maxLife: dur + 0.04,
          owner: 'bob',
          isCrit: isCrit || heavy,
          blocked: false,
        });
      }
      if (heavy) {
        wavesRef.current.push({
          x: targetX,
          y: targetY,
          r: 12,
          maxR: 92,
          life: 0,
          maxLife: 0.42,
          color: '#FFE654',
        });
      }
    },

    fireEnemyAttack(isBoss, blockedByShield) {
      const { w, h } = sizeRef.current;
      const startX = w * 0.69;
      const startY = h * 0.62;
      const targetX = blockedByShield ? w * 0.31 : w * 0.25;
      const targetY = h * 0.66;
      const shots = isBoss ? 3 : 1;

      flashesRef.current.push({
        x: startX,
        y: startY,
        r: isBoss ? 28 : 18,
        life: 0,
        maxLife: 0.18,
        color: '#FB7185',
      });

      for (let i = 0; i < shots; i++) {
        const dur = 0.32 + i * 0.06;
        projectilesRef.current.push({
          x: startX + i * 10,
          y: startY + (i - (shots - 1) / 2) * 16,
          vx: (targetX - startX) / dur,
          vy: (targetY - startY) / dur,
          r: isBoss ? 10.5 : 7.5,
          color: isBoss ? '#A855F7' : '#F97316',
          core: '#FEF08A',
          life: 0,
          maxLife: dur + 0.04,
          owner: 'enemy',
          isCrit: isBoss,
          blocked: blockedByShield,
        });
      }
    },

    spawnCoinRain(count = 16) {
      const { w, h } = sizeRef.current;
      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: w * (0.18 + Math.random() * 0.64),
          y: h * (0.12 + Math.random() * 0.28),
          vx: (Math.random() - 0.5) * 170,
          vy: -80 - Math.random() * 140,
          r: 7.5 + Math.random() * 3,
          color: '#FFD633',
          life: 0,
          maxLife: 1.05 + Math.random() * 0.5,
          gravity: 420,
          kind: 'coin',
          spin: Math.random() * Math.PI * 2,
        });
      }
    },

    spawnHealBurst() {
      const { w, h } = sizeRef.current;
      const cx = w * 0.24;
      const cy = h * 0.7;
      spawnBurstAt(cx, cy, 10, ['#4ADE80', '#86EFAC', '#22D3EE'], 85, 'plus');
      wavesRef.current.push({
        x: cx,
        y: cy,
        r: 16,
        maxR: 72,
        life: 0,
        maxLife: 0.45,
        color: '#4ADE80',
      });
    },

    spawnCritShockwave(xPct, yPct) {
      const { w, h } = sizeRef.current;
      const cx = w * (xPct / 100);
      const cy = h * (yPct / 100);
      flashesRef.current.push({ x: cx, y: cy, r: 42, life: 0, maxLife: 0.24, color: '#FFF066' });
      wavesRef.current.push({ x: cx, y: cy, r: 10, maxR: 88, life: 0, maxLife: 0.38, color: '#FFE654' });
      spawnBurstAt(cx, cy, 14, ['#FFE654', '#FF4FA3', '#FFFFFF'], 180, 'spark');
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w: Math.max(100, rect.width), h: Math.max(100, rect.height) };
      canvas.width = Math.round(sizeRef.current.w * dpr);
      canvas.height = Math.round(sizeRef.current.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    bubblesRef.current = Array.from({ length: 16 }, () => ({
      x: Math.random() * sizeRef.current.w,
      y: Math.random() * sizeRef.current.h,
      r: 3 + Math.random() * 6.5,
      vy: 18 + Math.random() * 26,
      wobble: 10 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTs = performance.now();

    const drawStar = (cx: number, cy: number, outerR: number, innerR: number, spikes: number, fill: string, stroke: string) => {
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const { w, h } = sizeRef.current;

      ctx.clearRect(0, 0, w, h);

      // 1. Ambient rising bubbles
      for (const b of bubblesRef.current) {
        b.y -= b.vy * dt;
        b.phase += dt * 1.8;
        if (b.y < -12) {
          b.y = h + 10;
          b.x = Math.random() * w;
        }
        const bx = b.x + Math.sin(b.phase) * b.wobble * 0.45;
        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(207, 250, 254, 0.22)';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fill();
      }

      // 2. Shockwaves
      const nextWaves: Shockwave[] = [];
      for (const sw of wavesRef.current) {
        sw.life += dt;
        if (sw.life >= sw.maxLife) continue;
        const p = sw.life / sw.maxLife;
        const r = sw.r + (sw.maxR - sw.r) * (1 - Math.pow(1 - p, 2));
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.lineWidth = 6 * (1 - p) + 1.5;
        ctx.strokeStyle = sw.color;
        ctx.stroke();
        ctx.restore();
        nextWaves.push(sw);
      }
      wavesRef.current = nextWaves;

      // 3. Projectiles
      const nextProj: Projectile[] = [];
      for (const pr of projectilesRef.current) {
        pr.life += dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (pr.life >= pr.maxLife) {
          if (pr.owner === 'bob') {
            flashesRef.current.push({
              x: pr.x,
              y: pr.y,
              r: pr.isCrit ? 26 : 16,
              life: 0,
              maxLife: 0.16,
              color: pr.isCrit ? '#FFE654' : '#7DD3FC',
            });
            spawnBurstAt(pr.x, pr.y, pr.isCrit ? 7 : 4, ['#FFE654', '#FF4FA3', '#FFFFFF'], 135, 'spark');
          } else if (pr.blocked) {
            wavesRef.current.push({ x: pr.x, y: pr.y, r: 8, maxR: 46, life: 0, maxLife: 0.28, color: '#22D3EE' });
            spawnBurstAt(pr.x, pr.y, 8, ['#22D3EE', '#CFFAFE', '#FFFFFF'], 125, 'spark');
          } else {
            flashesRef.current.push({ x: pr.x, y: pr.y, r: 22, life: 0, maxLife: 0.18, color: '#FB7185' });
            spawnBurstAt(pr.x, pr.y, 7, ['#FB7185', '#FDE047', '#FFFFFF'], 120, 'spark');
          }
          continue;
        }

        // Glow trail
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y);
        ctx.lineTo(pr.x - pr.vx * 0.045, pr.y - pr.vy * 0.045);
        ctx.lineWidth = pr.r * 1.4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = 0.45;
        ctx.stroke();

        // Main cartoon bubble bullet
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.fillStyle = pr.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#101E42';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pr.x - pr.r * 0.25, pr.y - pr.r * 0.25, pr.r * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = pr.core;
        ctx.fill();
        ctx.restore();

        nextProj.push(pr);
      }
      projectilesRef.current = nextProj;

      // 4. Particles (sparks, bouncing coins, green heal pluses)
      const nextPart: Particle[] = [];
      for (const pt of particlesRef.current) {
        pt.life += dt;
        if (pt.life >= pt.maxLife) continue;
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.spin += dt * 9;

        if (pt.kind === 'coin' && pt.y > h - 10) {
          pt.y = h - 10;
          pt.vy *= -0.45;
          pt.vx *= 0.8;
        }

        const alpha = 1 - Math.pow(pt.life / pt.maxLife, 1.8);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        if (pt.kind === 'coin') {
          const sx = Math.max(0.22, Math.abs(Math.cos(pt.spin)));
          ctx.translate(pt.x, pt.y);
          ctx.scale(sx, 1);
          ctx.beginPath();
          ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = '#FFD633';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#92400E';
          ctx.stroke();
        } else if (pt.kind === 'plus') {
          ctx.translate(pt.x, pt.y);
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = '#14532D';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-2, -6, 4, 12);
          ctx.fillRect(-6, -2, 12, 4);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * (1 - pt.life / pt.maxLife * 0.4), 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.fill();
        }
        ctx.restore();
        nextPart.push(pt);
      }
      particlesRef.current = nextPart;

      // 5. Starburst Muzzle & Impact Flashes
      const nextFlash: FlashStar[] = [];
      for (const fl of flashesRef.current) {
        fl.life += dt;
        if (fl.life >= fl.maxLife) continue;
        const p = fl.life / fl.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - p * 0.85;
        drawStar(fl.x, fl.y, fl.r * (0.7 + p * 0.55), fl.r * 0.34, 7, fl.color, '#101E42');
        ctx.restore();
        nextFlash.push(fl);
      }
      flashesRef.current = nextFlash;

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[15] h-full w-full"
    />
  );
});
