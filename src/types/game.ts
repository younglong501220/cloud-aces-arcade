export type GameState = 
  | 'TITLE'
  | 'SELECT_PLANE'
  | 'BRIEFING'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER';

export type PlaneType = 'LIGHTNING' | 'SHINDEN' | 'MOSQUITO';

export interface PlaneConfig {
  id: PlaneType;
  name: string;
  subName: string;
  typeDesc: string;
  origin: string;
  speed: number;
  fireRate: number; // frames between shots
  shotPower: number;
  lightningStyle: 'HOMING' | 'FORK' | 'BLAST';
  lightningDesc: string;
  accentColor: string;
  hullColor: string;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  glowColor: string;
  isPlayer: boolean;
  piercing?: boolean;
}

export type EnemyType = 
  | 'SCOUT'           // Red agile scout plane
  | 'TWIN_INTERCEPTOR'// Grey/yellow twin-boom plane
  | 'HEAVY_BOMBER'    // Large green 4-prop bomber
  | 'ROCKET_DIVE'     // High-speed swept wing dive plane
  | 'NAVAL_CORVETTE'  // Surface warship with rotatable cannon
  | 'BOSS_TURRET'     // Sub-part of boss
  | 'BOSS_CORE';      // Sub-part of boss

export interface EnemyTurret {
  id: string;
  relX: number;
  relY: number;
  hp: number;
  maxHp: number;
  angle: number;
  cooldown: number;
  destroyed: boolean;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  width: number;
  height: number;
  scoreValue: number;
  shootCooldown: number;
  shootInterval: number;
  isSurface?: boolean; // sits in water (e.g. ship)
  angle?: number;
  timer?: number;
  turrets?: EnemyTurret[];
}

export interface Boss {
  x: number;
  y: number;
  targetY: number;
  hp: number;
  maxHp: number;
  phase: number; // 1: Turrets & wings, 2: Center mega railgun, 3: Overdrive bullet curtain
  turrets: EnemyTurret[];
  timer: number;
  attackTimer: number;
  isEnraged: boolean;
  width: number;
  height: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'square' | 'spark' | 'smoke' | 'ring';
}

export interface LightningTarget {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  branches: Array<{ x1: number; y1: number; x2: number; y2: number }>;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
}

export interface PickupItem {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: 'P' | 'B' | 'MEDAL';
  medalTier: number; // 1 to 5: 100, 500, 1000, 2000, 5000
  bounceTimer: number;
}

export interface GameStats {
  score: number;
  hiScore: number;
  stage: number;
  shotsFired: number;
  shotsHit: number;
  enemiesDestroyed: number;
  medalsCollected: number;
  bombsUsed: number;
  lightningUsed: number;
  bossDestroyed: boolean;
  clearTimeSeconds: number;
}
