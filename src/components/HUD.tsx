import React from 'react';
import { MAX_CHARGE_FRAMES, MAX_POWER_LEVEL, MEDAL_COLORS } from '../game/constants';
import { PlaneConfig } from '../types/game';

interface HUDProps {
  score: number;
  hiScore: number;
  lives: number;
  bombs: number;
  powerLevel: number;
  chargeFrames: number;
  isCharging: boolean;
  medalChainTier: number;
  planeConfig: PlaneConfig;
  onPause: () => void;
  isPaused: boolean;
}

export const HUD: React.FC<HUDProps> = ({
  score,
  hiScore,
  lives,
  bombs,
  powerLevel,
  chargeFrames,
  isCharging,
  medalChainTier,
  planeConfig,
  onPause,
  isPaused,
}) => {
  const chargeRatio = Math.min(1, chargeFrames / MAX_CHARGE_FRAMES);
  const isCharged = chargeRatio >= 1.0;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 select-none text-white font-mono text-xs z-20">
      {/* Top Header Zone */}
      <div className="flex items-start justify-between">
        {/* 1P & HI Score */}
        <div className="space-y-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          <div className="flex items-center gap-2">
            <span className="text-[#ff3b30] font-black text-sm font-['Chakra_Petch']">1P</span>
            <span className="text-white font-bold text-base tracking-wider tabular-nums font-['Chakra_Petch']">
              {score.toString().padStart(6, '0')}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#ffd700] font-bold font-['Chakra_Petch']">HI</span>
            <span className="text-amber-200/90 tracking-wider tabular-nums font-['Chakra_Petch']">
              {hiScore.toString().padStart(6, '0')}
            </span>
          </div>
          {/* Active Plane Mini Tag */}
          <div className="flex items-center gap-1.5 text-[10px] text-cyan-300/80 pt-0.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>{planeConfig.name}</span>
            <span className="text-slate-400">·</span>
            <span className="text-amber-300">PWR Lv.{powerLevel}/{MAX_POWER_LEVEL}</span>
          </div>
        </div>

        {/* Lives & Bombs & Pause Button */}
        <div className="flex flex-col items-end space-y-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          {/* Pause Toggle (Pointer active) */}
          <button
            onClick={onPause}
            className="pointer-events-auto px-2 py-0.5 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700 rounded text-[11px] font-sans font-semibold transition-colors"
            title="暫停遊戲 (P)"
          >
            {isPaused ? '▶ 繼續' : '⏸ 暫停'}
          </button>

          {/* Lives (Fighter aircraft icons) */}
          <div className="flex items-center gap-1">
            <span className="text-slate-300 text-[11px]">殘機:</span>
            <div className="flex gap-1">
              {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
                <span key={i} className="text-amber-400 text-sm filter drop-shadow-[0_0_4px_rgba(255,200,0,0.6)]">
                  ✈
                </span>
              ))}
            </div>
          </div>

          {/* Bombs (Super bomb canisters) */}
          <div className="flex items-center gap-1">
            <span className="text-cyan-400 text-[11px]">BOMB:</span>
            <div className="flex gap-1">
              {Array.from({ length: Math.max(0, bombs) }).map((_, i) => (
                <span key={i} className="text-cyan-300 text-sm filter drop-shadow-[0_0_6px_rgba(0,255,255,0.7)]">
                  💣
                </span>
              ))}
            </div>
          </div>

          {/* Medal Combo Chain */}
          {medalChainTier > 1 && (
            <div className="flex items-center gap-1 text-[11px] font-bold" style={{ color: MEDAL_COLORS[medalChainTier - 1] }}>
              <span>COMBO</span>
              <span className="bg-neutral-950/70 px-1 py-0.5 rounded border border-current">
                ★ x{medalChainTier}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Zone: 19XX Lightning Charge Meter */}
      <div className="flex items-end justify-between w-full pb-1">
        {/* Charge Meter Container */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider">
            <span className={isCharged ? 'text-cyan-300 animate-pulse font-black' : 'text-slate-400'}>
              {isCharged ? '⚡ LIGHTNING LOCK-ON READY! (RELEASE)' : 'LIGHTNING CHARGE (HOLD Z)'}
            </span>
            <span className="text-cyan-400 tabular-nums ml-2">
              {Math.floor(chargeRatio * 100)}%
            </span>
          </div>

          {/* Progress Bar with Electric Glow */}
          <div className="relative w-44 sm:w-52 h-3.5 bg-neutral-900/90 border border-neutral-700 rounded-sm overflow-hidden p-0.5 shadow-inner">
            <div
              className={`h-full transition-all duration-75 rounded-[1px] ${
                isCharged
                  ? 'bg-gradient-to-r from-cyan-400 via-sky-200 to-white shadow-[0_0_12px_#00f0ff] animate-pulse'
                  : 'bg-gradient-to-r from-blue-600 via-cyan-500 to-cyan-300'
              }`}
              style={{ width: `${chargeRatio * 100}%` }}
            />
            {/* Crackle line animation when charging */}
            {isCharging && !isCharged && (
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            )}
          </div>
        </div>

        {/* Quick controls reminder hint */}
        <div className="text-[10px] text-slate-400/80 text-right hidden sm:block">
          <div>[Z/Space] 射擊·長按雷擊</div>
          <div>[X] 終極全屏炸彈</div>
        </div>
      </div>
    </div>
  );
};
