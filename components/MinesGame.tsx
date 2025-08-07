import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Gem, Bomb, Zap } from 'lucide-react';

interface Cell {
  isMine: boolean;
  revealed: boolean;
}

interface MinesGameProps {
  credits: number;
  onGameStart: (bet: number) => void;
  onGameEnd: (result: {
    win: boolean;
    payout: number;
    bet: number;
    gemsFound: number;
    multiplier: number;
  }) => void;
}

const BOARD_SIZE = 25;
const HOUSE_EDGE = 0.95; // We take a 5% cut to ensure the house wins long-term

const generateBoard = (mineCount: number): Cell[] => {
  const board: Cell[] = Array(BOARD_SIZE).fill(null).map(() => ({ isMine: false, revealed: false }));
  let minesPlaced = 0;
  while (minesPlaced < mineCount) {
    const index = Math.floor(Math.random() * BOARD_SIZE);
    if (!board[index].isMine) {
      board[index].isMine = true;
      minesPlaced++;
    }
  }
  return board;
};

const MinesGame: React.FC<MinesGameProps> = ({ credits, onGameStart, onGameEnd }) => {
    const [bet, setBet] = useState(100);
    const [mineCount, setMineCount] = useState(5);
    const [board, setBoard] = useState<Cell[]>([]);
    const [status, setStatus] = useState<'setup' | 'playing' | 'busted'>('setup');
    const [gemsFound, setGemsFound] = useState(0);

    // Credit animation state
    const [displayCredits, setDisplayCredits] = useState(credits);
    const [creditChangeClass, setCreditChangeClass] = useState('text-white');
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
                prevCreditsRef.current = credits;
                setTimeout(() => setCreditChangeClass('text-white'), 500);
            }
        };
        animationFrameRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
            prevCreditsRef.current = credits;
        };
    }, [credits]);

    const isPlaying = status === 'playing';
    const isBusted = status === 'busted';
    const isSetup = status === 'setup';

    const { currentMultiplier, nextMultiplier } = useMemo(() => {
        const calculateMultiplier = (count: number) => {
            if (mineCount >= BOARD_SIZE) return 0;
            const probabilityOfWin = (BOARD_SIZE - mineCount) / BOARD_SIZE;
            return HOUSE_EDGE / Math.pow(probabilityOfWin, count);
        };
        return {
            currentMultiplier: gemsFound > 0 ? calculateMultiplier(gemsFound) : 1,
            nextMultiplier: calculateMultiplier(gemsFound + 1),
        };
    }, [gemsFound, mineCount]);
    
    useEffect(() => {
      // If bet is higher than credits, clamp it down.
      if (bet > credits && isSetup) {
        setBet(credits > 0 ? credits : 100);
      }
    }, [credits, bet, isSetup]);

    const handleStart = () => {
        if (bet <= 0 || bet > credits) return;
        onGameStart(bet);
        setBoard(generateBoard(mineCount));
        setGemsFound(0);
        setStatus('playing');
    };

    const handleCashOut = () => {
        if (gemsFound === 0) return;
        const payout = bet * currentMultiplier;
        onGameEnd({ win: true, payout, bet, gemsFound, multiplier: currentMultiplier });
        setStatus('setup');
    };

    const handleCellClick = (index: number) => {
        if (!isPlaying || board[index].revealed) return;

        const cell = board[index];
        const newBoard = [...board];
        newBoard[index] = { ...cell, revealed: true };
        
        if (cell.isMine) {
            onGameEnd({ win: false, payout: 0, bet, gemsFound, multiplier: 0 });
            setStatus('busted');
            // Reveal all mines
            setBoard(newBoard.map(c => c.isMine ? { ...c, revealed: true } : c));
        } else {
            setGemsFound(prev => prev + 1);
            setBoard(newBoard);
        }
    };
    
    const handleBetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseInt(e.target.value, 10);
        setBet(isNaN(value) ? 0 : value);
    };
    
    const handleMineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseInt(e.target.value, 10);
        setMineCount(value);
    };

    return (
        <div className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 space-y-6 shadow-2xl shadow-black/50 animate-fade-in">
             {/* Credits Display */}
            <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                <span className="text-slate-400 font-semibold">CREDITS</span>
                <span className={`text-3xl font-bold transition-colors duration-300 ${creditChangeClass}`}>{Math.round(displayCredits).toLocaleString()}</span>
            </div>

            {/* Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-disabled={!isSetup}>
                <div>
                    <label htmlFor="bet-amount-mines" className="block text-slate-400 font-semibold mb-2">Bet Amount</label>
                    <input 
                        id="bet-amount-mines"
                        type="number"
                        value={bet}
                        onChange={handleBetChange}
                        className="w-full bg-slate-900/70 border border-slate-600 rounded-md p-3 text-white font-bold text-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none disabled:opacity-50"
                        disabled={!isSetup}
                        max={credits}
                        min="1"
                    />
                </div>
                <div>
                    <label htmlFor="mine-count" className="block text-slate-400 font-semibold mb-2">Mines ({mineCount})</label>
                    <input
                        id="mine-count"
                        type="range"
                        min="3"
                        max="24"
                        value={mineCount}
                        onChange={handleMineChange}
                        className="w-full h-3 bg-slate-700 rounded-lg appearance-none cursor-pointer range-lg disabled:opacity-50"
                        disabled={!isSetup}
                    />
                </div>
            </div>

            {/* Action Buttons & Info */}
            <div className="flex flex-col sm:flex-row gap-4 items-center">
                {isSetup && <button onClick={handleStart} disabled={bet <= 0 || bet > credits} className="w-full sm:w-auto flex-grow text-xl font-bold p-4 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/20 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none">Start Game</button>}
                {isBusted && <button onClick={() => setStatus('setup')} className="w-full sm:w-auto flex-grow text-xl font-bold p-4 rounded-lg bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600 text-white shadow-lg transition-all duration-300 ease-in-out">Play Again</button>}
                {isPlaying && <button onClick={handleCashOut} disabled={gemsFound === 0} className="w-full sm:w-auto flex-grow text-xl font-bold p-4 rounded-lg bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-500 hover:to-teal-500 text-white shadow-lg shadow-green-500/20 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none">Cash Out</button>}
                
                <div className="flex-shrink-0 bg-slate-900/50 p-3 rounded-md text-center">
                    <div className="text-xs text-slate-400 uppercase">
                        {isPlaying ? "Current Multiplier" : "Next Gem Multiplier"}
                    </div>
                    <div className="text-2xl font-bold text-yellow-400">
                        {isPlaying && gemsFound > 0 ? currentMultiplier.toFixed(2) : nextMultiplier.toFixed(2)}x
                    </div>
                </div>
            </div>
            
            {/* Board */}
            <div className={`grid grid-cols-5 gap-2 aspect-square rounded-lg p-2 ${isBusted ? 'bg-red-900/20' : 'bg-slate-900/30'}`}>
                {(isSetup ? Array(BOARD_SIZE).fill({ revealed: false, isMine: false }) : board).map((cell, index) => (
                    <button 
                        key={index}
                        onClick={() => handleCellClick(index)}
                        disabled={!isPlaying || cell.revealed}
                        className={`aspect-square rounded-md flex items-center justify-center transition-all duration-300
                            ${cell.revealed ? 'bg-slate-700/50' : `bg-slate-800 hover:bg-slate-700 ${isPlaying ? 'cursor-pointer' : 'cursor-default'}`}
                            ${isBusted && cell.isMine ? 'bg-red-500/40' : ''}
                        `}
                        aria-label={`Cell ${index + 1}`}
                    >
                        {cell.revealed && (cell.isMine ? <Bomb className="w-8 h-8 text-red-400" /> : <Gem className="w-8 h-8 text-green-400" />)}
                        {!cell.revealed && isSetup && <Zap className="w-8 h-8 text-slate-600"/>}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default MinesGame;
