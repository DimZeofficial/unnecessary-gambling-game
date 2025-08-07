import React, { useState, useCallback, useEffect } from 'react';
import { GameEvent, GameState, AppStatus, GameMode } from './types';
import { generateGameEvent, reinitializeDeck } from './services/geminiService';
import Header from './components/Header';
import GameUI from './components/GameUI';
import EventLog from './components/EventLog';
import GameOver from './components/GameOver';
import GameModeSwitcher from './components/GameModeSwitcher';
import MinesGame from './components/MinesGame';
import WheelGame from './components/WheelGame';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState & { pendingEvent?: GameEvent | null; pendingCredits?: number | null }>({
    credits: 1000,
    betAmount: 100,
    gameLog: [],
    lastEvent: null,
    specialEffect: null,
    spinCount: 0,
    pendingEvent: null,
    pendingCredits: null,
  });
  const [status, setStatus] = useState<AppStatus>(AppStatus.READY);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<GameMode>('roller');

  const handleRestart = () => {
    reinitializeDeck(); // Reset the event deck for a new random session
    setGameState({
      credits: 1000,
      betAmount: 100,
      gameLog: [],
      lastEvent: null,
      specialEffect: null,
      spinCount: 0,
    });
    setMode('roller');
    setStatus(AppStatus.READY);
    setError(null);
  };

  useEffect(() => {
    if (gameState.credits <= 0 && status !== AppStatus.GAME_OVER) {
      setStatus(AppStatus.GAME_OVER);
    }
  }, [gameState.credits, status]);

  const applyEvent = useCallback((event: GameEvent, currentCredits: number, currentBet: number) => {
    let newCredits = currentCredits;
    const { outcome } = event;
    let newDescription = event.description;

    // Apply multiplier
    if (typeof outcome.multiplier === 'number') {
      newCredits += currentBet * outcome.multiplier;
    }
    // Apply flat amount
    if (typeof outcome.flat === 'number') {
      newCredits += outcome.flat;
    }
    // Apply percentage change
    if (typeof outcome.percentage === 'number') {
      newCredits += newCredits * outcome.percentage;
    }
    
    // Inverse universe effect renamed to market reversal
    if(gameState.specialEffect?.type.startsWith('market_reversal')){
        const diff = newCredits - currentCredits;
        newCredits = currentCredits - diff;
        newDescription = `[REVERSED] ${event.description}`;
    }
    
    return { 
      credits: Math.max(0, Math.round(newCredits)), // Ensure credits don't go below zero
      description: newDescription
    };
  }, [gameState.specialEffect]);


  const handleSpin = async () => {
    if (gameState.betAmount > gameState.credits || gameState.betAmount <= 0) {
      setError("Invalid bet amount.");
      return;
    }
    setStatus(AppStatus.LOADING);
    setError(null);

    const creditsBeforeSpin = gameState.credits - gameState.betAmount;

    // For 'wheel', do not update credits until animation ends. For others, update immediately.
    if (mode === 'wheel') {
      setGameState((prev: GameState) => ({ ...prev, lastEvent: null }));
    } else {
      setGameState((prev: GameState) => ({ ...prev, credits: creditsBeforeSpin, lastEvent: null }));
    }

    try {
      const event = await generateGameEvent(creditsBeforeSpin, gameState.betAmount);
      const { credits: newCredits, description: finalDescription } = applyEvent(event, creditsBeforeSpin, gameState.betAmount);
      const creditChange = newCredits - creditsBeforeSpin;
      const finalEvent: GameEvent = { ...event, description: finalDescription, id: Date.now(), creditChange };

      if (mode === 'wheel') {
        // Store pending event and credits, apply after animation
        setGameState((prev: GameState) => ({
          ...prev,
          pendingEvent: finalEvent,
          pendingCredits: newCredits,
          credits: creditsBeforeSpin,
        }));
        setStatus(AppStatus.ANIMATING);
      } else {
        setGameState((prev: GameState) => {
          const newLog = [finalEvent, ...prev.gameLog].slice(0, 10);
          let newSpecialEffect = prev.specialEffect;
          if (newSpecialEffect) {
              newSpecialEffect.duration -= 1;
              if (newSpecialEffect.duration <= 0) {
                  newSpecialEffect = null;
              }
          }
          if(event.outcome.effect && event.outcome.effect !== 'none'){
              const [type, duration] = event.outcome.effect.split('_');
              newSpecialEffect = { type, duration: parseInt(duration, 10) };
          }

          return {
            ...prev,
            credits: newCredits,
            lastEvent: finalEvent,
            gameLog: newLog,
            specialEffect: newSpecialEffect,
            spinCount: prev.spinCount + 1,
          };
        });
        setStatus(AppStatus.READY);
      }
    } catch (e) {
      console.error(e);
      setError("A server glitch occurred. Your bet has been refunded. Please try again.");
      // Refund bet on error
      setGameState((prev: GameState) => ({ ...prev, credits: prev.credits + prev.betAmount }));
      setStatus(AppStatus.ERROR);
    }
  };

  const handleMinesEnd = useCallback(({ win, payout, bet, gemsFound, multiplier }: { win: boolean; payout: number; bet: number; gemsFound: number; multiplier: number; }) => {
    const creditChange = payout - bet;
    const newCredits = gameState.credits + creditChange;

    const event: GameEvent = {
        id: Date.now(),
        title: win ? 'Mines Victory' : 'Mine Busted',
        description: win 
            ? `Cashed out ${Math.round(payout).toLocaleString()} from a ${bet.toLocaleString()} bet (${gemsFound} gems at ${multiplier.toFixed(2)}x).` 
            : `Hit a mine and lost ${bet.toLocaleString()} credits.`,
        type: win ? 'win' : 'loss',
        outcome: { flat: creditChange },
        creditChange,
    };

    setGameState((prev: GameState) => ({
        ...prev,
        credits: Math.round(newCredits),
        gameLog: [event, ...prev.gameLog].slice(0, 10),
        lastEvent: event,
    }));
  }, [gameState.credits]);

  const handleModeChange = (newMode: GameMode) => {
    if (mode !== newMode) {
      // Clear last event to prevent showing stale messages from the other game mode
      setGameState((prev: GameState) => ({
        ...prev,
        lastEvent: null
      }));
      setMode(newMode);
    }
  };

  const handleAnimationEnd = () => {
    // If there is a pending event and credits, apply them now
    if (mode === 'wheel' && gameState.pendingEvent && typeof gameState.pendingCredits === 'number') {
      setGameState((prev: GameState & { pendingEvent?: GameEvent | null; pendingCredits?: number | null }) => {
        const finalEvent = prev.pendingEvent!;
        const newCredits = prev.pendingCredits!;
        const newLog = [finalEvent, ...prev.gameLog].slice(0, 10);
        let newSpecialEffect = prev.specialEffect;
        if (newSpecialEffect) {
            newSpecialEffect.duration -= 1;
            if (newSpecialEffect.duration <= 0) {
                newSpecialEffect = null;
            }
        }
        if(finalEvent.outcome.effect && finalEvent.outcome.effect !== 'none'){
            const [type, duration] = finalEvent.outcome.effect.split('_');
            newSpecialEffect = { type, duration: parseInt(duration, 10) };
        }
        return {
          ...prev,
          credits: newCredits,
          lastEvent: finalEvent,
          gameLog: newLog,
          specialEffect: newSpecialEffect,
          spinCount: prev.spinCount + 1,
          pendingEvent: null,
          pendingCredits: null,
        };
      });
    }
    setStatus(AppStatus.READY);
  };

  return (
    <div className="bg-slate-900 min-h-screen text-white flex flex-col items-center p-4 selection:bg-purple-500 selection:text-white">
      <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/casino/2000/1200')] bg-cover bg-center opacity-10"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-transparent to-slate-900"></div>
      
      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center">
        <Header />
        
        {status === AppStatus.GAME_OVER ? (
          <GameOver score={gameState.gameLog.length} onRestart={handleRestart} />
        ) : (
          <>
            <GameModeSwitcher mode={mode} setMode={handleModeChange} />
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-8 mt-4">
              <div className="md:col-span-2">
                {mode === 'roller' && (
                  <GameUI 
                    gameState={gameState} 
                    setGameState={setGameState}
                    onSpin={handleSpin} 
                    status={status}
                    error={error}
                    setError={setError}
                  />
                )}
                 {mode === 'mines' && (
                  <MinesGame
                    credits={gameState.credits}
                    onGameStart={(bet) => setGameState((prev: GameState) => ({ ...prev, credits: prev.credits - bet }))}
                    onGameEnd={handleMinesEnd}
                  />
                )}
                {mode === 'wheel' && (
                  <WheelGame 
                    gameState={gameState} 
                    setGameState={setGameState}
                    onSpin={handleSpin} 
                    status={status}
                    error={error}
                    setError={setError}
                    onAnimationEnd={handleAnimationEnd}
                  />
                )}
              </div>
              <div className="md:col-span-1">
                <EventLog log={gameState.gameLog} status={status} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default App;