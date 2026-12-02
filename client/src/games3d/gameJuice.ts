import { sounds } from '../audio/soundEngine.js';

export function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeOutBounce(t: number): number {
  let x = clamp01(t);
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) {
    return n1 * x * x;
  } else if (x < 2 / d1) {
    x -= 1.5 / d1;
    return n1 * x * x + 0.75;
  } else if (x < 2.5 / d1) {
    x -= 2.25 / d1;
    return n1 * x * x + 0.9375;
  } else {
    x -= 2.625 / d1;
    return n1 * x * x + 0.984375;
  }
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function computeCameraShake(
  elapsedSinceTrigger: number,
  duration: number = 0.25,
  amplitude: number = 0.08
): [number, number, number] {
  if (elapsedSinceTrigger < 0 || elapsedSinceTrigger >= duration) {
    return [0, 0, 0];
  }
  const decay = 1 - elapsedSinceTrigger / duration;
  const freq = 42;
  return [
    Math.sin(elapsedSinceTrigger * freq) * amplitude * decay,
    Math.cos(elapsedSinceTrigger * freq * 1.3) * amplitude * 0.7 * decay,
    0,
  ];
}

export type JuiceCue = 'drop' | 'pop' | 'win' | 'miss' | 'tick' | 'flip';

export function triggerJuiceCue(cue: JuiceCue): void {
  switch (cue) {
    case 'drop':
      sounds.playDropToken();
      sounds.triggerHaptic(18);
      break;
    case 'pop':
      sounds.playLinkClick();
      sounds.triggerHaptic(14);
      break;
    case 'win':
      sounds.playChime();
      sounds.triggerHaptic([35, 30, 60]);
      break;
    case 'miss':
      sounds.playWhoosh();
      sounds.triggerHaptic([20, 20, 20]);
      break;
    case 'tick':
      sounds.playLinkClick();
      break;
    case 'flip':
      sounds.playWhoosh();
      sounds.triggerHaptic(16);
      break;
  }
}

export interface ScorePopupItem {
  id: string;
  text: string;
  tone: 'indigo' | 'emerald' | 'amber' | 'rose';
}
