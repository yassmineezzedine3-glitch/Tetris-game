/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RefreshCcw, Pause, Play, ChevronLeft, Music, Music2 } from 'lucide-react';
import { useTetris, COLS, ROWS } from './useTetris';
import { TETROMINOES, TetrominoType } from './tetrominoes';
import { soundService } from './soundService';

// --- Sub-components ---

const Cell = ({ type, isGhost, isActive }: { key?: React.Key; type: TetrominoType | null; isGhost?: boolean; isActive?: boolean }) => {
  const tInfo = type ? TETROMINOES[type] : null;
  
  return (
    <div className={`
      w-7 h-7 border-[0.5px] border-slate-900/50 flex items-center justify-center relative
      ${!type ? 'bg-slate-900/20' : ''}
      ${isActive && tInfo ? tInfo.color : ''}
      ${!isActive && type && tInfo ? tInfo.color.replace('shadow-[0_0_10px', 'shadow-[0_0_5px').replace('400', '600').replace('500', '700') : ''}
      ${isGhost && type && tInfo ? 'bg-white/5 border border-white/20 shadow-none' : ''}
    `}>
      {type && !isGhost && (
        <div className="absolute inset-[2px] border border-white/20 rounded-sm opacity-50" />
      )}
    </div>
  );
};

const ScorePanel = ({ score, level, lines }: { score: number; level: number; lines: number }) => (
  <div className="space-y-4 w-40">
    <div className="bg-slate-800 border border-slate-700 p-4">
      <div className="text-[10px] text-slate-400 uppercase tracking-widest mb-1 font-bold">Score</div>
      <div className="text-xl font-black text-sky-400 font-mono">{score.toLocaleString()}</div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-slate-800 border border-slate-700 p-4">
        <div className="text-[10px] text-slate-400 uppercase tracking-widest mb-1 font-bold">Lvl</div>
        <div className="text-lg font-black text-slate-50 font-mono">{level}</div>
      </div>
      <div className="bg-slate-800 border border-slate-700 p-4">
        <div className="text-[10px] text-slate-400 uppercase tracking-widest mb-1 font-bold">Lines</div>
        <div className="text-lg font-black text-slate-50 font-mono">{lines}</div>
      </div>
    </div>
  </div>
);

