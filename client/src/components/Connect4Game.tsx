import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, X, Sparkles, User, AlertCircle } from 'lucide-react';
import { Connect4State } from '../types.js';
import { sounds } from '../audio/soundEngine.js';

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
  myPseudonym,
  partnerPseudonym,
  connect4State,
  onMakeMove,
  onRematch,
  onCloseGame,
}) => {
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  if (!connect4State) return null;

  const { board, currentTurn, winner, winningCells } = connect4State;
  const isMyTurn = currentTurn === socketId;
  const isWinner = winner === socketId;
  const isDraw = winner === 'draw';

  // Trigger confetti if I won
  React.useEffect(() => {
    if (isWinner) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#ff4370', '#ff85a1', '#ffffff', '#ffd1dc']
      });
    }
  }, [isWinner]);

  const handleColumnClick = (colIndex: number) => {
    if (!isMyTurn || winner) return;
    // Check if column has open space
    if (board[0][colIndex] !== 0) return;
    sounds.playDropToken();
    onMakeMove(colIndex);
  };

  const isWinningCell = (r: number, c: number) => {
    return winningCells.some(([wr, wc]) => wr === r && wc === c);
  };

  return (
    <div className="flex flex-col h-full bg-[#16060d]/80 rounded-2xl border border-rose-500/20 p-4 shadow-xl text-rose-50 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-rose-500/20 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-white shadow-md shadow-rose-500/30">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-white tracking-tight">Connect-4 Blitz</h3>
            <p className="text-[10px] text-rose-300">First to 4 in a row wins</p>
          </div>
        </div>

        <button
          onClick={onCloseGame}
          className="p-1.5 rounded-lg hover:bg-white/10 text-rose-300 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Turn Status Banner */}
      <div className="mb-3 px-3 py-2 rounded-xl bg-white/5 border border-rose-500/20 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff4370] animate-pulse" />
          <span className="font-semibold text-rose-200">
            {winner
              ? isWinner
                ? '🎉 Victory! You connected 4!'
                : isDraw
                ? '🤝 Match Draw!'
                : `🏆 ${partnerPseudonym} won!`
              : isMyTurn
              ? '✨ Your Turn (Drop a chip)'
              : `⏳ ${partnerPseudonym}'s turn...`}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="text-[#ff4370] font-bold">You (Red)</span>
          <span>vs</span>
          <span className="text-white font-bold">{partnerPseudonym} (White)</span>
        </div>
      </div>

      {/* 7x6 Board */}
      <div className="flex-1 flex flex-col justify-center items-center">
        {/* Top hover indicator */}
        <div className="grid grid-cols-7 gap-1.5 w-full max-w-[320px] mb-1 px-1">
          {Array.from({ length: 7 }).map((_, c) => (
            <div key={c} className="h-4 flex items-center justify-center">
              {hoverCol === c && isMyTurn && !winner && board[0][c] === 0 && (
                <div className="w-3.5 h-3.5 rounded-full bg-[#ff4370] animate-bounce shadow-md shadow-rose-500/50" />
              )}
            </div>
          ))}
        </div>

        {/* Connect-4 Grid */}
        <div className="bg-[#240815] p-2.5 rounded-2xl border-2 border-rose-500/30 shadow-2xl w-full max-w-[320px]">
          <div className="grid grid-cols-7 gap-1.5">
            {board.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const winning = isWinningCell(rIdx, cIdx);
                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    onClick={() => handleColumnClick(cIdx)}
                    onMouseEnter={() => setHoverCol(cIdx)}
                    onMouseLeave={() => setHoverCol(null)}
                    disabled={!isMyTurn || !!winner}
                    className={`aspect-square rounded-full transition-all flex items-center justify-center relative cursor-pointer ${
                      cell === 0
                        ? 'bg-[#120309] hover:bg-[#1a080f]'
                        : cell === 1
                        ? 'bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] shadow-md shadow-rose-500/40'
                        : 'bg-gradient-to-tr from-white to-rose-100 shadow-md shadow-white/40'
                    } ${winning ? 'ring-4 ring-amber-400 scale-105 z-10 animate-pulse' : ''}`}
                  >
                    {winning && (
                      <Sparkles className="w-3 h-3 text-amber-300 absolute" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      {winner && (
        <div className="mt-3 pt-3 border-t border-rose-500/20 flex items-center justify-between">
          <p className="text-xs text-rose-300 font-medium">Game finished</p>
          <button
            onClick={onRematch}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ff4370] to-[#ff85a1] hover:opacity-90 text-white font-bold text-xs shadow-md shadow-rose-500/30 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      )}
    </div>
  );
};
