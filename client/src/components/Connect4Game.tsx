import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, X, Sparkles } from 'lucide-react';
import { Connect4State } from '../types.js';
import { sounds } from '../audio/soundEngine.js';
import { useReduceEffects } from '../hooks/useReduceEffects.js';
import { LazyGameStage } from '../games3d/LazyGameStage.js';
import { Button, IconButton } from './ui/index.js';

interface Connect4GameProps {
  socketId: string;
  myPseudonym: string;
  partnerPseudonym: string;
  connect4State: Connect4State | null;
  onMakeMove: (col: number) => void;
  onRematch: () => void;
  onCloseGame: () => void;
}

export const Connect4Game: React.FC<Connect4GameProps> = ({
  socketId,
  partnerPseudonym,
  connect4State,
  onMakeMove,
  onRematch,
  onCloseGame,
}) => {
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const { reduceEffects } = useReduceEffects();

  if (!connect4State) return null;

  const { board, currentTurn, winner, winningCells } = connect4State;
  const isMyTurn = currentTurn === socketId;
  const isWinner = winner === socketId;
  const isDraw = winner === 'draw';

  React.useEffect(() => {
    if (isWinner) {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [isWinner]);

  const handleColumnClick = (colIndex: number) => {
    if (!isMyTurn || winner) return;
    if (board[0][colIndex] !== 0) return;
    sounds.playDropToken();
    onMakeMove(colIndex);
  };

  const isWinningCell = (r: number, c: number) =>
    winningCells.some(([wr, wc]) => wr === r && wc === c);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-card border border-slate-200 dark:border-slate-800 p-4 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-control bg-indigo-600 text-white flex items-center justify-center">
            <Trophy className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Connect-4</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">First to 4 in a row wins</p>
          </div>
        </div>
        <IconButton label="Close game" onClick={onCloseGame} className="border-0">
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="mb-3 px-3 py-2 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {winner
            ? isWinner
              ? 'You won!'
              : isDraw
              ? 'Match draw!'
              : `${partnerPseudonym} won`
            : isMyTurn
            ? 'Your turn — drop a disc'
            : `${partnerPseudonym}'s turn...`}
        </span>
        <span className="text-slate-500 dark:text-slate-400">Indigo vs Amber</span>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center gap-2.5 w-full">
        <LazyGameStage
          gameType="connect4"
          state={connect4State}
          socketId={socketId}
          reduceEffects={reduceEffects}
          confettiActive={Boolean(isWinner)}
          heightClassName="h-52 sm:h-56"
          onDropColumn={handleColumnClick}
          fallback={
            <div className="w-full flex flex-col items-center p-2">
              <div className="grid grid-cols-7 gap-1.5 w-full max-w-[280px] mb-1 px-1">
                {Array.from({ length: 7 }).map((_, c) => (
                  <div key={c} className="h-3 flex items-center justify-center">
                    {hoverCol === c && isMyTurn && !winner && board[0][c] === 0 && (
                      <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    )}
                  </div>
                ))}
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-card border border-slate-200 dark:border-slate-700 w-full max-w-[280px]">
                <div className="grid grid-cols-7 gap-1.5">
                  {board.map((row, rIdx) =>
                    row.map((cell, cIdx) => {
                      const winning = isWinningCell(rIdx, cIdx);
                      return (
                        <button
                          key={`${rIdx}-${cIdx}`}
                          type="button"
                          aria-label={`Row ${rIdx + 1}, Column ${cIdx + 1}`}
                          onClick={() => handleColumnClick(cIdx)}
                          onMouseEnter={() => setHoverCol(cIdx)}
                          onMouseLeave={() => setHoverCol(null)}
                          disabled={!isMyTurn || !!winner}
                          className={`aspect-square rounded-full transition-colors duration-150 flex items-center justify-center relative cursor-pointer ${
                            cell === 0
                              ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-950'
                              : cell === 1
                              ? 'bg-indigo-600'
                              : 'bg-amber-500'
                          } ${winning ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-800' : ''}`}
                        >
                          {winning && <Sparkles className="w-3 h-3 text-white" aria-hidden="true" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          }
        />

        {/* Accessible column drop controls */}
        <div className="grid grid-cols-7 gap-1.5 w-full max-w-[300px]" role="group" aria-label="Drop disc in column">
          {Array.from({ length: 7 }).map((_, cIdx) => {
            const colFull = board[0]?.[cIdx] !== 0;
            return (
              <button
                key={`drop-${cIdx}`}
                type="button"
                disabled={!isMyTurn || !!winner || colFull}
                onClick={() => handleColumnClick(cIdx)}
                aria-label={`Drop in column ${cIdx + 1}`}
                className="py-1.5 rounded-lg glass-pill text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/20 disabled:opacity-35 cursor-pointer"
              >
                ↓ {cIdx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {winner && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Game finished</span>
          <Button size="sm" onClick={onRematch}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Play again</span>
          </Button>
        </div>
      )}
    </div>
  );
};
