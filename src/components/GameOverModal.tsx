import React from 'react';
import { GameStats } from '../types/game';

interface GameOverModalProps {
  isVictory: boolean;
  stats: GameStats;
  onRetry: () => void;
  onChangePlane: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isVictory,
  stats,
  onRetry,
  onChangePlane,
}) => {
  const accuracy = stats.shotsFired > 0 ? Math.min(100, Math.round((stats.shotsHit / stats.shotsFired) * 100)) : 0;

  // Calculate Rank (S, A, B, C, D)
  let rank = 'C';
  let rankColor = 'text-amber-400';
  let rankDesc = '合格防空攔截員';

  if (isVictory) {
    if (stats.score >= 50000 && accuracy >= 60) {
      rank = 'S';
      rankColor = 'text-yellow-300 drop-shadow-[0_0_12px_#ffd700]';
      rankDesc = '傳奇王牌飛行指揮官 (ACE OF ACES)';
    } else if (stats.score >= 35000) {
      rank = 'A';
      rankColor = 'text-cyan-300 drop-shadow-[0_0_10px_#00f0ff]';
      rankDesc = '特等精銳重裝擊墜王';
    } else {
      rank = 'B';
      rankColor = 'text-emerald-400';
      rankDesc = '一等空戰突擊巡邏手';
    }
  } else {
    if (stats.score > 20000) {
      rank = 'B';
      rankColor = 'text-blue-400';
      rankDesc = '英勇作戰空戰殉難員';
    } else if (stats.score > 8000) {
      rank = 'C';
      rankColor = 'text-amber-400';
      rankDesc = '普通陣亡前線飛行兵';
    } else {
      rank = 'D';
      rankColor = 'text-red-400';
      rankDesc = '防空陣線潰散';
    }
  }

  return (
    <div className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md z-40 flex flex-col items-center justify-center p-4 text-white font-sans animate-in zoom-in-95 duration-200">
      <div className="w-full max-w-sm sm:max-w-md bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl space-y-5 text-center relative overflow-hidden">
        {/* Top Header Tag */}
        <div className="inline-block px-3 py-1 rounded bg-neutral-800/80 text-[11px] font-mono tracking-widest text-neutral-400 uppercase">
          MISSION EVALUATION REPORT
        </div>

        {/* Big Title */}
        <div>
          <h2
            className={`text-3xl sm:text-4xl font-black font-['Chakra_Petch'] tracking-wide ${
              isVictory ? 'text-amber-400 drop-shadow-[0_0_16px_rgba(255,200,0,0.6)]' : 'text-red-500'
            }`}
          >
            {isVictory ? 'MISSION ACCOMPLISHED' : 'GAME OVER'}
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            {isVictory ? '太平洋空中要塞擊墜！命運作戰大捷' : '戰機全數殉職 · 防空警戒線失守'}
          </p>
        </div>

        {/* Score & Rank Block */}
        <div className="bg-neutral-950/70 border border-neutral-800/80 rounded-lg p-4 flex items-center justify-between">
          <div className="text-left">
            <div className="text-[11px] text-neutral-400 font-mono">FINAL SCORE</div>
            <div className="text-2xl font-black text-white font-['Chakra_Petch'] tracking-wider tabular-nums">
              {stats.score.toString().padStart(6, '0')}
            </div>
            <div className="text-[11px] text-amber-300 font-mono mt-0.5">
              HI-SCORE: {stats.hiScore.toString().padStart(6, '0')}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-neutral-400 font-mono">PILOT RANK</div>
            <div className={`text-4xl font-black font-['Chakra_Petch'] ${rankColor}`}>
              {rank}
            </div>
            <div className="text-[10px] text-neutral-300 max-w-[130px] truncate">
              {rankDesc}
            </div>
          </div>
        </div>

        {/* Performance Metrics Grid */}
        <div className="grid grid-cols-2 gap-2 text-left text-xs font-mono">
          <div className="bg-neutral-950/40 p-2.5 rounded border border-neutral-800/60">
            <span className="text-neutral-400 block text-[10px]">擊墜敵機 TOTAL KILLS</span>
            <span className="text-white font-bold text-sm">{stats.enemiesDestroyed} 架</span>
          </div>

          <div className="bg-neutral-950/40 p-2.5 rounded border border-neutral-800/60">
            <span className="text-neutral-400 block text-[10px]">射擊命中率 ACCURACY</span>
            <span className="text-white font-bold text-sm">{accuracy}%</span>
          </div>

          <div className="bg-neutral-950/40 p-2.5 rounded border border-neutral-800/60">
            <span className="text-neutral-400 block text-[10px]">收集勳章 MEDALS</span>
            <span className="text-amber-400 font-bold text-sm">★ {stats.medalsCollected} 枚</span>
          </div>

          <div className="bg-neutral-950/40 p-2.5 rounded border border-neutral-800/60">
            <span className="text-neutral-400 block text-[10px]">雷擊發動 LIGHTNING</span>
            <span className="text-cyan-400 font-bold text-sm">⚡ {stats.lightningUsed} 次</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <button
            onClick={onRetry}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-neutral-950 font-black text-sm uppercase tracking-wider rounded-lg shadow-lg active:scale-95 transition-all"
          >
            再次出擊 / RETRY (SPACE)
          </button>
          <button
            onClick={onChangePlane}
            className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs uppercase tracking-wider rounded-lg transition-colors border border-neutral-700"
          >
            換機選擇
          </button>
        </div>
      </div>
    </div>
  );
};
