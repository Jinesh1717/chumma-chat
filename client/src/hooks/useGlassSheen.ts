import { useEffect } from 'react';

export function useGlassSheen(disabled: boolean) {
  useEffect(() => {
    if (disabled || typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reduced) return;

    let rafId = 0;
    let nextX = '50%';
    let nextY = '0%';
    let pending = false;

    const onMove = (e: MouseEvent) => {
      nextX = `${Math.round((e.clientX / window.innerWidth) * 100)}%`;
      nextY = `${Math.round((e.clientY / window.innerHeight) * 100)}%`;
      if (!pending) {
        pending = true;
        rafId = requestAnimationFrame(() => {
          document.documentElement.style.setProperty('--sheen-x', nextX);
          document.documentElement.style.setProperty('--sheen-y', nextY);
          pending = false;
        });
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [disabled]);
}
