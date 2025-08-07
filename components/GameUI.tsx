import React, { useEffect, useState, useRef } from 'react';
import { GameState, AppStatus, GameEvent } from '../types';
import { Trophy, AlertTriangle, Sparkles, Bomb, ChevronsDown, ThumbsUp } from 'lucide-react';

interface GameUIProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onSpin: () => void;
  status: AppStatus;
  error: string | null;
  setError: (error: string | null) => void;
}

const LastEventDisplay: React.FC<{ event: GameState['lastEvent'] }> = ({ event }) => {
  if (!event) return (
    <div className="h-48 flex items-center justify-center text-slate-500">
      <p>Place your bet to start...</p>
    </div>
  );

  const styleMap: { [key in GameEvent['type']]: { Icon: React.ElementType, color: string, shadow: string } } = {
    win: { Icon: ThumbsUp, color: 'text-green-400', shadow: 'shadow-green-500/50' },
    loss: { Icon: ChevronsDown, color: 'text-red-400', shadow: 'shadow-red-500/50' },
    jackpot: { Icon: Trophy, color: 'text-yellow-400', shadow: 'shadow-yellow-500/50' },
    disaster: { Icon: Bomb, color: 'text-orange-500', shadow: 'shadow-orange-500/50' },
    special: { Icon: Sparkles, color: 'text-purple-400', shadow: 'shadow-purple-500/50' },
  };

  const { Icon, color, shadow } = styleMap[event.type];

  return (
    <div className="h-48 bg-slate-800/50 rounded-lg p-6 flex flex-col justify-center animate-fade-in border border-slate-700">
      <div className="flex items-center gap-4">
        <div className={`flex-shrink-0 w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center ${shadow} shadow-lg`}>
          <Icon className={color} />
        </div>
        <div>
          <h3 className={`font-bold text-2xl ${color}`}>{event.title}</h3>
          <p className="text-slate-300 mt-1 text-sm">{event.description}</p>
        </div>
      </div>
    </div>
  );
}

const GameUI: React.FC<GameUIProps> = ({ gameState, setGameState, onSpin, status, error, setError }) => {
  const { credits, betAmount, lastEvent } = gameState;
  const [displayCredits, setDisplayCredits] = useState(credits);
  const [creditChangeClass, setCreditChangeClass] = useState('text-white');
  const [resultText, setResultText] = useState<string | null>(null);
  const [resultClass, setResultClass] = useState('');
  const prevCreditsRef = useRef(credits);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const startCredits = prevCreditsRef.current;
    if (startCredits === credits) return;

    setCreditChangeClass(credits > startCredits ? 'text-green-400' : 'text-red-400');

    const duration = 500;
    let startTime: number | null = null;
    const animate = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        setDisplayCredits(Math.round(startCredits + (credits - startCredits) * progress));
        if (progress < 1) {
            animationFrameRef.current = requestAnimationFrame(animate);
        } else {
            prevCreditsRef.current = credits; // update ref when done
            setTimeout(() => setCreditChangeClass('text-white'), 500);
        }
    };
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
        if(animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        prevCreditsRef.current = credits; // also update on unmount/re-run
    };
  }, [credits]);
  
  useEffect(() => {
    if (!lastEvent) return;

    let text = '';
    let aclass = '';
    switch (lastEvent.type) {
        case 'win':
            text = 'WIN!';
            aclass = 'text-green-400';
            break;
        case 'jackpot':
            text = 'JACKPOT!';
            aclass = 'text-yellow-400';
            break;
        case 'loss':
            text = 'LOSS!';
            aclass = 'text-red-400';
            break;
        case 'disaster':
            text = 'DISASTER!';
            aclass = 'text-orange-500';
            break;
        default:
            setResultText(null);
            return; 
    }
    setResultText(text);
    setResultClass(aclass);

    // No timeout needed, animation handles fade out
}, [lastEvent]);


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

  return (
    <div className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 space-y-6 shadow-2xl shadow-black/50">
      
      <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-lg border border-slate-700">
        <span className="text-slate-400 font-semibold">CREDITS</span>
        <span className={`text-3xl font-bold transition-colors duration-300 ${creditChangeClass}`}>{Math.round(displayCredits).toLocaleString()}</span>
      </div>
      
      <div className="relative">
        {resultText && (
            <div key={lastEvent?.id} className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <span className={`text-8xl font-black uppercase opacity-0 animate-pop-out ${resultClass}`} style={{textShadow: '0 0 20px black'}}>
                    {resultText}
                </span>
            </div>
        )}
        <LastEventDisplay key={lastEvent?.id ? `evt-${lastEvent.id}`: 'no-event'} event={lastEvent} />
      </div>


      <div className="space-y-4">
        <label className="block text-slate-400 font-semibold mb-2" htmlFor="bet-amount">Bet Amount</label>
        <div className="flex gap-2">
            <input 
                id="bet-amount"
                type="number" 
                value={betAmount} 
                onChange={handleBetChange}
                className="w-full bg-slate-900/70 border border-slate-600 rounded-md p-3 text-white font-bold text-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
                disabled={status === AppStatus.LOADING}
            />
            <button onClick={() => setBet(Math.round(credits / 4))} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">25%</button>
            <button onClick={() => setBet(Math.round(credits / 2))} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">50%</button>
            <button onClick={() => setBet(credits)} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-md font-semibold hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">MAX</button>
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
        disabled={!isValidBet || status === AppStatus.LOADING}
        className="w-full text-2xl font-bold p-4 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/20 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
      >
        {status === AppStatus.LOADING ? 'SPINNING...' : 'SPIN'}
      </button>
    </div>
  );
};

export default GameUI;