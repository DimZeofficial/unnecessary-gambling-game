import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center my-4 md:my-8">
      <h1 className="text-4xl md:text-6xl font-black uppercase text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
        unnecessary gambling game
      </h1>
      <p className="text-slate-400 mt-2 text-sm md:text-base">99% Of Gamblers Quit Before They Win Big.</p>
    </header>
  );
};

export default Header;
