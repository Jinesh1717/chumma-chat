import { useCallback, useEffect, useState } from 'react';

export type QualityPreference = 'auto' | 'high' | 'medium' | 'low' | 'off';
export type ResolvedQuality = 'high' | 'medium' | 'low' | 'off';

export interface QualityConfig {
  preference: QualityPreference;
  resolved: ResolvedQuality;
  emojiDensityMultiplier: number;
  glassBlurEnabled: boolean;
  enable3DGames: boolean;
  enableAnimations: boolean;
}

export interface QualityEnvironment {
  prefersReducedMotion?: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  measuredFps?: number | null;
}

const STORAGE_KEY = 'chumma_quality_pref';

export function resolveQuality(
  preference: QualityPreference,
  env: QualityEnvironment = {}
): ResolvedQuality {
  if (preference !== 'auto') {
    return preference;
  }

  if (env.prefersReducedMotion) {
    return 'low';
  }

  if (typeof env.measuredFps === 'number') {
    if (env.measuredFps < 30) return 'off';
    if (env.measuredFps < 45) return 'low';
    if (env.measuredFps < 54) return 'medium';
  }

  const lowMem = typeof env.deviceMemoryGb === 'number' && env.deviceMemoryGb <= 2;
  const lowCpu = typeof env.hardwareConcurrency === 'number' && env.hardwareConcurrency <= 2;
  if (lowMem || lowCpu) {
    return 'medium';
  }

  return 'high';
}

export function buildQualityConfig(
  preference: QualityPreference,
  env: QualityEnvironment = {}
): QualityConfig {
  const resolved = resolveQuality(preference, env);
  switch (resolved) {
    case 'off':
      return {
        preference,
        resolved,
        emojiDensityMultiplier: 0,
        glassBlurEnabled: false,
        enable3DGames: false,
        enableAnimations: false,
      };
    case 'low':
      return {
        preference,
        resolved,
        emojiDensityMultiplier: 0.4,
        glassBlurEnabled: false,
        enable3DGames: false,
        enableAnimations: true,
      };
    case 'medium':
      return {
        preference,
        resolved,
        emojiDensityMultiplier: 0.65,
        glassBlurEnabled: true,
        enable3DGames: true,
        enableAnimations: true,
      };
    case 'high':
    default:
      return {
        preference,
        resolved: 'high',
        emojiDensityMultiplier: 1,
        glassBlurEnabled: true,
        enable3DGames: true,
        enableAnimations: true,
      };
  }
}

function readStoredPreference(): QualityPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'auto' || val === 'high' || val === 'medium' || val === 'low' || val === 'off') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function useQuality() {
  const [preference, setPreferenceState] = useState<QualityPreference>(readStoredPreference);
  const [measuredFps, setMeasuredFps] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setPreference = useCallback((next: QualityPreference) => {
    setPreferenceState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
    }
  }, []);

  const nav = typeof navigator !== 'undefined' ? (navigator as unknown as { deviceMemory?: number; hardwareConcurrency?: number }) : {};

  const config = buildQualityConfig(preference, {
    prefersReducedMotion,
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    measuredFps,
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('reduce-effects', !config.glassBlurEnabled);
  }, [config.glassBlurEnabled]);

  return {
    preference,
    setPreference,
    config,
    reportFps: setMeasuredFps,
  };
}
