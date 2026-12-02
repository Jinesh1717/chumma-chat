import React, { useRef, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Pencil, Eraser, Trash2, Send, X, Trophy, Sparkles } from 'lucide-react';
import { DoodleState } from '../types.js';

interface DoodleGameProps {
  doodleState: DoodleState | null;
  onSendStroke: (strokeData: any) => void;
  onClearCanvas: () => void;
  onGuess: (guessText: string) => void;
  onCloseGame: () => void;
  incomingStroke: any;
  incomingClear: boolean;
}

const COLOR_PALETTE = ['#ff4370', '#ffffff', '#fbbf24', '#34d399', '#38bdf8', '#14050c'];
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
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#ff4370');
  const [brushSize, setBrushSize] = useState(4);
  const [prevPoint, setPrevPoint] = useState<{ x: number; y: number } | null>(null);
  const [guessInput, setGuessInput] = useState('');

  if (!doodleState) return null;

  const isDrawer = doodleState.role === 'drawer';

  // Handle victory confetti
  useEffect(() => {
    if (doodleState.solved) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#ff4370', '#ff85a1', '#ffffff', '#ffd1dc']
      });
    }
  }, [doodleState.solved]);

  // Synchronize incoming strokes from drawer onto guesser's canvas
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

  // Synchronize clear canvas
  useEffect(() => {
    if (!incomingClear || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [incomingClear]);

  // Canvas drawing handlers (Only for drawer)
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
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
      y: (clientY - rect.top) / rect.height
    };
  };

  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawer || doodleState.solved) return;
    const coords = getCoordinates(e);
    if (!coords) return;
    setIsDrawing(true);
    setPrevPoint(coords);
  };

  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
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
      size: brushSize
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
    <div className="flex flex-col h-full bg-[#16060d]/80 rounded-2xl border border-rose-500/20 p-4 shadow-xl text-rose-50 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-rose-500/20 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-white shadow-md shadow-rose-500/30">
            <Pencil className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-white tracking-tight">Quick Doodle</h3>
            <p className="text-[10px] text-rose-300">
              {isDrawer ? 'You are Drawing!' : 'Guess what is being drawn!'}
            </p>
          </div>
        </div>

        <button
          onClick={onCloseGame}
          className="p-1.5 rounded-lg hover:bg-white/10 text-rose-300 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Secret Word Prompt Banner */}
      <div className="mb-3 px-3 py-2 rounded-xl bg-white/5 border border-rose-500/20 flex items-center justify-between text-xs">
        <div>
          <span className="text-[10px] uppercase font-bold text-rose-400 block">
            {isDrawer ? 'Secret College Word' : 'Clue (Letters)'}
          </span>
          <span className="text-base font-black tracking-widest text-white">
            {isDrawer ? doodleState.prompt : doodleState.maskedPrompt}
          </span>
        </div>

        {doodleState.solved && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SOLVED!</span>
          </div>
        )}
      </div>

      {/* Drawing Canvas Area */}
      <div className="flex-1 relative rounded-2xl overflow-hidden border border-rose-500/30 bg-[#0d0105] min-h-[220px]">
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

        {/* Guesser subtle overlay hint */}
        {!isDrawer && !doodleState.solved && (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-[10px] text-rose-300 border border-white/10">
            Waiting for strokes...
          </div>
        )}
      </div>

      {/* Drawer Tool Controls */}
      {isDrawer && !doodleState.solved && (
        <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-rose-500/20">
          <div className="flex items-center gap-1.5">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full border border-white/20 transition-transform ${
                  color === c ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            {BRUSH_SIZES.map((size) => (
              <button
                key={size}
                onClick={() => setBrushSize(size)}
                className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${
                  brushSize === size ? 'bg-[#ff4370] text-white' : 'bg-white/10 text-rose-300'
                }`}
              >
                {size === 3 ? 'S' : size === 6 ? 'M' : 'L'}
              </button>
            ))}
            <button
              onClick={handleClear}
              title="Clear Canvas"
              className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 text-rose-300 hover:text-white transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Guesser Input Box */}
      {!isDrawer && !doodleState.solved && (
        <form onSubmit={handleGuessSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            placeholder="Type your guess here..."
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            className="flex-1 px-3 py-2 text-xs rounded-xl bg-white/10 border border-rose-500/30 text-white placeholder-rose-300/50 focus:outline-none focus:border-[#ff4370]"
          />
          <button
            type="submit"
            className="p-2 rounded-xl bg-gradient-to-r from-[#ff4370] to-[#ff85a1] text-white font-bold text-xs shadow-md shadow-rose-500/30 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </div>
  );
};
