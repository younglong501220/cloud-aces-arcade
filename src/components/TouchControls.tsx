import React, { useRef, useState, useEffect, useCallback } from 'react';
import { MAX_CHARGE_FRAMES } from '../game/constants';

interface TouchControlsProps {
  onMoveChange: (vector: { x: number; y: number }) => void;
  onFirePress: (isHeld: boolean) => void;
  onBombPress: () => void;
  chargeFrames: number;
  bombsCount: number;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveChange,
  onFirePress,
  onBombPress,
  chargeFrames,
  bombsCount,
}) => {
  const joystickRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFireHeld, setIsFireHeld] = useState(false);
  const touchIdRef = useRef<number | null>(null);

  const chargeRatio = Math.min(1, chargeFrames / MAX_CHARGE_FRAMES);
  const isFullyCharged = chargeRatio >= 1.0;

  // Joystick touch handlers
  const handleJoystickStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (touchIdRef.current !== null) return;
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchIdRef.current = touch.identifier;
    setIsDragging(true);
    updateJoystickPos(touch.clientX, touch.clientY);
  };

  const updateJoystickPos = useCallback((clientX: number, clientY: number) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);
    const maxRadius = rect.width / 2 - 10;

    const clampedDist = Math.min(distance, maxRadius);
    const angle = Math.atan2(dy, dx);

    const nx = Math.cos(angle) * clampedDist;
    const ny = Math.sin(angle) * clampedDist;

    setKnobPos({ x: nx, y: ny });

    // Output normalized vector
    const normX = clampedDist > 5 ? nx / maxRadius : 0;
    const normY = clampedDist > 5 ? ny / maxRadius : 0;
    onMoveChange({ x: normX, y: normY });
  }, [onMoveChange]);

  const handleJoystickMove = useCallback((e: TouchEvent) => {
    if (touchIdRef.current === null || !e.changedTouches) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch && touch.identifier === touchIdRef.current) {
        updateJoystickPos(touch.clientX, touch.clientY);
        break;
      }
    }
  }, [updateJoystickPos]);

  const handleJoystickEnd = useCallback((e: TouchEvent) => {
    if (touchIdRef.current === null || !e.changedTouches) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch && touch.identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setIsDragging(false);
        setKnobPos({ x: 0, y: 0 });
        onMoveChange({ x: 0, y: 0 });
        break;
      }
    }
  }, [onMoveChange]);

  useEffect(() => {
    window.addEventListener('touchmove', handleJoystickMove, { passive: false });
    window.addEventListener('touchend', handleJoystickEnd);
    window.addEventListener('touchcancel', handleJoystickEnd);
    return () => {
      window.removeEventListener('touchmove', handleJoystickMove);
      window.removeEventListener('touchend', handleJoystickEnd);
      window.removeEventListener('touchcancel', handleJoystickEnd);
    };
  }, [handleJoystickMove, handleJoystickEnd]);

  return (
    <div className="absolute inset-x-0 bottom-3 px-4 flex items-end justify-between pointer-events-none z-30 select-none">
      {/* Left: Virtual Joystick */}
      <div
        ref={joystickRef}
        onTouchStart={handleJoystickStart}
        className={`pointer-events-auto relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-neutral-900/60 backdrop-blur-sm border-2 border-neutral-600/60 shadow-[0_4px_16px_rgba(0,0,0,0.6)] flex items-center justify-center transition-colors ${
          isDragging ? 'border-cyan-400/80 bg-neutral-900/80' : ''
        }`}
      >
        {/* Direction Guides */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
          <div className="w-full h-[1px] bg-neutral-400" />
          <div className="h-full w-[1px] bg-neutral-400 absolute" />
        </div>

        {/* Joystick Thumb Knob */}
        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-neutral-600 to-neutral-800 border-2 border-cyan-400 shadow-[0_0_10px_rgba(0,210,255,0.5)] flex items-center justify-center"
          style={{
            transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
          }}
        >
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
        </div>
      </div>

      {/* Right: Action Buttons (FIRE & BOMB) */}
      <div className="pointer-events-auto flex items-end gap-3 pb-1">
        {/* Mega Bomb Button */}
        <button
          onTouchStart={e => {
            e.preventDefault();
            onBombPress();
          }}
          disabled={bombsCount <= 0}
          className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 font-bold text-xs uppercase flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform ${
            bombsCount > 0
              ? 'bg-sky-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_14px_rgba(0,210,255,0.4)]'
              : 'bg-neutral-900/80 border-neutral-700 text-neutral-500 opacity-60'
          }`}
        >
          <span className="text-base sm:text-lg leading-none">💣</span>
          <span className="text-[10px] tracking-tight">BOMB</span>
        </button>

        {/* Fire & Lightning Charge Button */}
        <div
          onTouchStart={e => {
            e.preventDefault();
            setIsFireHeld(true);
            onFirePress(true);
          }}
          onTouchEnd={e => {
            e.preventDefault();
            setIsFireHeld(false);
            onFirePress(false);
          }}
          className={`relative w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 font-black text-sm uppercase flex flex-col items-center justify-center shadow-2xl active:scale-95 transition-all select-none ${
            isFullyCharged
              ? 'bg-cyan-500 border-white text-white shadow-[0_0_24px_#00ffff] animate-pulse'
              : isFireHeld
              ? 'bg-amber-600/90 border-amber-300 text-white shadow-[0_0_16px_rgba(255,180,0,0.6)]'
              : 'bg-red-600/80 border-red-400 text-white shadow-[0_0_12px_rgba(255,50,50,0.4)]'
          }`}
        >
          {/* Progress Circular Fill Indicator */}
          {chargeRatio > 0 && (
            <div
              className="absolute inset-0 rounded-full border-4 border-cyan-300 transition-all pointer-events-none"
              style={{
                clipPath: `polygon(50% 50%, -50% -50%, ${chargeRatio * 200}% -50%, ${chargeRatio * 200}% 150%, -50% 150%)`,
              }}
            />
          )}

          <span className="leading-none text-base sm:text-lg">
            {isFullyCharged ? '⚡' : '🔥'}
          </span>
          <span className="text-[11px] sm:text-xs tracking-wider">
            {isFullyCharged ? 'RELEASE' : 'FIRE'}
          </span>
          <span className="text-[8px] text-white/80 font-normal">
            {isFullyCharged ? '雷擊蓄滿' : '長按蓄力'}
          </span>
        </div>
      </div>
    </div>
  );
};
