import React from 'react';
import { GameStage } from './GameStage.js';
import {
  adaptConnect4State,
  adaptDoodleState,
  adaptEmojiCinemaState,
  adaptRpsState,
  adaptTicTacToeState,
  adaptTriviaState,
  adaptTwoTruthsState,
  adaptTypingRaceState,
  adaptWordChainState,
  adaptWyrState,
} from './adapters.js';
import { Connect4Scene } from './scenes/Connect4Scene.js';
import { DoodleEaselScene } from './scenes/DoodleEaselScene.js';
import { WyrScene } from './scenes/WyrScene.js';
import { EmojiCinemaScene } from './scenes/EmojiCinemaScene.js';
import { TriviaScene } from './scenes/TriviaScene.js';
import { TypingRaceScene } from './scenes/TypingRaceScene.js';
import { TwoTruthsScene } from './scenes/TwoTruthsScene.js';
import { WordChainScene } from './scenes/WordChainScene.js';
import { RpsScene, TicTacToeScene } from './scenes/QuickWarmupsScene.js';
import { CoinFlipScene } from './scenes/CoinFlipScene.js';
import { Connect4State, DoodleState, GameType } from '../types.js';

export interface GameStageBundleProps {
  gameType: NonNullable<GameType> | 'coin-flip';
  state: unknown;
  socketId: string;
  myPlayerNum?: 1 | 2;
  reduceEffects?: boolean;
  confettiActive?: boolean;
  heightClassName?: string;
  onAction?: (payload: Record<string, unknown>) => void;
  onDropColumn?: (col: number) => void;
  fallback?: React.ReactNode;
}

export const GameStageBundle: React.FC<GameStageBundleProps> = ({
  gameType,
  state,
  socketId,
  myPlayerNum = 1,
  reduceEffects = false,
  confettiActive = false,
  heightClassName = 'h-48',
  onAction,
  onDropColumn,
  fallback,
}) => {
  const s = (state ?? {}) as Record<string, unknown>;

  let sceneNode: React.ReactNode = null;
  let ariaLabel = '3D Game Board';
  let cameraPosition: [number, number, number] = [0, 0.4, 5.8];

  switch (gameType) {
    case 'connect4': {
      const adapted = adaptConnect4State(state as Connect4State, socketId, myPlayerNum);
      ariaLabel = '3D Connect 4 Board';
      cameraPosition = [0, 0.2, 6.4];
      sceneNode = <Connect4Scene adapted={adapted} onDropColumn={onDropColumn} />;
      break;
    }
    case 'doodle': {
      const adapted = adaptDoodleState(state as DoodleState);
      ariaLabel = '3D Doodle Easel';
      sceneNode = <DoodleEaselScene adapted={adapted} />;
      break;
    }
    case 'wyr': {
      const adapted = adaptWyrState(s, socketId);
      ariaLabel = '3D Would You Rather Cards';
      sceneNode = <WyrScene adapted={adapted} onPick={(choice) => onAction?.({ choice })} />;
      break;
    }
    case 'emoji-cinema': {
      const adapted = adaptEmojiCinemaState(s, socketId);
      ariaLabel = '3D Emoji Cinema Stage';
      sceneNode = <EmojiCinemaScene adapted={adapted} />;
      break;
    }
    case 'trivia': {
      const adapted = adaptTriviaState(s, socketId);
      ariaLabel = '3D Trivia Stage';
      sceneNode = <TriviaScene adapted={adapted} onSelectAnswer={(index) => onAction?.({ answerIndex: index })} />;
      break;
    }
    case 'typing-race': {
      const adapted = adaptTypingRaceState(s, socketId);
      ariaLabel = '3D Typing Race Track';
      sceneNode = <TypingRaceScene adapted={adapted} />;
      break;
    }
    case 'two-truths': {
      const adapted = adaptTwoTruthsState(s);
      ariaLabel = '3D Two Truths and a Lie Cards';
      sceneNode = <TwoTruthsScene adapted={adapted} onGuessIndex={(index) => onAction?.({ guessIndex: index })} />;
      break;
    }
    case 'word-chain': {
      const adapted = adaptWordChainState(s, socketId);
      ariaLabel = '3D Word Chain Stage';
      sceneNode = <WordChainScene adapted={adapted} />;
      break;
    }
    case 'tictactoe': {
      const adapted = adaptTicTacToeState(s, socketId);
      ariaLabel = '3D Tic Tac Toe Grid';
      sceneNode = <TicTacToeScene adapted={adapted} onSelectCell={(index) => onAction?.({ index })} />;
      break;
    }
    case 'rps': {
      const adapted = adaptRpsState(s, socketId);
      ariaLabel = '3D Rock Paper Scissors Stage';
      sceneNode = <RpsScene adapted={adapted} />;
      break;
    }
    case 'coin-flip': {
      const winner = s.winner === 'partner' ? 'partner' : 'me';
      const triggerKey = typeof s.seed === 'string' ? s.seed : 'coin';
      ariaLabel = '3D Coin Flip';
      cameraPosition = [0, 0.2, 4.2];
      sceneNode = <CoinFlipScene winner={winner} triggerKey={triggerKey} />;
      break;
    }
  }

  return (
    <GameStage
      heightClassName={heightClassName}
      cameraPosition={cameraPosition}
      confettiActive={confettiActive}
      reduceEffects={reduceEffects}
      ariaLabel={ariaLabel}
      fallback={fallback}
    >
      {sceneNode}
    </GameStage>
  );
};

export default GameStageBundle;
