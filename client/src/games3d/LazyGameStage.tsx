import React, { Suspense } from 'react';
import type { GameStageBundleProps } from './GameStageBundle.js';

const GameStageBundle = React.lazy(() => import('./GameStageBundle.js'));

export const LazyGameStage: React.FC<GameStageBundleProps> = (props) => {
  return (
    <Suspense
      fallback={
        <div
          className={`w-full ${props.heightClassName ?? 'h-48'} rounded-2xl glass flex items-center justify-center text-xs text-slate-500 dark:text-slate-400`}
        >
          Loading 3D stage...
        </div>
      }
    >
      <GameStageBundle {...props} />
    </Suspense>
  );
};
