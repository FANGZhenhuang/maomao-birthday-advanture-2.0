import {useEffect, useRef} from 'react';

export interface EmojiBurstTrigger {
  id: number;
  x: number;
  y: number;
  emojis: string[];
  count?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  emoji: string;
}

interface EmojiBurstOverlayProps {
  burst: EmojiBurstTrigger | null;
}

const PREWARM_EMOJIS = ['😈', '🎁', '🎉', '💥'];
const SPRITE_BASE_PX = 48;

function getEmojiSprite(
  cache: Map<string, HTMLCanvasElement>,
  emoji: string,
  dpr: number,
): HTMLCanvasElement {
  const existing = cache.get(emoji);
  if (existing) return existing;

  const sprite = document.createElement('canvas');
  const px = Math.ceil(SPRITE_BASE_PX * dpr);
  sprite.width = px;
  sprite.height = px;

  const sctx = sprite.getContext('2d');
  if (sctx) {
    sctx.scale(dpr, dpr);
    sctx.font = `${Math.round(SPRITE_BASE_PX * 0.72)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(emoji, SPRITE_BASE_PX / 2, SPRITE_BASE_PX / 2 + 2);
  }

  cache.set(emoji, sprite);
  return sprite;
}

export function EmojiBurstOverlay({burst}: EmojiBurstOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const sizeRef = useRef<{width: number; height: number; dpr: number}>({
    width: 0,
    height: 0,
    dpr: 1,
  });
  const spriteCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());

  // Pre-size canvas on mount/resize and warm-cache common emojis
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (
        sizeRef.current.width === width &&
        sizeRef.current.height === height &&
        sizeRef.current.dpr === dpr
      ) {
        return;
      }
      sizeRef.current = {width, height, dpr};
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    syncCanvasSize();

    for (const emoji of PREWARM_EMOJIS) {
      getEmojiSprite(spriteCacheRef.current, emoji, dpr);
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncCanvasSize)
        : null;
    observer?.observe(parent);
    window.addEventListener('resize', syncCanvasSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!burst) return;

    const dpr = sizeRef.current.dpr || 1;
    for (const emoji of burst.emojis) {
      getEmojiSprite(spriteCacheRef.current, emoji, dpr);
    }

    const count = burst.count ?? 28;
    const spawned: Particle[] = Array.from({length: count}, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const speed = 340 + Math.random() * 480;
      return {
        x: burst.x + (Math.random() - 0.5) * 20,
        y: burst.y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 260,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
        size: 32 + Math.random() * 14,
        emoji: burst.emojis[i % burst.emojis.length],
      };
    });

    particlesRef.current = [...particlesRef.current, ...spawned];

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (sizeRef.current.width === 0) {
      const parent = canvas.parentElement;
      if (parent) {
        const width = parent.clientWidth;
        const height = parent.clientHeight;
        sizeRef.current = {width, height, dpr};
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    if (rafRef.current !== null) return;

    let lastTime = performance.now();
    const gravity = 1480;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      const width = sizeRef.current.width || window.innerWidth;
      const height = sizeRef.current.height || window.innerHeight;

      ctx.clearRect(0, 0, width, height);

      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.vy += gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        if (p.y < height + 80) {
          alive.push(p);
          const sprite = getEmojiSprite(spriteCacheRef.current, p.emoji, dpr);
          const half = p.size / 2;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.drawImage(sprite, -half, -half, p.size, p.size);
          ctx.restore();
        }
      }

      particlesRef.current = alive;

      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [burst]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}
