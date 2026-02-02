import React, { useState } from 'react';
import { Badge, LeaderboardEntry } from '../types';
import { Trophy, Medal, Crown, Star, Award, TrendingUp } from 'lucide-react';

interface GamificationBoardProps {
  points: number;
  level: string;
  nextLevelProgress: number;
  badges: Badge[];
  leaderboard: LeaderboardEntry[];
}

const GamificationBoard: React.FC<GamificationBoardProps> = ({ 
  points, 
  level, 
  nextLevelProgress, 
  badges, 
  leaderboard 
}) => {
  const [activeTab, setActiveTab] = useState<'status' | 'leaderboard'>('status');

  return (
    <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-sm border border-slate-100 overflow-hidden h-full flex flex-col">
      {/* Header Tabs */}
      <div className="flex border-b border-slate-100">
        <button 
          onClick={() => setActiveTab('status')}
          className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${activeTab === 'status' ? 'bg-brand-50 text-brand-600 border-b-2 border-brand-500' : 'text-slate-500 hover:bg-slate-50'}`}
        >
          <Award size={16} />
          My Status
        </button>
        <button 
          onClick={() => setActiveTab('leaderboard')}
          className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${activeTab === 'leaderboard' ? 'bg-brand-50 text-brand-600 border-b-2 border-brand-500' : 'text-slate-500 hover:bg-slate-50'}`}
        >
          <Trophy size={16} />
          Leaderboard
        </button>
      </div>

      <div className="p-5 flex-1 overflow-y-auto">
        {activeTab === 'status' ? (
          <div className="space-y-6">
            {/* Level Progress */}
            <div className="text-center">
              <div className="inline-block p-3 bg-gradient-to-br from-amber-100 to-amber-200 rounded-full mb-2 shadow-sm border border-amber-300">
                <Crown size={32} className="text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">{level}</h3>
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wide">{points} Travel Points</p>
              
              <div className="mt-3 relative h-3 bg-slate-100 rounded-full overflow-hidden w-full max-w-[200px] mx-auto border border-slate-200">
                <div 
                  className="absolute top-0 left-0 h-full bg-brand-500 transition-all duration-1000 ease-out rounded-full"
                  style={{ width: `${nextLevelProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">{nextLevelProgress}% to next level</p>
            </div>

            {/* Badges Grid */}
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-1">
                <Medal size={12} /> Achievements
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {badges.map((badge) => (
                  <div 
                    key={badge.id} 
                    className={`flex flex-col items-center text-center p-2 rounded-xl border transition-all ${badge.unlocked ? 'bg-white border-slate-100 shadow-sm opacity-100' : 'bg-slate-50 border-transparent opacity-50 grayscale'}`}
                  >
                    <div className={`text-2xl mb-1 ${badge.unlocked ? 'animate-bounce-short' : ''}`}>
                      {badge.icon}
                    </div>
                    <span className="text-[10px] font-bold text-slate-700 leading-tight">{badge.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((entry, index) => (
              <div 
                key={entry.id} 
                className={`flex items-center gap-3 p-3 rounded-xl border ${entry.isCurrentUser ? 'bg-brand-50 border-brand-200' : 'bg-white border-slate-100'}`}
              >
                <div className={`w-6 h-6 flex items-center justify-center font-bold text-xs rounded-full ${
                  index === 0 ? 'bg-yellow-100 text-yellow-700' : 
                  index === 1 ? 'bg-slate-200 text-slate-700' :
                  index === 2 ? 'bg-orange-100 text-orange-700' : 'text-slate-400'
                }`}>
                  {index + 1}
                </div>
                
                <img src={entry.avatar} alt={entry.name} className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-semibold truncate ${entry.isCurrentUser ? 'text-brand-700' : 'text-slate-700'}`}>
                    {entry.name} {entry.isCurrentUser && '(You)'}
                  </h4>
                  <div className="flex items-center gap-1 text-[10px] text-slate-500">
                     <TrendingUp size={10} />
                     {entry.points} pts
                  </div>
                </div>

                {index < 3 && <Trophy size={14} className={
                  index === 0 ? 'text-yellow-500' : 
                  index === 1 ? 'text-slate-400' : 
                  'text-orange-400'
                } />}
              </div>
            ))}
            <div className="text-center pt-2 text-[10px] text-slate-400">
              Top travelers this month
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GamificationBoard;