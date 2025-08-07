import React, { useEffect, useState, useRef } from 'react';
import { GameState, AppStatus, GameEvent } from '../types';
import { AlertTriangle } from 'lucide-react';
import Wheel from './Wheel';

interface WheelGameProps {
  gameState: GameState & { pendingEvent?: GameEvent | null; pendingCredits?: number | null };
  setGameState: React.Dispatch<React.SetStateAction<GameState & { pendingEvent?: GameEvent | null; pendingCredits?: number | null }>>;
  onSpin: () => void;
  status: AppStatus;
  error: string | null;
  setError: (error: string | null) => void;
  onAnimationEnd: () => void;
}

const LastEventDisplay: React.FC<{ event: GameState['lastEvent'] }> = ({ event }) => {
  if (!event) return null;

  const { creditChange } = event;
  const isPositive = creditChange !== undefined && creditChange > 0;
  const isNegative = creditChange !== undefined && creditChange < 0;
  
  const changeColor = isPositive ? 'text-green-400' : isNegative ? 'text-red-400' : 'text-slate-300';
  const sign = isPositive ? '+' : '';


  return (
    <div className="min-h-[9rem] bg-slate-800/50 rounded-lg p-4 flex flex-col items-center justify-center animate-fade-in border border-slate-700 text-center space-y-1">
      {/* Only show credit change after animation is complete (when lastEvent is set) */}
      {creditChange !== undefined && status !== AppStatus.ANIMATING && (
        <p className={`text-4xl font-black ${changeColor} drop-shadow-lg`}>
          {sign}{creditChange.toLocaleString()}
        </p>
      )}
      <h3 className={`font-bold text-xl text-white`}>{event.title}</h3>
      <p className="text-slate-300 text-sm">{event.description}</p>
    </div>
  );
}

const WheelGame: React.FC<WheelGameProps> = ({ gameState, setGameState, onSpin, status, error, setError, onAnimationEnd }) => {
  const { credits, betAmount, lastEvent, pendingCredits } = gameState;
  const [displayCredits, setDisplayCredits] = useState(credits);
  const [creditChangeClass, setCreditChangeClass] = useState('text-white');
  const prevCreditsRef = useRef(credits);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    // For wheel: animate to pendingCredits if animating, else to credits
    const targetCredits = status === AppStatus.ANIMATING && typeof pendingCredits === 'number' ? pendingCredits : credits;
    const startCredits = prevCreditsRef.current;
    if (startCredits === targetCredits) return;

    setCreditChangeClass(targetCredits > startCredits ? 'text-green-400' : 'text-red-400');

    const duration = 500;
    let startTime: number | null = null;
    const animate = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        setDisplayCredits(Math.round(startCredits + (targetCredits - startCredits) * progress));
        if (progress < 1) {
            animationFrameRef.current = requestAnimationFrame(animate);
        } else {
            prevCreditsRef.current = targetCredits;
            setTimeout(() => setCreditChangeClass('text-white'), 500);
        }
    };
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
        if(animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        prevCreditsRef.current = targetCredits;
    };
  }, [credits, pendingCredits, status]);
  
  const handleBetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const value = parseInt(e.target.value, 10);
    setGameState(prev => ({...prev, betAmount: isNaN(value) ? 0 : value}));
  };

  const setBet = (amount: number) => {
    setError(null);
    setGameState(prev => ({ ...prev, betAmount: Math.max(0, Math.min(prev.credits, amount)) }));
  };

  const isValidBet = betAmount > 0 && betAmount <= credits;
  const isSpinning = status === AppStatus.LOADING || status === AppStatus.ANIMATING;

  return (
    <div className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 space-y-6 shadow-2xl shadow-black/50">
      
      <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-lg border border-slate-700">
        <span className="text-slate-400 font-semibold">CREDITS</span>
        <span className={`text-3xl font-bold transition-colors duration-300 ${creditChangeClass}`}>{Math.round(displayCredits).toLocaleString()}</span>
      </div>
      
      <Wheel
  status={status}
  event={status === AppStatus.ANIMATING ? (gameState.pendingEvent ?? null) : (lastEvent ?? null)}
  onAnimationEnd={onAnimationEnd}
/>

      {status === AppStatus.READY && lastEvent && <LastEventDisplay key={lastEvent?.id ? `evt-${lastEvent.id}`: 'no-event'} event={lastEvent} />}
      
      <div className="space-y-4">
        <label className="block text-slate-400 font-semibold mb-2" htmlFor="bet-amount-wheel">Bet Amount</label>
        <div className="flex gap-2">
            <input 
                id="bet-amount-wheel"
                type="number" 
                value={betAmount} 
                onChange={handleBetChange}
                className="w-full bg-slate-900/70 border border-slate-600 rounded-md p-3 text-white font-bold text-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
                disabled={isSpinning}
            />
            <button onClick={() => setBet(Math.round(credits / 4))} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={isSpinning}>25%</button>
            <button onClick={() => setBet(Math.round(credits / 2))} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={isSpinning}>50%</button>
            <button onClick={() => setBet(credits)} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={isSpinning}>MAX</button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-md flex items-center gap-2">
          <AlertTriangle size={20}/>
          <span>{error}</span>
        </div>
      )}

      <button 
        onClick={onSpin}
        disabled={!isValidBet || isSpinning}
        className="w-full text-2xl font-bold p-4 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/20 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
      >
        {isSpinning ? 'SPINNING...' : 'SPIN THE WHEEL'}
      </button>
    </div>
  );
};

export default WheelGame;