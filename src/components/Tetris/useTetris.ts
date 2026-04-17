/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useReducer, useCallback, useEffect, useRef } from 'react';
import { Tetromino, randomTetromino } from './tetrominoes';
import { soundService } from './soundService';

export const COLS = 10;
export const ROWS = 20;

interface GameState {
  board: (string | null)[][];
  currentPiece: Tetromino;
  pos: { x: number; y: number };
  nextPieces: Tetromino[];
  score: number;
  lines: number;
  level: number;
  isGameOver: boolean;
  isPaused: boolean;
}

type Action =
  | { type: 'MOVE_LEFT' }
  | { type: 'MOVE_RIGHT' }
  | { type: 'MOVE_DOWN' }
  | { type: 'ROTATE' }
  | { type: 'HARD_DROP' }
  | { type: 'TICK' }
  | { type: 'PAUSE' }
  | { type: 'RESTART' };

const createEmptyBoard = () =>
  Array.from({ length: ROWS }, () => Array(COLS).fill(null));

const checkCollision = (
  board: (string | null)[][],
  piece: number[][],
  pos: { x: number; y: number }
) => {
  for (let r = 0; r < piece.length; r++) {
    for (let c = 0; c < piece[r].length; c++) {
      if (piece[r][c]) {
        const nextY = pos.y + r;
        const nextX = pos.x + c;
        if (
          nextY >= ROWS ||
          nextX < 0 ||
          nextX >= COLS ||
          (nextY >= 0 && board[nextY][nextX])
        ) {
          return true;
        }
      }
    }
  }
  return false;
};

const rotatePiece = (shape: number[][]) => {
  const rotated = shape[0].map((_, index) => shape.map((col) => col[index]).reverse());
  return rotated;
};

const getGhostY = (board: (string | null)[][], piece: number[][], pos: { x: number; y: number }) => {
  let ghostY = pos.y;
  while (!checkCollision(board, piece, { x: pos.x, y: ghostY + 1 })) {
    ghostY++;
  }
  return ghostY;
};

const initialState = (): GameState => ({
  board: createEmptyBoard(),
  currentPiece: randomTetromino(),
  pos: { x: 3, y: 0 },
  nextPieces: Array.from({ length: 4 }, () => randomTetromino()),
  score: 0,
  lines: 0,
  level: 1,
  isGameOver: false,
  isPaused: false,
});

function reducer(state: GameState, action: Action): GameState {
  if (state.isGameOver && action.type !== 'RESTART') return state;
  if (state.isPaused && !['PAUSE', 'RESTART'].includes(action.type)) return state;

  switch (action.type) {
    case 'PAUSE':
      return { ...state, isPaused: !state.isPaused };

    case 'RESTART':
      return initialState();

    case 'MOVE_LEFT': {
      const newPos = { ...state.pos, x: state.pos.x - 1 };
      if (!checkCollision(state.board, state.currentPiece.shape, newPos)) {
        return { ...state, pos: newPos };
      }
      return state;
    }

    case 'MOVE_RIGHT': {
      const newPos = { ...state.pos, x: state.pos.x + 1 };
      if (!checkCollision(state.board, state.currentPiece.shape, newPos)) {
        return { ...state, pos: newPos };
      }
      return state;
    }

    case 'MOVE_DOWN': {
      const newPos = { ...state.pos, y: state.pos.y + 1 };
      if (!checkCollision(state.board, state.currentPiece.shape, newPos)) {
        return { ...state, pos: newPos };
      }
      // If hit bottom, lock piece and spawn next
      return lockPiece(state);
    }

    case 'TICK': {
      const newPos = { ...state.pos, y: state.pos.y + 1 };
      if (!checkCollision(state.board, state.currentPiece.shape, newPos)) {
        return { ...state, pos: newPos };
      }
      return lockPiece(state);
    }

    case 'ROTATE': {
      const rotatedShape = rotatePiece(state.currentPiece.shape);
      if (!checkCollision(state.board, rotatedShape, state.pos)) {
        return { ...state, currentPiece: { ...state.currentPiece, shape: rotatedShape } };
      }
      // Basic wall kick: try moving left/right if rotation fails
      const shifts = [-1, 1, -2, 2];
      for (const dx of shifts) {
        if (!checkCollision(state.board, rotatedShape, { x: state.pos.x + dx, y: state.pos.y })) {
          return { ...state, pos: { ...state.pos, x: state.pos.x + dx }, currentPiece: { ...state.currentPiece, shape: rotatedShape } };
        }
      }
      return state;
    }

    case 'HARD_DROP': {
      const ghostY = getGhostY(state.board, state.currentPiece.shape, state.pos);
      return lockPiece({ ...state, pos: { ...state.pos, y: ghostY } });
    }

    default:
      return state;
  }
}

