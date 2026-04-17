/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import TetrisGame from './components/Tetris/TetrisGame';

export default function App() {
  return (
    <div className="min-h-screen bg-[#1a1a2e] text-slate-100 font-sans selection:bg-sky-500/30">
      <main className="max-w-[1200px] mx-auto px-10">
        <TetrisGame />
      </main>
    </div>
  );
}

