/**
 * 19XX: The War Against Destiny - Arcade Shmup Re-creation
 * Full React + Canvas + Web Audio architecture
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/engine';
import { GameState, PlaneType } from './types/game';
import { CANVAS_WIDTH, CANVAS_HEIGHT, PLANES } from './game/constants';
import { ArcadeCabinet } from './components/ArcadeCabinet';
import { HUD } from './components/HUD';
import { TouchControls } from './components/TouchControls';
import { PlaneSelectModal } from './components/PlaneSelectModal';
import { GameOverModal } from './components/GameOverModal';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './audio/soundEngine';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Synced state for React HUD & Modals
  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [planeType, setPlaneType] = useState<PlaneType>('LIGHTNING');
  const [score, setScore] = useState(0);
  const [hiScore, setHiScore] = useState(50000);
  const [lives, setLives] = useState(3);
  const [bombs, setBombs] = useState(3);
  const [powerLevel, setPowerLevel] = useState(1);
  const [chargeFrames, setChargeFrames] = useState(0);
  const [isCharging, setIsCharging] = useState(false);
  const [medalChainTier, setMedalChainTier] = useState(1);

  // Settings
  const [isMuted, setIsMuted] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(true);

  // Check if touch device
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  // Initialize Game Engine on Canvas Mount
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new GameEngine(canvasRef.current);
    engineRef.current = engine;

    // Sync callbacks
    engine.setCallbacks(
      (newState: GameState) => {
        setGameState(newState);
      },
      () => {
        // Stats tick
        setScore(engine.score);
        setHiScore(engine.hiScore);
        setLives(engine.playerLives);
        setBombs(engine.playerBombs);
        setPowerLevel(engine.powerLevel);
        setChargeFrames(engine.chargeFrames);
        setIsCharging(engine.isCharging);
        setMedalChainTier(engine.medalChainTier);
        setPlaneType(engine.planeType);
      }
    );

    // Initial state
    setHiScore(engine.hiScore);

    // Start engine loop
    engine.run();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Global Keyboard Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      sound.init();

      // Pause toggle on 'P' or 'Escape'
      if ((e.code === 'KeyP' || e.code === 'Escape') && (engine.state === 'PLAYING' || engine.state === 'PAUSED')) {
        e.preventDefault();
        engine.pauseGame();
        return;
      }

      // Title screen press Space or Enter to open select
      if (engine.state === 'TITLE' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ')) {
        e.preventDefault();
        setGameState('SELECT_PLANE');
        return;
      }

      // Game Over press Space to restart
      if ((engine.state === 'GAME_OVER' || engine.state === 'STAGE_CLEAR') && e.code === 'Space') {
        e.preventDefault();
        engine.startGame();
        return;
      }

      engine.keys[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.keys[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Audio Toggle
  const handleToggleMute = useCallback(() => {
    sound.init();
    const next = !isMuted;
    setIsMuted(next);
    sound.setMuted(next);
  }, [isMuted]);

  // Restart Handler
  const handleRestart = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.startGame();
  }, []);

  // Plane Select Handler
  const handleSelectPlane = useCallback((selected: PlaneType) => {
    const engine = engineRef.current;
    if (!engine) return;
    setPlaneType(selected);
    engine.selectPlane(selected);
  }, []);

  // Touch Move Handler
  const handleTouchMove = useCallback((vec: { x: number; y: number } | undefined) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.touchMoveVector = vec && typeof vec.x === 'number' && typeof vec.y === 'number'
      ? { x: vec.x, y: vec.y }
      : { x: 0, y: 0 };
  }, []);

  // Touch Fire Handler
  const handleTouchFire = useCallback((isHeld: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    sound.init();
    engine.autoFire = !!isHeld;
  }, []);

  // Touch Bomb Handler
  const handleTouchBomb = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    sound.init();
    engine.triggerBomb();
  }, []);

  // Direct Screen Touch to Drag Plane (Mobile Friendly option)
  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.state !== 'PLAYING') return;
    sound.init();
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const tx = (touch.clientX - rect.left) * scaleX;
    const ty = (touch.clientY - rect.top) * scaleY;
    engine.touchDirectTarget = { x: tx, y: ty };
  };

  const handleCanvasTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.state !== 'PLAYING') return;
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const tx = (touch.clientX - rect.left) * scaleX;
    const ty = (touch.clientY - rect.top) * scaleY;
    engine.touchDirectTarget = { x: tx, y: ty };
  };

  const handleCanvasTouchEnd = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.touchDirectTarget = null;
  };

  const activePlane = PLANES[planeType];

  return (
    <div className="w-screen h-screen bg-neutral-950 flex items-center justify-center overflow-hidden font-sans">
      <ArcadeCabinet
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        crtEnabled={crtEnabled}
        onToggleCRT={() => setCrtEnabled(!crtEnabled)}
        onRestart={handleRestart}
        hiScore={hiScore}
      >
        {/* Main Arcade 60FPS Canvas */}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onTouchStart={handleCanvasTouchStart}
          onTouchMove={handleCanvasTouchMove}
          onTouchEnd={handleCanvasTouchEnd}
          className="w-full h-full object-contain cursor-crosshair touch-none select-none"
        />

        {/* In-Game Heads-Up Display */}
        {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <HUD
            score={score}
            hiScore={hiScore}
            lives={lives}
            bombs={bombs}
            powerLevel={powerLevel}
            chargeFrames={chargeFrames}
            isCharging={isCharging}
            medalChainTier={medalChainTier}
            planeConfig={activePlane}
            onPause={() => engineRef.current?.pauseGame()}
            isPaused={gameState === 'PAUSED'}
          />
        )}

        {/* Mobile / Tablet On-Screen Virtual Controls */}
        {isTouchDevice && (gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <TouchControls
            onMoveChange={handleTouchMove}
            onFirePress={handleTouchFire}
            onBombPress={handleTouchBomb}
            chargeFrames={chargeFrames}
            bombsCount={bombs}
          />
        )}

        {/* Pause Overlay */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-neutral-950/75 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 shadow-2xl space-y-4 max-w-xs w-full">
              <h3 className="text-2xl font-black font-['Chakra_Petch'] text-amber-400 tracking-wider">
                ⏸ GAME PAUSED
              </h3>
              <p className="text-xs text-neutral-300">
                作戰暫停中 · 點擊下方按鈕或按 [P] 鍵繼續出擊
              </p>
              <div className="space-y-2 pt-2">
                <button
                  onClick={() => engineRef.current?.pauseGame()}
                  className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow transition-colors"
                >
                  繼續作戰 / RESUME
                </button>
                <button
                  onClick={() => setGameState('SELECT_PLANE')}
                  className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium text-xs rounded-lg transition-colors border border-neutral-700"
                >
                  重新選擇戰鬥機
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Title Screen Overlay */}
        {gameState === 'TITLE' && (
          <TitleScreen
            onStart={() => {
              sound.init();
              setGameState('SELECT_PLANE');
            }}
            hiScore={hiScore}
          />
        )}

        {/* Fighter Aircraft Selection Screen */}
        {gameState === 'SELECT_PLANE' && (
          <PlaneSelectModal
            onSelect={handleSelectPlane}
            onCancel={() => setGameState('TITLE')}
          />
        )}

        {/* Game Over / Stage Clear Mission Evaluation Modal */}
        {(gameState === 'GAME_OVER' || gameState === 'STAGE_CLEAR') && engineRef.current && (
          <GameOverModal
            isVictory={gameState === 'STAGE_CLEAR'}
            stats={engineRef.current.stats}
            onRetry={handleRestart}
            onChangePlane={() => setGameState('SELECT_PLANE')}
          />
        )}
      </ArcadeCabinet>
    </div>
  );
}