function lockPiece(state: GameState): GameState {
  const newBoard = state.board.map((row) => [...row]);
  const { shape, type } = state.currentPiece;
  const { x, y } = state.pos;

  shape.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (cell && y + r >= 0) {
        newBoard[y + r][x + c] = type;
      }
    });
  });

  // Check lines
  let linesCleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (newBoard[r].every((cell) => cell !== null)) {
      newBoard.splice(r, 1);
      newBoard.unshift(Array(COLS).fill(null));
      linesCleared++;
      r++; // Check same line again because rows shifted down
    }
  }

  const scoreMap = [0, 100, 300, 500, 800];
  const newScore = state.score + (scoreMap[linesCleared] || 0) * state.level;
  const newLines = state.lines + linesCleared;
  const newLevel = Math.floor(newLines / 10) + 1;

  // New pieces management
  const [currentNext, ...remainingNext] = state.nextPieces;
  const newNextPieces = [...remainingNext, randomTetromino()];
  const spawnPos = { x: 3, y: 0 };
  
  if (checkCollision(newBoard, currentNext.shape, spawnPos)) {
    return { 
      ...state, 
      board: newBoard, 
      score: newScore, 
      isGameOver: true 
    };
  }

  return {
    ...state,
    board: newBoard,
    currentPiece: currentNext,
    nextPieces: newNextPieces,
    pos: spawnPos,
    score: newScore,
    lines: newLines,
    level: newLevel,
  };
}

export function useTetris() {
  const [state, dispatch] = useReducer(reducer, null, initialState);
  const tickRate = Math.max(100, 800 - (state.level - 1) * 70);

  useEffect(() => {
    if (state.isGameOver || state.isPaused) return;
    const interval = setInterval(() => {
      dispatch({ type: 'TICK' });
    }, tickRate);
    return () => clearInterval(interval);
  }, [state.isGameOver, state.isPaused, tickRate]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (state.isGameOver) return;
    
    switch (e.key.toLowerCase()) {
      case 'arrowleft':
      case 'a':
        dispatch({ type: 'MOVE_LEFT' });
        soundService.playMove();
        break;
      case 'arrowright':
      case 'd':
        dispatch({ type: 'MOVE_RIGHT' });
        soundService.playMove();
        break;
      case 'arrowdown':
      case 's':
        dispatch({ type: 'MOVE_DOWN' });
        soundService.playMove();
        break;
      case 'arrowup':
      case 'w':
        dispatch({ type: 'ROTATE' });
        soundService.playRotate();
        break;
      case ' ':
        dispatch({ type: 'HARD_DROP' });
        soundService.playDrop();
        break;
      case 'p':
        dispatch({ type: 'PAUSE' });
        break;
    }
  }, [state.isGameOver]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const prevScore = useRef(state.score);
  const prevGameOver = useRef(state.isGameOver);
  const prevPiece = useRef(state.currentPiece);

  useEffect(() => {
    if (state.score > prevScore.current) {
      soundService.playClear();
    }
    prevScore.current = state.score;
  }, [state.score]);

  useEffect(() => {
    if (state.currentPiece !== prevPiece.current && !state.isGameOver && !state.isPaused) {
      // Only play the landing sound if a piece was actually swapped (not on first load/restart as easily)
      // Actually, playLand is subtle enough that playing it on spawn is usually fine/expected in some themes,
      // but here we want it specifically for locking.
      soundService.playLand();
    }
    prevPiece.current = state.currentPiece;
  }, [state.currentPiece, state.isGameOver, state.isPaused]);

  useEffect(() => {
    if (state.isGameOver && !prevGameOver.current) {
      soundService.playGameOver();
    }
    prevGameOver.current = state.isGameOver;
  }, [state.isGameOver]);

  const ghostY = getGhostY(state.board, state.currentPiece.shape, state.pos);

  return {
    ...state,
    ghostY,
    dispatch,
  };
}
