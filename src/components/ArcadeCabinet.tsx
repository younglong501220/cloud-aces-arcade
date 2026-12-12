import React, { ReactNode } from 'react';
import { Volume2, VolumeX, Monitor, Maximize2, RotateCcw } from 'lucide-react';

interface ArcadeCabinetProps {
  children: ReactNode;
  isMuted: boolean;
  onToggleMute: () => void;
  crtEnabled: boolean;
  onToggleCRT: () => void;
  onRestart: () => void;
  hiScore: number;
}

export const ArcadeCabinet: React.FC<ArcadeCabinetProps> = ({
  children,
  isMuted,
  onToggleMute,
  crtEnabled,
  onToggleCRT,
  onRestart,
  hiScore,
}) => {
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-950 p-1 sm:p-4 overflow-y-auto">
      {/* Outer Arcade Cabinet Frame */}
      <div className="w-full max-w-[510px] flex flex-col bg-[#14171a] rounded-2xl border-[6px] sm:border-[10px] border-[#252830] shadow-[0_0_50px_rgba(0,140,255,0.25),inset_0_0_24px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Arcade Glowing Marquee Header */}
        <div className="relative bg-gradient-to-r from-red-950 via-neutral-900 to-red-950 border-b-4 border-[#333a44] px-4 py-2.5 flex items-center justify-between shadow-inner">
          {/* Marquee Title */}
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-xl sm:text-2xl font-black font-['Impact'] tracking-wider text-red-500 drop-shadow-[0_0_8px_#ff1e00]">
                CLOUD ACES
              </span>
              <span className="text-[10px] sm:text-xs font-black font-['Chakra_Petch'] tracking-widest text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-600/40">
                ORIGINAL ARCADE
              </span>
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold tracking-widest text-slate-300 uppercase font-mono">
              SKY FRONT OF THE CLOUD SEA · 雲海前線
            </span>
          </div>

          {/* Quick Arcade Function Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Audio Toggle */}
            <button
              onClick={onToggleMute}
              className={`p-1.5 rounded text-xs transition-colors border ${
                isMuted
                  ? 'bg-neutral-800 text-neutral-500 border-neutral-700'
                  : 'bg-cyan-950/80 text-cyan-300 border-cyan-700/60 hover:bg-cyan-900'
              }`}
              title={isMuted ? '開啟街機音效 (Mute OFF)' : '靜音 (Mute ON)'}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            {/* CRT Toggle */}
            <button
              onClick={onToggleCRT}
              className={`p-1.5 rounded text-xs transition-colors border ${
                crtEnabled
                  ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                  : 'bg-neutral-800 text-neutral-500 border-neutral-700'
              }`}
              title="切換復古 CRT 掃描線濾鏡"
            >
              <Monitor size={15} />
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 transition-colors"
              title="全螢幕"
            >
              <Maximize2 size={15} />
            </button>

            {/* Restart */}
            <button
              onClick={onRestart}
              className="p-1.5 rounded text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 transition-colors"
              title="重新開局"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* Screen Bezel & Canvas Container */}
        <div className="relative w-full aspect-[480/680] max-h-[82vh] bg-black overflow-hidden flex items-center justify-center">
          {children}

          {/* Optional CRT Retro Scanline & Phosphor Overlay */}
          {crtEnabled && (
            <div
              className="absolute inset-0 pointer-events-none z-30 opacity-60"
              style={{
                backgroundImage: `linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%), radial-gradient(circle, rgba(0,0,0,0) 60%, rgba(0,0,0,0.65) 100%)`,
                backgroundSize: '100% 4px, 100% 100%',
              }}
            />
          )}
        </div>

        {/* Bottom Coin Door / Credit Panel */}
        <div className="bg-[#1a1d24] border-t-4 border-[#2b303c] px-4 py-2 flex items-center justify-between text-[11px] font-mono text-neutral-400">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-neutral-300">CREDIT 01</span>
            <span className="text-neutral-600">·</span>
            <span className="text-amber-400">HI: {hiScore.toString().padStart(6, '0')}</span>
          </div>

          <div className="text-[10px] text-neutral-400 text-right">
            [Z] 射擊/蓄力天雷 · [X] 炸彈
          </div>
        </div>
      </div>
    </div>
  );
};
