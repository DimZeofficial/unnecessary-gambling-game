import React from 'react';
import { GameMode } from '../types';

interface GameModeSwitcherProps {
  mode: GameMode;
  setMode: (mode: GameMode) => void;
}

const GameModeSwitcher: React.FC<GameModeSwitcherProps> = ({ mode, setMode }) => {
  const baseClasses = "px-4 py-2 rounded-md font-bold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-purple-500 w-1/3 text-center text-sm sm:text-base";
  const activeClasses = "bg-purple-600 text-white shadow-lg";
  const inactiveClasses = "bg-slate-700/50 text-slate-300 hover:bg-slate-700";

  return (
    <div className="flex items-center justify-center p-1 bg-slate-800/50 rounded-lg space-x-2 my-6 w-full max-w-sm sm:max-w-md">
      <button 
        onClick={() => setMode('roller')}
        className={`${baseClasses} ${mode === 'roller' ? activeClasses : inactiveClasses}`}
        aria-pressed={mode === 'roller'}
      >
        High Roller
      </button>
      <button 
        onClick={() => setMode('wheel')}
        className={`${baseClasses} ${mode === 'wheel' ? activeClasses : inactiveClasses}`}
        aria-pressed={mode === 'wheel'}
      >
        Spin Wheel
      </button>
      <button 
        onClick={() => setMode('mines')}
        className={`${baseClasses} ${mode === 'mines' ? activeClasses : inactiveClasses}`}
        aria-pressed={mode === 'mines'}
      >
        Mines
      </button>
    </div>
  );
};

export default GameModeSwitcher;