const NextPiecePreview = ({ nextPieces }: { nextPieces: any[] }) => (
  <div className="bg-slate-800 border border-slate-700 p-4 w-40">
    <div className="text-[10px] text-slate-400 uppercase tracking-widest mb-3 font-bold">Up Next</div>
    <div className="space-y-6">
      {nextPieces.map((piece, idx) => (
        <div key={idx} className={`flex items-center justify-center ${idx === 0 ? 'h-20' : 'h-12 opacity-40'}`}>
          <div className="grid grid-cols-4 gap-0.5 scale-75 origin-center">
            {piece.shape.map((row: number[], r: number) => 
              row.map((cell: number, c: number) => (
                <div key={`${r}-${c}`} className={`w-4 h-4 ${cell ? piece.color : 'bg-transparent'}`} />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const GameOverScreen = ({ score, onRestart }: { score: number; onRestart: () => void }) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 border-2 border-slate-800"
  >
    <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-6 border border-red-500/40">
      <RefreshCcw className="w-8 h-8" />
    </div>
    <h2 className="text-4xl font-black text-slate-50 uppercase tracking-tighter mb-2">Systems Failure</h2>
    <p className="text-slate-400 text-sm uppercase tracking-widest mb-8">Structural integrity lost</p>
    
    <div className="bg-slate-900 border border-slate-800 p-6 w-full mb-8">
      <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Final Data Accumulation</div>
      <div className="text-3xl font-black text-sky-400 font-mono">{score.toLocaleString()}</div>
    </div>

    <button 
      onClick={onRestart}
      className="px-10 py-4 bg-sky-400 text-slate-950 font-black uppercase tracking-widest text-xs hover:bg-sky-300 transition-all border border-sky-400"
    >
      Reboot Engine
    </button>
  </motion.div>
);

// --- Main Game Component ---

interface TetrisGameProps {
  onBack?: () => void;
}

export default function TetrisGame({ onBack }: TetrisGameProps) {
  const { board, pos, currentPiece, nextPieces, ghostY, score, level, lines, isGameOver, isPaused, dispatch } = useTetris();
  const [isMusicOn, setIsMusicOn] = React.useState(false);

  React.useEffect(() => {
    if (isMusicOn && !isGameOver && !isPaused) {
      soundService.startMusic();
    } else {
      soundService.stopMusic();
    }
    return () => soundService.stopMusic();
  }, [isMusicOn, isGameOver, isPaused]);

  // Helper to get piece at coordinate
  const getRenderedCell = (r: number, c: number) => {
    // Current piece
    const pieceR = r - pos.y;
    const pieceC = c - pos.x;
    if (pieceR >= 0 && pieceR < currentPiece.shape.length && pieceC >= 0 && pieceC < currentPiece.shape[0].length) {
      if (currentPiece.shape[pieceR][pieceC]) return { type: currentPiece.type, isActive: true };
    }

    // Ghost piece
    const ghostPieceR = r - ghostY;
    if (ghostPieceR >= 0 && ghostPieceR < currentPiece.shape.length && pieceC >= 0 && pieceC < currentPiece.shape[0].length) {
      if (currentPiece.shape[ghostPieceR][pieceC]) return { type: currentPiece.type, isGhost: true };
    }

    // Board piece
    if (board[r][c]) return { type: board[r][c] as TetrominoType };

    return null;
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 flex flex-col items-center">
      <div className="w-full flex items-center justify-between mb-8 max-w-[600px]">
        <div>
          <h2 className="text-3xl font-black text-slate-50 uppercase tracking-tighter flex items-center gap-3">
            Tetris
            <span className="px-3 py-1 bg-sky-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-widest">v2.0</span>
          </h2>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Spatial Optimization Grid</p>
        </div>
        <div className="flex items-center gap-3">
           <button 
            onClick={() => setIsMusicOn(!isMusicOn)}
            className={`p-3 bg-slate-800 border transition-all ${isMusicOn ? 'text-sky-400 border-sky-400/50' : 'text-slate-400 border-slate-700'}`}
            title="Toggle Music"
          >
            {isMusicOn ? <Music className="w-5 h-5" /> : <Music2 className="w-5 h-5 opacity-40" />}
          </button>
           <button 
            onClick={() => dispatch({ type: 'PAUSE' })}
            className="p-3 bg-slate-800 text-slate-400 hover:text-sky-400 border border-slate-700 hover:border-sky-400/50 transition-all"
          >
            {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </button>
          {onBack && (
            <button 
              onClick={onBack}
              className="p-3 bg-slate-800 text-slate-400 hover:text-slate-100 border border-slate-700 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start justify-center">
        {/* Main Board */}
        <div className="relative border-4 border-slate-800 bg-slate-950 p-1 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
          <div className="grid grid-cols-10 gap-0">
            {Array.from({ length: ROWS }).map((_, r) => (
              Array.from({ length: COLS }).map((_, c) => {
                const cell = getRenderedCell(r, c);
                return <Cell key={`${r}-${c}`} type={cell?.type || null} isGhost={cell?.isGhost} isActive={cell?.isActive} />;
              })
            ))}
          </div>

          <AnimatePresence>
            {isGameOver && <GameOverScreen score={score} onRestart={() => dispatch({ type: 'RESTART' })} />}
            {isPaused && !isGameOver && (
              <div className="absolute inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] flex items-center justify-center">
                <div className="px-8 py-3 bg-sky-400 text-slate-950 text-sm font-black uppercase tracking-[0.3em]">Halt Signal</div>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
          <NextPiecePreview nextPieces={nextPieces} />
          <ScorePanel score={score} level={level} lines={lines} />
          
          <div className="bg-slate-900/50 border border-slate-800 p-6 max-w-40">
             <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 font-bold">Protocol</div>
             <div className="space-y-3 text-[10px] text-slate-400 leading-tight">
               <p><span className="text-slate-200">ARROWS</span> : NAVIGATE</p>
               <p><span className="text-slate-200">UP / W</span> : ROTATE</p>
               <p><span className="text-slate-200">SPACE</span> : HARD DROP</p>
               <p><span className="text-slate-200">P</span> : PAUSE</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
