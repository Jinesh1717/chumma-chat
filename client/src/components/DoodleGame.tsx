import React, { useRef, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Pencil, Trash2, Send, X, Sparkles } from 'lucide-react';
import { DoodleState } from '../types.js';
import { useReduceEffects } from '../hooks/useReduceEffects.js';
import { LazyGameStage } from '../games3d/LazyGameStage.js';
import { Button, IconButton, Badge } from './ui/index.js';

interface DoodleGameProps {
  doodleState: DoodleState | null;
  onSendStroke: (strokeData: any) => void;
  onClearCanvas: () => void;
  onGuess: (guessText: string) => void;
  onCloseGame: () => void;
  incomingStroke: any;
  incomingClear: boolean;
}

const COLOR_PALETTE = ['#4f46e5', '#0f172a', '#dc2626', '#059669', '#d97706', '#ffffff'];
const BRUSH_SIZES = [3, 6, 12];

export const DoodleGame: React.FC<DoodleGameProps> = ({
  doodleState,
  onSendStroke,
  onClearCanvas,
  onGuess,
  onCloseGame,
  incomingStroke,
  incomingClear,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reduceEffects } = useReduceEffects();
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#4f46e5');
  const [brushSize, setBrushSize] = useState(4);
  const [prevPoint, setPrevPoint] = useState<{ x: number; y: number } | null>(null);
  const [guessInput, setGuessInput] = useState('');

  if (!doodleState) return null;

  const isDrawer = doodleState.role === 'drawer';

  useEffect(() => {
    if (doodleState.solved) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  }, [doodleState.solved]);

  useEffect(() => {
    if (!incomingStroke || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = incomingStroke.color;
    ctx.lineWidth = incomingStroke.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(incomingStroke.prevX * canvas.width, incomingStroke.prevY * canvas.height);
    ctx.lineTo(incomingStroke.currX * canvas.width, incomingStroke.currY * canvas.height);
    ctx.stroke();
  }, [incomingStroke]);

  useEffect(() => {
    if (!incomingClear || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [incomingClear]);

  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    };
  };

  const handleStartDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawer || doodleState.solved) return;
    const coords = getCoordinates(e);
    if (!coords) return;
    setIsDrawing(true);
    setPrevPoint(coords);
  };

  const handleDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing || !isDrawer || !prevPoint || doodleState.solved) return;
    const coords = getCoordinates(e);
    if (!coords) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(prevPoint.x * canvas.width, prevPoint.y * canvas.height);
    ctx.lineTo(coords.x * canvas.width, coords.y * canvas.height);
    ctx.stroke();

    onSendStroke({
      prevX: prevPoint.x,
      prevY: prevPoint.y,
      currX: coords.x,
      currY: coords.y,
      color,
      size: brushSize,
    });

    setPrevPoint(coords);
  };

  const handleEndDraw = () => {
    setIsDrawing(false);
    setPrevPoint(null);
  };

  const handleClear = () => {
    if (!isDrawer || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onClearCanvas();
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim() || isDrawer || doodleState.solved) return;
    onGuess(guessInput.trim());
    setGuessInput('');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-card border border-slate-200 dark:border-slate-800 p-4 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-control bg-indigo-600 text-white flex items-center justify-center">
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Quick Doodle</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isDrawer ? 'You are drawing' : 'Guess what is being drawn'}
            </p>
          </div>
        </div>
        <IconButton label="Close game" onClick={onCloseGame} className="border-0">
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="mb-2">
        <LazyGameStage
          gameType="doodle"
          state={doodleState}
          socketId=""
          reduceEffects={reduceEffects}
          confettiActive={doodleState.solved}
          heightClassName="h-28"
          fallback={
            <div className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isDrawer ? `Prompt: ${doodleState.prompt}` : `Clue: ${doodleState.maskedPrompt}`}
            </div>
          }
        />
      </div>

      <div className="mb-3 px-3 py-2 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">
            {isDrawer ? 'Prompt' : 'Clue'}
          </span>
          <span className="text-sm font-semibold tracking-wider text-slate-900 dark:text-white">
            {isDrawer ? doodleState.prompt : doodleState.maskedPrompt}
          </span>
        </div>

        {doodleState.solved && (
          <Badge variant="success">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Solved
          </Badge>
        )}
      </div>

      <div className="flex-1 relative rounded-control overflow-hidden border border-slate-200 dark:border-slate-700 bg-white min-h-[210px]">
        <canvas
          ref={canvasRef}
          width={400}
          height={300}
          onMouseDown={handleStartDraw}
          onMouseMove={handleDraw}
          onMouseUp={handleEndDraw}
          onMouseLeave={handleEndDraw}
          onTouchStart={handleStartDraw}
          onTouchMove={handleDraw}
          onTouchEnd={handleEndDraw}
          className={`w-full h-full block ${isDrawer ? 'cursor-crosshair' : 'pointer-events-none'}`}
        />
      </div>

      {isDrawer && !doodleState.solved && (
        <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Select color ${c}`}
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full border border-slate-300 transition-transform cursor-pointer ${
                  color === c ? 'ring-2 ring-indigo-600 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            {BRUSH_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setBrushSize(size)}
                className={`w-6 h-6 rounded-control text-xs font-semibold cursor-pointer ${
                  brushSize === size
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {size === 3 ? 'S' : size === 6 ? 'M' : 'L'}
              </button>
            ))}
            <IconButton label="Clear canvas" variant="danger" onClick={handleClear}>
              <Trash2 className="w-3.5 h-3.5" />
            </IconButton>
          </div>
        </div>
      )}

      {!isDrawer && !doodleState.solved && (
        <form onSubmit={handleGuessSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            aria-label="Type your doodle guess"
            placeholder="Type your guess..."
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            className="flex-1 px-3 py-2 text-xs rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          />
          <Button type="submit" size="sm" aria-label="Submit guess">
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </form>
      )}
    </div>
  );
};
