
import React from 'react';

interface GameOverProps {
    score: number;
    onRestart: () => void;
}

const GameOver: React.FC<GameOverProps> = ({ score, onRestart }) => {
    return (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-slate-800/50 border border-red-500/50 rounded-xl shadow-lg shadow-black/50 animate-fade-in mt-16">
            <h2 className="text-5xl font-bold text-red-500">GAME OVER</h2>
            <p className="text-slate-300 mt-4 text-lg">Your gambling run has ended after {score} spins.</p>
            <p className="text-slate-400 mt-2">The house always wins... or does it? Try again.</p>
            <button 
                onClick={onRestart}
                className="mt-8 text-xl font-bold p-4 rounded-lg bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-500 hover:to-teal-500 text-white shadow-lg shadow-green-500/20 transition-all duration-300 ease-in-out transform hover:scale-105"
            >
                Play Again
            </button>
        </div>
    );
};

export default GameOver;
