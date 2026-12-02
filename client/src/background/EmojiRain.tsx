import React, { useEffect, useRef } from 'react';
import {
  getWeightedEmojiPool,
  subscribeEmojiBurst,
  BurstKind,
} from './emojiRainEngine.js';

interface EmojiRainProps {
  densityMultiplier?: number; // 1 = normal, 0.5 = half (when 3D map active), 0 = off
  onAutoDowngrade?: (reason: 'half' | 'off') => void;
}

interface Particle {
  emoji: string;
  x: number;
  y: number;
  size: number;
  layer: 0 | 1 | 2; // 0=far, 1=mid, 2=near
  vy: number;
  vx: number;
  swayPhase: number;
  swaySpeed: number;
  rot: number;
  vRot: number;
  alpha: number;
  isBurst?: boolean;
}

const SPRITE_SIZE = 48;

export const EmojiRain: React.FC<EmojiRainProps> = ({
  densityMultiplier = 1,
  onAutoDowngrade,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (densityMultiplier <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pool = getWeightedEmojiPool();
    const spriteCache = new Map<string, HTMLCanvasElement>();

    const getSprite = (emoji: string): HTMLCanvasElement => {
      const cached = spriteCache.get(emoji);
      if (cached) return cached;
      const off = document.createElement('canvas');
      off.width = SPRITE_SIZE;
      off.height = SPRITE_SIZE;
      const octx = off.getContext('2d');
      if (octx) {
        octx.font = `${Math.floor(SPRITE_SIZE * 0.72)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText(emoji, SPRITE_SIZE / 2, SPRITE_SIZE / 2 + 2);
      }
      spriteCache.set(emoji, off);
      return off;
    };

    // Pre-warm sprite cache
    for (const e of pool) getSprite(e);

    const isMobile = window.innerWidth < 768;
    const baseCount = isMobile ? 14 : 28;
    let targetCount = Math.max(1, Math.round(baseCount * densityMultiplier));

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makeParticle = (spawnTop: boolean, customEmoji?: string, burst = false): Particle => {
      const layer = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
      const sizeByLayer = [16, 23, 31];
      const speedByLayer = [22, 36, 52];
      const alphaByLayer = [0.22, 0.36, 0.5];
      const emoji = customEmoji || pool[Math.floor(Math.random() * pool.length)];

      return {
        emoji,
        x: Math.random() * width,
        y: spawnTop ? -40 - Math.random() * 80 : Math.random() * height,
        size: sizeByLayer[layer] + (Math.random() * 4 - 2),
        layer,
        vy: (burst ? 1.9 : 1) * (speedByLayer[layer] + Math.random() * 14),
        vx: burst ? (Math.random() - 0.5) * 90 : 0,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.8 + Math.random() * 1.1,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.7,
        alpha: burst ? 0.85 : alphaByLayer[layer],
        isBurst: burst,
      };
    };

    const particles: Particle[] = Array.from({ length: targetCount }, () => makeParticle(false));
    const pointer = { x: -9999, y: -9999 };
    let fadeScale = 1;
    let fadeTarget = 1;

    const onMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize);

    const unsubBurst = subscribeEmojiBurst((kind: BurstKind, customEmojis?: string[]) => {
      if (kind === 'leave') {
        fadeTarget = 0.35;
        setTimeout(() => { fadeTarget = 1; }, 1800);
        return;
      }
      const count = kind === 'win' ? 24 : kind === 'match' ? 14 : 5;
      for (let i = 0; i < count; i++) {
        const chosen =
          customEmojis && customEmojis.length > 0
            ? customEmojis[i % customEmojis.length]
            : undefined;
        particles.push(makeParticle(true, chosen, true));
      }
    });

    // 2-second FPS probe for adaptive downgrading
    let fpsFrames = 0;
    let fpsElapsed = 0;
    let fpsChecked = false;
    let stopped = false;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (stopped) return;
      rafId = requestAnimationFrame(tick);

      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!fpsChecked) {
        fpsFrames += 1;
        fpsElapsed += dt;
        if (fpsElapsed >= 2.0) {
          fpsChecked = true;
          const avgFps = fpsFrames / fpsElapsed;
          if (avgFps < 30) {
            stopped = true;
            onAutoDowngrade?.('off');
            return;
          } else if (avgFps < 45) {
            targetCount = Math.max(4, Math.floor(targetCount / 2));
            particles.length = Math.min(particles.length, targetCount);
            onAutoDowngrade?.('half');
          }
        }
      }

      fadeScale += (fadeTarget - fadeScale) * 0.05;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.swayPhase += p.swaySpeed * dt;
        p.x += Math.sin(p.swayPhase) * 18 * dt + p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.vx *= 0.96;

        // Gentle cursor repulsion on desktop
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 9000 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          p.x += (dx / dist) * 65 * dt;
        }

        if (p.y > height + 40) {
          if (p.isBurst || particles.length > targetCount) {
            particles.splice(i, 1);
            continue;
          }
          Object.assign(p, makeParticle(true));
        }

        const sprite = getSprite(p.emoji);
        ctx.save();
        ctx.globalAlpha = p.alpha * fadeScale;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      unsubBurst();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
    };
  }, [densityMultiplier, onAutoDowngrade]);

  if (densityMultiplier <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
