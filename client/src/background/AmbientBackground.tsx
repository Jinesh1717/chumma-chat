import React, { useMemo } from 'react';
import { EmojiRain } from './EmojiRain.js';
import { getIstPeriod } from './emojiRainEngine.js';
import { ThemeMode } from '../hooks/useTheme.js';

interface AmbientBackgroundProps {
  theme: ThemeMode;
  reduceEffects: boolean;
  is3DMapActive?: boolean;
  rainEnabled?: boolean;
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({
  theme,
  reduceEffects,
  is3DMapActive = false,
  rainEnabled = true,
}) => {
  const period = useMemo(() => getIstPeriod(), []);

  const orbColors = useMemo(() => {
    if (theme === 'dark') {
      if (period === 'evening') return ['bg-indigo-600/25', 'bg-amber-500/15', 'bg-violet-600/20'];
      if (period === 'morning') return ['bg-sky-500/20', 'bg-indigo-500/20', 'bg-teal-500/15'];
      return ['bg-indigo-600/25', 'bg-violet-600/20', 'bg-sky-500/15'];
    }
    if (period === 'evening') return ['bg-indigo-300/40', 'bg-amber-200/40', 'bg-sky-200/35'];
    if (period === 'morning') return ['bg-sky-200/45', 'bg-indigo-200/35', 'bg-emerald-200/30'];
    return ['bg-indigo-200/45', 'bg-sky-200/40', 'bg-violet-200/35'];
  }, [theme, period]);

  const densityMultiplier = reduceEffects || !rainEnabled ? 0 : is3DMapActive ? 0.5 : 1;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-slate-50 dark:bg-slate-950 transition-colors duration-300"
    >
      {/* Layer 1: Slow Drifting Gradient Orbs */}
      <div
        className={`absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-[110px] ${orbColors[0]} ${
          reduceEffects ? '' : 'animate-orb-a'
        }`}
      />
      <div
        className={`absolute top-1/3 -right-24 w-[480px] h-[480px] rounded-full blur-[110px] ${orbColors[1]} ${
          reduceEffects ? '' : 'animate-orb-b'
        }`}
      />
      <div
        className={`hidden sm:block absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full blur-[120px] ${orbColors[2]}`}
      />

      {/* Layer 2: Falling Emoji Canvas 2D Particle System */}
      {densityMultiplier > 0 && <EmojiRain densityMultiplier={densityMultiplier} />}
    </div>
  );
};
