import { useEffect, useState } from 'react';

export function useReduceEffects() {
  const [reduceEffects, setReduceEffects] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('chumma_reduce_effects');
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    localStorage.setItem('chumma_reduce_effects', String(reduceEffects));
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('reduce-effects', reduceEffects);
    }
  }, [reduceEffects]);

  const toggleReduceEffects = () => setReduceEffects((prev) => !prev);

  return { reduceEffects, toggleReduceEffects };
}
