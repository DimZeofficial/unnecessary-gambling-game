import React from 'react';
import { GameEvent, AppStatus } from '../types';
import { Trophy, ChevronsDown, Sparkles, ThumbsUp, Bomb, Loader } from 'lucide-react';

interface EventLogProps {
  log: GameEvent[];
  status: AppStatus;
}

const IconMap: { [key in GameEvent['type']]: { component: React.ElementType, className: string } } = {
  win: { component: ThumbsUp, className: 'text-green-500' },
  loss: { component: ChevronsDown, className: 'text-red-500' },
  jackpot: { component: Trophy, className: 'text-yellow-500' },
  disaster: { component: Bomb, className: 'text-orange-500' },
  special: { component: Sparkles, className: 'text-purple-500' },
};

const EventLog: React.FC<EventLogProps> = ({ log, status }) => {
  return (
    <div className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 h-full shadow-2xl shadow-black/50">
      <h2 className="text-xl font-bold text-slate-300 mb-4 border-b border-slate-700 pb-2 uppercase">History</h2>
      <div className="space-y-3 pr-2 overflow-y-auto max-h-[450px]">
        {status === AppStatus.LOADING || status === AppStatus.ANIMATING ? (
            <div className="flex flex-col items-center justify-center h-24 text-slate-400 gap-2">
                <Loader className="animate-spin" />
                <span>Spinning...</span>
            </div>
        ) : log.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-4">Your game history will be recorded here.</p>
        ) : (
          log.map((event, index) => {
            const IconInfo = IconMap[event.type];
            const Icon = IconInfo ? IconInfo.component : null;
            return (
              <div key={event.id || index} className="flex items-start gap-3 text-sm p-2 bg-slate-900/30 rounded-md border-l-2 border-slate-600 animate-fade-in">
                <div className="mt-1">
                  {Icon && <Icon className={IconInfo.className} size={16} />}
                </div>
                <div>
                  <p className="font-bold text-slate-200">{event.title}</p>
                  <p className="text-slate-400">{event.description}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default EventLog;