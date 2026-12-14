import {useEffect, useRef} from 'react';

interface FallingParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  rot: number;
  vRot: number;
  size: number;
  alpha: number;
  emoji: string;
}

const FALLING_EMOJIS = ['🎁', '🎂', '🎊', '🎉', '💥', '🌷', '💐', '🧁', '🍰'];
const SPRITE_BASE_PX = 44;

function getSprite(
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

export function FallingEmojiBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cache = new Map<string, HTMLCanvasElement>();
    for (const emoji of FALLING_EMOJIS) {
      getSprite(cache, emoji, dpr);
    }

    let width = parent.clientWidth || 390;
    let height = parent.clientHeight || 844;

    const syncSize = () => {
      width = parent.clientWidth || 390;
      height = parent.clientHeight || 844;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const particleCount = 34;
    const particles: FallingParticle[] = Array.from(
      {length: particleCount},
      (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * (height + 80) - 60,
        vy: 52 + Math.random() * 68,
        vx: (Math.random() - 0.5) * 14,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.1 + Math.random() * 1.4,
        swayAmp: 12 + Math.random() * 18,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.6,
        size: 20 + Math.random() * 12,
        alpha: 0.55 + Math.random() * 0.35,
        emoji: FALLING_EMOJIS[i % FALLING_EMOJIS.length],
      }),
    );

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncSize)
        : null;
    observer?.observe(parent);
    window.addEventListener('resize', syncSize);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.swayPhase += p.swaySpeed * dt;
        p.y += p.vy * dt;
        p.x += p.vx * dt + Math.sin(p.swayPhase) * p.swayAmp * dt;
        p.rot += p.vRot * dt;

        if (p.y > height + 40) {
          p.y = -32 - Math.random() * 40;
          p.x = Math.random() * width;
        }
        if (p.x < -30) p.x = width + 24;
        if (p.x > width + 30) p.x = -24;

        const sprite = getSprite(cache, p.emoji, dpr);
        const half = p.size / 2;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(sprite, -half, -half, p.size, p.size);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
