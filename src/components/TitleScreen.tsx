import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  hiScore: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, hiScore }) => {
  return (
    <div
      onClick={onStart}
      className="absolute inset-0 bg-neutral-950/80 backdrop-blur-[2px] z-30 flex flex-col justify-between p-6 text-center text-white cursor-pointer select-none"
    >
      {/* Top Banner */}
      <div className="flex justify-between items-center text-xs font-mono text-neutral-400">
        <span>ORIGINAL ARCADE 2026</span>
        <span className="text-amber-400">HI-SCORE: {hiScore.toString().padStart(6, '0')}</span>
      </div>

      {/* Center Arcade Logo Block */}
      <div className="my-auto space-y-3">
        <div className="space-y-1">
          <h1 className="text-4xl sm:text-5xl font-black font-['Impact'] tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 via-red-500 to-red-800 drop-shadow-[0_4px_16px_rgba(255,0,0,0.8)]">
            CLOUD ACES
          </h1>
          <div className="text-sm sm:text-base font-bold font-['Chakra_Petch'] tracking-widest text-amber-400">
            SKY FRONT OF THE CLOUD SEA
          </div>
          <div className="text-xs text-cyan-300 font-medium">
            《雲海王牌》原創街機縱向射擊
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="bg-neutral-900/80 border border-neutral-800 rounded-lg p-3 max-w-xs mx-auto text-left text-xs space-y-1.5 font-mono text-neutral-300">
          <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
            <span>⚡ 蓄力雷擊鎖定:</span>
            <span className="text-white text-[11px]">全屏連鎖天雷 + 瞬間消除彈幕</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400 font-bold">
            <span>✈️ 三大傳奇戰機:</span>
            <span className="text-white text-[11px]">鷹尾式 / 紅隼式 / 楓翼式戰機</span>
          </div>
          <div className="flex items-center gap-1.5 text-red-400 font-bold">
            <span>💣 終極全域爆彈:</span>
            <span className="text-white text-[11px]">毀滅性衝擊波清除威脅</span>
          </div>
        </div>

        {/* Blinking Press Start Button */}
        <div className="pt-2">
          <button
            onClick={e => {
              e.stopPropagation();
              onStart();
            }}
            className="px-8 py-3 bg-gradient-to-r from-red-600 via-amber-600 to-yellow-500 hover:from-red-500 hover:to-yellow-400 text-neutral-950 font-black text-sm tracking-widest uppercase rounded-lg shadow-[0_0_24px_rgba(255,160,0,0.6)] animate-pulse active:scale-95 transition-all"
          >
            INSERT COIN / 按空白鍵或點擊開始
          </button>
        </div>
      </div>

      {/* Bottom Controls Info */}
      <div className="text-[11px] font-mono text-neutral-400 border-t border-neutral-800 pt-3">
        移動: 方向鍵 / WASD · 射擊與蓄力: Z / 空白鍵 · 炸彈: X · 支援觸控螢幕
      </div>
    </div>
  );
};
