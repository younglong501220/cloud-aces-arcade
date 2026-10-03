import React, { useState } from 'react';
import { PlaneType } from '../types/game';
import { PLANES } from '../game/constants';

interface PlaneSelectModalProps {
  onSelect: (plane: PlaneType) => void;
  onCancel?: () => void;
}

export const PlaneSelectModal: React.FC<PlaneSelectModalProps> = ({ onSelect, onCancel }) => {
  const [selectedId, setSelectedId] = useState<PlaneType>('LIGHTNING');
  const planeList = Object.values(PLANES);
  const current = PLANES[selectedId];

  return (
    <div className="absolute inset-0 bg-neutral-950/95 backdrop-blur-md z-40 flex flex-col justify-between p-4 sm:p-6 text-white font-sans animate-in fade-in duration-200">
      {/* Briefing Top Banner */}
      <div className="border-b border-neutral-800 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
            <span className="text-xs uppercase tracking-widest text-red-400 font-bold font-mono">
              OPERATION: DESTINY WARRIOR
            </span>
          </div>
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-xs text-neutral-400 hover:text-white px-2 py-1 rounded bg-neutral-900 border border-neutral-800"
            >
              返回
            </button>
          )}
        </div>
        <h2 className="text-xl sm:text-2xl font-black font-['Chakra_Petch'] tracking-wide text-amber-400 mt-1">
          戰鬥機編成選擇 / SELECT YOUR FIGHTER
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          請根據戰術需求，選擇投入前線太平洋作戰之經典主力戰機。
        </p>
      </div>

      {/* Planes 3-Column / Card Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-auto py-2">
        {planeList.map(plane => {
          const isSelected = plane.id === selectedId;
          return (
            <div
              key={plane.id}
              onClick={() => setSelectedId(plane.id)}
              className={`cursor-pointer rounded-lg p-3 sm:p-4 border transition-all duration-150 flex flex-col justify-between relative overflow-hidden ${
                isSelected
                  ? 'bg-neutral-900/90 border-cyan-400 shadow-[0_0_20px_rgba(0,210,255,0.25)] ring-1 ring-cyan-400'
                  : 'bg-neutral-900/40 border-neutral-800 hover:border-neutral-700 opacity-80 hover:opacity-100'
              }`}
            >
              {isSelected && (
                <div className="absolute top-0 right-0 bg-cyan-500 text-neutral-950 font-black text-[10px] px-2 py-0.5 uppercase tracking-wider rounded-bl font-mono">
                  ACTIVE
                </div>
              )}

              {/* Plane Header */}
              <div>
                <div className="text-[10px] text-neutral-400 uppercase tracking-wider font-mono">
                  {plane.origin}
                </div>
                <h3 className="text-base sm:text-lg font-bold font-['Chakra_Petch'] text-white">
                  {plane.name}
                </h3>
                <div className="text-xs text-amber-300 font-medium">
                  {plane.subName}
                </div>
              </div>

              {/* Plane Visual Silhouette Icon */}
              <div className="py-4 flex justify-center items-center">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center border transition-transform duration-200"
                  style={{
                    backgroundColor: plane.hullColor + '40',
                    borderColor: isSelected ? plane.accentColor : '#334155',
                    transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                  }}
                >
                  <span className="text-3xl filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                    {plane.id === 'LIGHTNING' ? '🛩️' : plane.id === 'SHINDEN' ? '🚀' : '✈️'}
                  </span>
                </div>
              </div>

              {/* Plane Stats */}
              <div className="space-y-1.5 text-[11px] font-mono">
                <div className="flex justify-between items-center text-slate-300">
                  <span>機動力 SPEED</span>
                  <div className="w-16 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 rounded-full"
                      style={{ width: `${(plane.speed / 6.5) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>單發火力 POWER</span>
                  <div className="w-16 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${(plane.shotPower / 20) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>射擊頻率 FIRE-RATE</span>
                  <div className="w-16 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full"
                      style={{ width: `${((10 - plane.fireRate) / 6) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Weapon Detail Banner */}
      <div className="bg-neutral-900/80 border border-neutral-800 rounded-lg p-3 sm:p-4 my-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-cyan-400 font-bold uppercase tracking-wider font-mono">
              ⚡ 蓄力雷擊特性 (LIGHTNING LOCK-ON SPEC)
            </div>
            <div className="text-xs sm:text-sm text-neutral-200 mt-0.5">
              {current.lightningDesc}
            </div>
          </div>
          <div className="text-[11px] text-neutral-400 shrink-0">
            特性標籤: <span className="text-white font-medium">{current.typeDesc}</span>
          </div>
        </div>
      </div>

      {/* Launch Mission CTA */}
      <div className="flex items-center justify-between pt-2 border-t border-neutral-800">
        <div className="text-xs text-neutral-400 font-mono hidden sm:block">
          PRESS [SPACE] OR CLICK LAUNCH TO SORTIE
        </div>

        <button
          onClick={() => onSelect(selectedId)}
          className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-red-600 via-amber-600 to-yellow-500 hover:from-red-500 hover:to-yellow-400 text-neutral-950 font-black text-sm tracking-wider uppercase rounded-lg shadow-[0_0_24px_rgba(255,150,0,0.5)] active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span>出擊迎敵 / SORTIE NOW</span>
          <span>➔</span>
        </button>
      </div>
    </div>
  );
};
