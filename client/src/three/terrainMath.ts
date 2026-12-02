import { createNoise2D } from 'simplex-noise';

export const WATER_LEVEL = 0.25;
export const TERRAIN_SIZE = 44;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noise2D = createNoise2D(mulberry32(20261202));

export function getTerrainHeight(x: number, z: number): number {
  // Fractal 3-octave simplex noise
  const n1 = noise2D(x * 0.055, z * 0.055) * 3.8;
  const n2 = noise2D(x * 0.13 + 11.3, z * 0.13 - 7.1) * 1.4;
  const n3 = noise2D(x * 0.28 - 4.2, z * 0.28 + 3.9) * 0.45;
  let h = n1 + n2 + n3 + 2.2;

  // Carve a central winding valley for the Idukki reservoir
  const valleyCenter = Math.sin(z * 0.14) * 2.4;
  const distFromValley = Math.abs(x - valleyCenter);
  const valleyMask = Math.exp(-(distFromValley * distFromValley) / 28);
  h -= valleyMask * 4.4;

  // Raise a darker mountain ridge at the back (z < -10)
  if (z < -8) {
    const ridgeFactor = Math.min(1, (-8 - z) / 14);
    h += ridgeFactor * 3.6;
  }

  return Math.max(-1.6, h);
}

export function getPinPosition(seed: number): [number, number, number] {
  const rng = mulberry32(seed);
  for (let attempt = 0; attempt < 25; attempt++) {
    const x = (rng() - 0.5) * (TERRAIN_SIZE - 8);
    const z = (rng() - 0.5) * (TERRAIN_SIZE - 8);
    const y = getTerrainHeight(x, z);
    if (y > WATER_LEVEL + 0.45 && y < 6.8) {
      return [x, y, z];
    }
  }
  const fallbackX = (seed % 2 === 0 ? 1 : -1) * 8;
  const fallbackZ = ((seed % 7) - 3) * 3;
  return [fallbackX, Math.max(WATER_LEVEL + 0.6, getTerrainHeight(fallbackX, fallbackZ)), fallbackZ];
}

export interface TimePalette {
  period: 'dawn' | 'day' | 'dusk' | 'night';
  sky: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  dirColor: string;
  dirIntensity: number;
  isNight: boolean;
}

export function getIstTimePalette(): TimePalette {
  let hour = 12;
  try {
    const istStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(new Date());
    hour = Number(istStr) % 24;
  } catch {
    hour = new Date().getHours();
  }

  if (hour >= 5 && hour < 8) {
    return {
      period: 'dawn',
      sky: '#fde68a',
      fog: '#fcd34d',
      hemiSky: '#fef3c7',
      hemiGround: '#1e293b',
      dirColor: '#fb923c',
      dirIntensity: 1.1,
      isNight: false,
    };
  }
  if (hour >= 8 && hour < 17) {
    return {
      period: 'day',
      sky: '#dbeafe',
      fog: '#bfdbfe',
      hemiSky: '#eff6ff',
      hemiGround: '#14532d',
      dirColor: '#fffbeb',
      dirIntensity: 1.4,
      isNight: false,
    };
  }
  if (hour >= 17 && hour < 20) {
    return {
      period: 'dusk',
      sky: '#fdba74',
      fog: '#f97316',
      hemiSky: '#fed7aa',
      hemiGround: '#1e1b4b',
      dirColor: '#fb7185',
      dirIntensity: 1.0,
      isNight: false,
    };
  }
  return {
    period: 'night',
    sky: '#0f172a',
    fog: '#0f172a',
    hemiSky: '#312e81',
    hemiGround: '#020617',
    dirColor: '#818cf8',
    dirIntensity: 0.65,
    isNight: true,
  };
}
