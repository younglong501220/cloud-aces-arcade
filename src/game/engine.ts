import {
  GameState,
  PlaneType,
  Bullet,
  Enemy,
  Boss,
  PickupItem,
  LightningTarget,
  Shockwave,
  Particle,
  FloatingText,
  GameStats,
} from '../types/game';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLANES,
  MAX_CHARGE_FRAMES,
  DEFAULT_LIVES,
  DEFAULT_BOMBS,
  MAX_POWER_LEVEL,
  MEDAL_SCORES,
} from './constants';
import { SpriteRenderer } from './sprites';
import { sound } from '../audio/soundEngine';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: SpriteRenderer;

  // Game state
  public state: GameState = 'TITLE';
  public planeType: PlaneType = 'HAWKTAIL';

  // Player Aircraft
  public playerX = CANVAS_WIDTH / 2;
  public playerY = CANVAS_HEIGHT - 90;
  public playerLives = DEFAULT_LIVES;
  public playerBombs = DEFAULT_BOMBS;
  public powerLevel = 1;
  public invulnerableTimer = 0;
  public shootCooldown = 0;
  public roll = 0; // -1 to 1

  // Charging Lightning
  public chargeFrames = 0;
  public isCharging = false;

  // Screen Shake
  public shakeAmount = 0;

  // Active game entities
  public playerBullets: Bullet[] = [];
  public enemyBullets: Bullet[] = [];
  public enemies: Enemy[] = [];
  public pickups: PickupItem[] = [];
  public lightningBolts: LightningTarget[] = [];
  public shockwaves: Shockwave[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public boss: Boss | null = null;

  // Stats & Progress
  public score = 0;
  public hiScore = 50000;
  public stageTimer = 0;
  public medalChainTier = 1;
  public warningTimer = 0;

  public stats: GameStats = {
    score: 0,
    hiScore: 50000,
    stage: 1,
    shotsFired: 0,
    shotsHit: 0,
    enemiesDestroyed: 0,
    medalsCollected: 0,
    bombsUsed: 0,
    lightningUsed: 0,
    bossDestroyed: false,
    clearTimeSeconds: 0,
  };

  // Input state
  public keys: Record<string, boolean> = {};
  public touchMoveVector = { x: 0, y: 0 };
  public touchDirectTarget: { x: number; y: number } | null = null;
  public autoFire = false;

  // Bullet ID sequence
  private nextId = 1;

  // Animation frame request ID
  private animFrameId: number | null = null;

  // Listeners for UI updates
  private onStateChangeCb?: (state: GameState) => void;
  private onStatsUpdateCb?: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.renderer = new SpriteRenderer();

    // Load saved high score
    const savedHi = localStorage.getItem('cloudaces_hiscore');
    if (savedHi) {
      const parsed = parseInt(savedHi, 10);
      if (!isNaN(parsed) && parsed > 0) {
        this.hiScore = parsed;
        this.stats.hiScore = parsed;
      }
    }
  }

  public setCallbacks(onStateChange?: (state: GameState) => void, onStatsUpdate?: () => void) {
    this.onStateChangeCb = onStateChange;
    this.onStatsUpdateCb = onStatsUpdate;
  }

  public setState(newState: GameState) {
    this.state = newState;
    if (this.onStateChangeCb) this.onStateChangeCb(newState);
  }

  public selectPlane(plane: PlaneType) {
    this.planeType = plane;
    this.startGame();
  }

  public startGame() {
    sound.init();
    sound.startBGM();

    this.score = 0;
    this.playerLives = DEFAULT_LIVES;
    this.playerBombs = DEFAULT_BOMBS;
    this.powerLevel = 1;
    this.playerX = CANVAS_WIDTH / 2;
    this.playerY = CANVAS_HEIGHT - 90;
    this.invulnerableTimer = 140;
    this.shootCooldown = 0;
    this.chargeFrames = 0;
    this.isCharging = false;
    this.roll = 0;
    this.shakeAmount = 0;
    this.stageTimer = 0;
    this.medalChainTier = 1;
    this.warningTimer = 0;

    this.playerBullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.pickups = [];
    this.lightningBolts = [];
    this.shockwaves = [];
    this.particles = [];
    this.floatingTexts = [];
    this.boss = null;

    this.stats = {
      score: 0,
      hiScore: this.hiScore,
      stage: 1,
      shotsFired: 0,
      shotsHit: 0,
      enemiesDestroyed: 0,
      medalsCollected: 0,
      bombsUsed: 0,
      lightningUsed: 0,
      bossDestroyed: false,
      clearTimeSeconds: 0,
    };

    this.setState('PLAYING');
  }

  public pauseGame() {
    if (this.state === 'PLAYING') {
      this.setState('PAUSED');
      sound.stopBGM();
    } else if (this.state === 'PAUSED') {
      this.setState('PLAYING');
      sound.startBGM();
    }
  }

  // Handle Lightning Lock-On attack
  public triggerLightningAttack() {
    sound.playLightningRelease();
    this.shakeAmount = 18;
    this.stats.lightningUsed++;

    // Erase all enemy bullets on screen and turn them into floating bonus points!
    const erasedCount = this.enemyBullets.length;
    if (erasedCount > 0) {
      sound.playBulletCancel();
      this.enemyBullets.forEach(b => {
        if (!b) return;
        this.createFloatingText(b.x, b.y, '+500', '#00f0ff');
        this.score += 500;
        this.createSpark(b.x, b.y, '#00ffff');
      });
      this.enemyBullets = [];
    }

    const startX = this.playerX;
    const startY = this.playerY - 24;

    // Connect lightning to all active enemies (iterate copy to prevent index mutation)
    const activeEnemies = [...this.enemies];
    activeEnemies.forEach(en => {
      if (!en) return;
      this.lightningBolts.push({
        startX,
        startY,
        targetX: en.x,
        targetY: en.y,
        life: 20,
        branches: [],
      });

      const dmg = this.planeType === 'MAPLEWING' ? 45 : 32;
      en.hp -= dmg;
      this.createExplosion(en.x, en.y, 'medium');

      if (en.hp <= 0) {
        this.destroyEnemy(en);
      }
    });

    // Shock Boss if present
    if (this.boss) {
      this.lightningBolts.push({
        startX,
        startY,
        targetX: this.boss.x,
        targetY: this.boss.y + 10,
        life: 22,
        branches: [],
      });

      const bossDmg = this.planeType === 'MAPLEWING' ? 55 : 38;
      this.boss.hp -= bossDmg;
      this.createExplosion(this.boss.x + (Math.random() - 0.5) * 60, this.boss.y + (Math.random() - 0.5) * 30, 'large');
    }
  }

  // Handle Mega Bomb [B]
  public triggerBomb() {
    if (this.playerBombs <= 0) return;
    this.playerBombs--;
    this.stats.bombsUsed++;
    sound.playBomb();
    this.shakeAmount = 28;

    // Erase all enemy bullets
    this.enemyBullets = [];

    // Shockwave FX
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 10,
      maxRadius: 420,
      color: 'rgb(0, 240, 255)',
      lineWidth: 18,
    });

    // Massive damage to enemies (iterate copy)
    const enemiesToHit = [...this.enemies];
    for (const en of enemiesToHit) {
      if (!en) continue;
      en.hp -= 80;
      this.createExplosion(en.x, en.y, 'large');
      if (en.hp <= 0) {
        this.destroyEnemy(en);
      }
    }

    if (this.boss) {
      this.boss.hp -= 120;
      this.createExplosion(this.boss.x, this.boss.y, 'boss');
    }
  }

  // Update Game Physics & Logic
  public update() {
    this.renderer.updateBackground(this.boss ? 0.6 : 1.0);

    if (this.shakeAmount > 0) this.shakeAmount--;

    if (this.state !== 'PLAYING') return;

    this.stageTimer++;
    this.stats.clearTimeSeconds = Math.floor(this.stageTimer / 60);

    // Warning alert counter
    if (this.warningTimer > 0) this.warningTimer--;

    // 1. Player movement & tilt
    this.updatePlayerMovement();

    // 2. Player shooting & charging
    this.updatePlayerWeapons();

    // 3. Enemy Spawning Waves
    this.updateEnemySpawning();

    // 4. Update Boss Logic
    this.updateBoss();

    // 5. Update Projectiles & Collisions
    this.updateProjectiles();

    // 6. Update Entities (Enemies, Pickups, Particles, Bolts, Shockwaves)
    this.updateEntities();

    // 7. Sync Score & High Score
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      this.stats.hiScore = this.hiScore;
      localStorage.setItem('cloudaces_hiscore', this.hiScore.toString());
    }
    this.stats.score = this.score;

    if (this.onStatsUpdateCb && this.stageTimer % 6 === 0) {
      this.onStatsUpdateCb();
    }
  }

  private updatePlayerMovement() {
    if (this.invulnerableTimer > 0) this.invulnerableTimer--;

    const planeCfg = PLANES[this.planeType];
    let dx = 0;
    let dy = 0;

    // Keyboard controls
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

    // Virtual touch joystick support
    if (this.touchMoveVector && typeof this.touchMoveVector.x === 'number') {
      if (this.touchMoveVector.x !== 0 || this.touchMoveVector.y !== 0) {
        dx += this.touchMoveVector.x;
        dy += this.touchMoveVector.y;
      }
    }

    // Direct touch drag support (smooth follow)
    if (this.touchDirectTarget && typeof this.touchDirectTarget.x === 'number' && typeof this.touchDirectTarget.y === 'number') {
      const targetDx = this.touchDirectTarget.x - this.playerX;
      const targetDy = this.touchDirectTarget.y - this.playerY;
      const dist = Math.hypot(targetDx, targetDy);
      if (dist > 4) {
        dx = (targetDx / dist) * Math.min(1, dist / 20);
        dy = (targetDy / dist) * Math.min(1, dist / 20);
      }
    }

    // Normalize diagonal speed
    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    // Smooth banking roll animation
    if (dx < -0.1) {
      this.roll = Math.max(this.roll - 0.25, -1);
    } else if (dx > 0.1) {
      this.roll = Math.min(this.roll + 0.25, 1);
    } else {
      this.roll *= 0.75;
    }

    this.playerX += dx * planeCfg.speed;
    this.playerY += dy * planeCfg.speed;

    // Clamp boundaries
    this.playerX = Math.max(24, Math.min(CANVAS_WIDTH - 24, this.playerX));
    this.playerY = Math.max(48, Math.min(CANVAS_HEIGHT - 48, this.playerY));
  }

  private updatePlayerWeapons() {
    const planeCfg = PLANES[this.planeType];
    const isFireHeld = this.keys['KeyZ'] || this.keys['Space'] || this.keys['KeyJ'] || this.autoFire;

    if (isFireHeld) {
      this.isCharging = true;
      this.chargeFrames = Math.min(this.chargeFrames + 1, MAX_CHARGE_FRAMES);

      // Play charge sound
      const ratio = this.chargeFrames / MAX_CHARGE_FRAMES;
      sound.updateChargeSound(true, ratio);

      // Normal continuous shooting while holding
      if (this.shootCooldown <= 0) {
        this.firePlayerBullets();
        this.shootCooldown = planeCfg.fireRate;
      }
    } else {
      // Released Fire Button!
      sound.updateChargeSound(false, 0);
      if (this.isCharging && this.chargeFrames >= MAX_CHARGE_FRAMES) {
        this.triggerLightningAttack();
      }
      this.isCharging = false;
      this.chargeFrames = 0;
    }

    if (this.shootCooldown > 0) this.shootCooldown--;

    // Bomb key trigger
    if (this.keys['KeyX'] || this.keys['KeyK']) {
      this.keys['KeyX'] = false;
      this.keys['KeyK'] = false;
      this.triggerBomb();
    }
  }

  private firePlayerBullets() {
    const planeCfg = PLANES[this.planeType];
    sound.playShoot(this.planeType);
    this.stats.shotsFired++;

    const baseDmg = planeCfg.shotPower;

    if (this.planeType === 'HAWKTAIL') {
      // Twin vulcan cannons + wing pods
      if (this.powerLevel === 1) {
        this.spawnBullet(this.playerX - 7, this.playerY - 20, 0, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
        this.spawnBullet(this.playerX + 7, this.playerY - 20, 0, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
      } else if (this.powerLevel === 2) {
        this.spawnBullet(this.playerX - 9, this.playerY - 20, -0.8, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
        this.spawnBullet(this.playerX - 3, this.playerY - 24, 0, -16, 3.5, baseDmg * 1.2, '#ffffff', '#00d2ff');
        this.spawnBullet(this.playerX + 3, this.playerY - 24, 0, -16, 3.5, baseDmg * 1.2, '#ffffff', '#00d2ff');
        this.spawnBullet(this.playerX + 9, this.playerY - 20, 0.8, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
      } else if (this.powerLevel >= 3) {
        this.spawnBullet(this.playerX - 16, this.playerY - 14, -2.0, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
        this.spawnBullet(this.playerX - 6, this.playerY - 24, -0.6, -16, 3.5, baseDmg * 1.2, '#ffffff', '#00d2ff');
        this.spawnBullet(this.playerX + 6, this.playerY - 24, 0.6, -16, 3.5, baseDmg * 1.2, '#ffffff', '#00d2ff');
        this.spawnBullet(this.playerX + 16, this.playerY - 14, 2.0, -15, 3, baseDmg, '#00d2ff', '#00f0ff');
        if (this.powerLevel === 4) {
          // Extra high-velocity central armor-piercer
          this.spawnBullet(this.playerX, this.playerY - 30, 0, -18, 5, baseDmg * 1.8, '#ffd700', '#ff9900', true);
        }
      }
    } else if (this.planeType === 'KESTREL') {
      // Wide fan spread shot
      const count = this.powerLevel === 1 ? 3 : this.powerLevel === 2 ? 5 : this.powerLevel === 3 ? 7 : 9;
      const spreadAngle = (count - 1) * 6;
      const startAngle = -spreadAngle / 2;
      for (let i = 0; i < count; i++) {
        const deg = startAngle + i * 6;
        const rad = (deg * Math.PI) / 180;
        const spd = 15;
        this.spawnBullet(
          this.playerX + Math.sin(rad) * 10,
          this.playerY - 22,
          Math.sin(rad) * spd,
          -Math.cos(rad) * spd,
          2.8,
          baseDmg,
          '#70e000',
          '#38b000'
        );
      }
    } else {
      // Maplewing: heavy explosive ordnance
      const count = this.powerLevel === 1 ? 2 : this.powerLevel === 2 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 14;
        this.spawnBullet(
          this.playerX + offset,
          this.playerY - 22,
          offset * 0.08,
          -14,
          4.5,
          baseDmg * 1.3,
          '#ff9f1c',
          '#ffbf69',
          this.powerLevel >= 3
        );
      }
    }
  }

  private spawnBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    color: string,
    glowColor: string,
    piercing = false
  ) {
    this.playerBullets.push({
      id: this.nextId++,
      x,
      y,
      vx,
      vy,
      radius,
      damage,
      color,
      glowColor,
      isPlayer: true,
      piercing,
    });
  }

  private spawnEnemyBullet(x: number, y: number, vx: number, vy: number, radius = 4) {
    sound.playEnemyShoot();
    this.enemyBullets.push({
      id: this.nextId++,
      x,
      y,
      vx,
      vy,
      radius,
      damage: 1,
      color: '#ff1744',
      glowColor: '#ff5252',
      isPlayer: false,
    });
  }

  // Wave orchestrator
  private updateEnemySpawning() {
    // Stage 1 duration: 1800 frames (~30 seconds) until boss warning klaxon
    const t = this.stageTimer;

    // Small scout squad waves
    if (t < 1650 && t % 90 === 0) {
      const startX = Math.random() * (CANVAS_WIDTH - 120) + 60;
      for (let i = 0; i < 3; i++) {
        this.enemies.push({
          id: this.nextId++,
          type: 'SCOUT',
          x: startX + (i - 1) * 36,
          y: -40 - i * 28,
          vx: (Math.random() - 0.5) * 1.5,
          vy: 3.2,
          hp: 4,
          maxHp: 4,
          width: 28,
          height: 28,
          scoreValue: 200,
          shootCooldown: 40 + i * 15,
          shootInterval: 75,
        });
      }
    }

    // Twin-boom interceptors
    if (t > 200 && t < 1650 && t % 180 === 0) {
      const side = Math.random() > 0.5 ? 1 : -1;
      this.enemies.push({
        id: this.nextId++,
        type: 'TWIN_INTERCEPTOR',
        x: side > 0 ? 80 : CANVAS_WIDTH - 80,
        y: -50,
        vx: side * -0.6,
        vy: 2.2,
        hp: 22,
        maxHp: 22,
        width: 44,
        height: 36,
        scoreValue: 800,
        shootCooldown: 50,
        shootInterval: 50,
      });
    }

    // Naval Corvette Warship sailing up the deep water channel
    if (t > 400 && t < 1550 && t % 360 === 0) {
      this.enemies.push({
        id: this.nextId++,
        type: 'NAVAL_CORVETTE',
        x: Math.random() * (CANVAS_WIDTH - 160) + 80,
        y: -80,
        vx: 0,
        vy: 1.1,
        hp: 40,
        maxHp: 40,
        width: 40,
        height: 70,
        scoreValue: 1500,
        shootCooldown: 45,
        shootInterval: 60,
        isSurface: true,
      });
    }

    // Heavy Bomber
    if (t > 700 && t < 1600 && t % 420 === 0) {
      this.enemies.push({
        id: this.nextId++,
        type: 'HEAVY_BOMBER',
        x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 100,
        y: -90,
        vx: 0,
        vy: 1.0,
        hp: 75,
        maxHp: 75,
        width: 80,
        height: 60,
        scoreValue: 2500,
        shootCooldown: 30,
        shootInterval: 45,
      });
    }

    // Boss Warning Sound & Countdown at 1650 frames (~27.5s)
    if (t === 1650) {
      sound.playBossWarning();
      this.warningTimer = 180;
    }

    // Boss Arrival at frame 1800 (~30s)
    if (t === 1800 && !this.boss) {
      this.boss = {
        x: CANVAS_WIDTH / 2,
        y: -140,
        targetY: 135,
        hp: 550,
        maxHp: 550,
        phase: 1,
        turrets: [
          { id: 'left_wing', relX: -85, relY: -15, hp: 60, maxHp: 60, angle: 0, cooldown: 40, destroyed: false },
          { id: 'right_wing', relX: 85, relY: -15, hp: 60, maxHp: 60, angle: 0, cooldown: 50, destroyed: false },
        ],
        timer: 0,
        attackTimer: 0,
        isEnraged: false,
        width: 280,
        height: 120,
      };
    }
  }

  private updateBoss() {
    if (!this.boss) return;
    const b = this.boss;
    b.timer++;

    // Entrance descent
    if (b.y < b.targetY) {
      b.y += 1.6;
    } else {
      // Gentle floating sway
      b.x = CANVAS_WIDTH / 2 + Math.sin(b.timer * 0.02) * 55;
    }

    // Check enrage state (< 35% HP)
    if (b.hp < b.maxHp * 0.35 && !b.isEnraged) {
      b.isEnraged = true;
      sound.playBossWarning();
      this.shakeAmount = 14;
    }

    // Update Boss AA Turrets
    b.turrets.forEach(t => {
      if (t.destroyed) return;
      const tx = b.x + t.relX;
      const ty = b.y + t.relY;
      t.angle = Math.atan2(this.playerY - ty, this.playerX - tx) - Math.PI / 2;

      t.cooldown--;
      if (t.cooldown <= 0 && b.y >= b.targetY) {
        const aimAngle = Math.atan2(this.playerY - ty, this.playerX - tx);
        const spd = 3.8;
        this.spawnEnemyBullet(tx, ty, Math.cos(aimAngle) * spd, Math.sin(aimAngle) * spd, 4);
        t.cooldown = b.isEnraged ? 35 : 55;
      }
    });

    // Boss Main Reactor Cannon Attacks
    b.attackTimer++;
    const interval = b.isEnraged ? 45 : 75;

    if (b.attackTimer % interval === 0 && b.y >= b.targetY) {
      if (b.isEnraged) {
        // Enraged: 12-way radial star burst!
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12 + (b.timer * 0.05);
          this.spawnEnemyBullet(b.x, b.y + 20, Math.cos(ang) * 3.5, Math.sin(ang) * 3.5, 4.5);
        }
      } else {
        // Phase 1/2: 5-way aimed spread
        const baseAng = Math.atan2(this.playerY - (b.y + 20), this.playerX - b.x);
        for (let i = -2; i <= 2; i++) {
          const ang = baseAng + i * 0.22;
          this.spawnEnemyBullet(b.x, b.y + 20, Math.cos(ang) * 3.4, Math.sin(ang) * 3.4, 4);
        }
      }
    }

    // Boss Defeated!
    if (b.hp <= 0) {
      sound.playExplosion('boss');
      this.shakeAmount = 30;
      this.stats.bossDestroyed = true;
      this.score += 25000;
      this.createFloatingText(b.x, b.y, '+25,000 BOSS CLEAR', '#ffd700');

      // Drop massive fountain of medals and powerups
      for (let i = -3; i <= 3; i++) {
        this.pickups.push({
          id: this.nextId++,
          x: b.x + i * 25,
          y: b.y + Math.abs(i) * 10,
          vy: 1.5,
          kind: 'MEDAL',
          medalTier: 5,
          bounceTimer: i * 5,
        });
      }
      this.pickups.push({
        id: this.nextId++,
        x: b.x - 40,
        y: b.y,
        vy: 1.5,
        kind: 'P',
        medalTier: 1,
        bounceTimer: 0,
      });
      this.pickups.push({
        id: this.nextId++,
        x: b.x + 40,
        y: b.y,
        vy: 1.5,
        kind: 'B',
        medalTier: 1,
        bounceTimer: 0,
      });

      // Chain explosions
      for (let i = 0; i < 20; i++) {
        setTimeout(() => {
          this.createExplosion(
            b.x + (Math.random() - 0.5) * 180,
            b.y + (Math.random() - 0.5) * 80,
            'large'
          );
        }, i * 60);
      }

      this.boss = null;

      // Stage Clear Victory Transition
      setTimeout(() => {
        this.setState('STAGE_CLEAR');
      }, 1800);
    }
  }

  private updateProjectiles() {
    // 1. Player bullets update & hit detection
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      if (!b) continue;
      b.x += b.vx;
      b.y += b.vy;

      let bulletHit = false;

      // Check hit against regular enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const en = this.enemies[j];
        if (!en) continue;
        const hitDist = Math.max(en.width, en.height) / 2 + b.radius;
        if (Math.hypot(b.x - en.x, b.y - en.y) < hitDist) {
          en.hp -= b.damage;
          this.stats.shotsHit++;
          this.createSpark(b.x, b.y, b.glowColor);

          if (!b.piercing) {
            this.playerBullets.splice(i, 1);
            bulletHit = true;
          }

          if (en.hp <= 0) {
            this.destroyEnemy(en);
          }
          break;
        }
      }

      if (bulletHit) continue;

      // Check hit against Boss Turrets & Hull
      if (this.boss) {
        const boss = this.boss;
        // Check turrets first
        for (const t of boss.turrets) {
          if (!t.destroyed) {
            const tx = boss.x + t.relX;
            const ty = boss.y + t.relY;
            if (Math.hypot(b.x - tx, b.y - ty) < 18) {
              t.hp -= b.damage;
              this.stats.shotsHit++;
              this.createSpark(b.x, b.y, '#ffd600');
              if (!b.piercing) {
                this.playerBullets.splice(i, 1);
                bulletHit = true;
              }
              if (t.hp <= 0) {
                t.destroyed = true;
                sound.playExplosion('large');
                this.score += 2000;
                this.createFloatingText(tx, ty, '+2000 TURRET DESTROYED', '#ffeb3b');
                this.createExplosion(tx, ty, 'large');
              }
              break;
            }
          }
        }

        if (bulletHit) continue;

        // Check main boss hull / core
        if (Math.hypot(b.x - boss.x, b.y - (boss.y + 10)) < 65) {
          boss.hp -= b.damage;
          this.stats.shotsHit++;
          this.createSpark(b.x, b.y, '#ff1744');
          if (!b.piercing) {
            this.playerBullets.splice(i, 1);
            bulletHit = true;
          }
        }
      }

      if (bulletHit) continue;

      // Out of bounds cleanup
      if (b.y < -30 || b.y > CANVAS_HEIGHT + 30 || b.x < -30 || b.x > CANVAS_WIDTH + 30) {
        this.playerBullets.splice(i, 1);
      }
    }

    // 2. Enemy bullets update & player collision
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      if (!eb) continue;
      eb.x += eb.vx;
      eb.y += eb.vy;

      // Player hit check
      if (this.invulnerableTimer <= 0) {
        const dist = Math.hypot(eb.x - this.playerX, eb.y - this.playerY);
        if (dist < 12) {
          this.onPlayerHit();
          break; // Stop bullet loop because onPlayerHit() cleanses/modifies this.enemyBullets
        }
      }

      // Cleanup
      if (eb.y > CANVAS_HEIGHT + 30 || eb.y < -30 || eb.x < -30 || eb.x > CANVAS_WIDTH + 30) {
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  private onPlayerHit() {
    this.playerLives--;
    sound.playExplosion('large');
    this.shakeAmount = 22;

    this.createExplosion(this.playerX, this.playerY, 'large');
    this.powerLevel = Math.max(1, this.powerLevel - 1);
    this.medalChainTier = 1; // Reset medal multiplier
    this.invulnerableTimer = 150;

    // Erase immediate bullet clusters to give breathing room
    this.enemyBullets = this.enemyBullets.filter(b => b && Math.hypot(b.x - this.playerX, b.y - this.playerY) > 80);

    if (this.playerLives < 0) {
      this.setState('GAME_OVER');
      sound.stopBGM();
    }
  }

  private destroyEnemy(enemy: Enemy) {
    if (!enemy) return;
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }

    this.stats.enemiesDestroyed++;
    this.score += enemy.scoreValue;
    this.createExplosion(enemy.x, enemy.y, enemy.type === 'HEAVY_BOMBER' ? 'large' : 'medium');

    // Chance to drop powerups
    const dropRoll = Math.random();
    if (dropRoll < 0.28) {
      let kind: 'P' | 'B' | 'MEDAL' = 'MEDAL';
      if (dropRoll < 0.08) kind = 'P';
      else if (dropRoll < 0.12) kind = 'B';

      this.pickups.push({
        id: this.nextId++,
        x: enemy.x,
        y: enemy.y,
        vy: 1.6,
        kind,
        medalTier: this.medalChainTier,
        bounceTimer: 0,
      });
    }
  }

  private updateEntities() {
    // 1. Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (!en) continue;
      en.x += en.vx;
      en.y += en.vy;

      // Scout weaving path
      if (en.type === 'SCOUT') {
        en.x += Math.sin(en.y * 0.04) * 2;
      }

      // Shooting logic
      en.shootCooldown--;
      if (en.shootCooldown <= 0 && en.y > 40 && en.y < CANVAS_HEIGHT - 80) {
        const aimAngle = Math.atan2(this.playerY - en.y, this.playerX - en.x);
        const bulletSpeed = en.type === 'SCOUT' ? 3.6 : 3.2;
        this.spawnEnemyBullet(en.x, en.y + 10, Math.cos(aimAngle) * bulletSpeed, Math.sin(aimAngle) * bulletSpeed, 4);
        en.shootCooldown = en.shootInterval;
      }

      // Enemy ramming into player
      if (this.invulnerableTimer <= 0 && Math.hypot(en.x - this.playerX, en.y - this.playerY) < 22) {
        this.onPlayerHit();
        en.hp = 0;
        this.destroyEnemy(en);
        continue;
      }

      // Out of screen bottom
      if (en.y > CANVAS_HEIGHT + 60) {
        this.enemies.splice(i, 1);
      }
    }

    // 2. Update Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const it = this.pickups[i];
      if (!it) continue;
      it.y += it.vy;
      it.bounceTimer++;

      // Collect item check
      const dist = Math.hypot(it.x - this.playerX, it.y - this.playerY);
      if (dist < 28) {
        if (it.kind === 'P') {
          this.powerLevel = Math.min(MAX_POWER_LEVEL, this.powerLevel + 1);
          sound.playItemPickup('P');
          this.createFloatingText(it.x, it.y, 'POWER UP!', '#ff3366');
          this.score += 500;
        } else if (it.kind === 'B') {
          this.playerBombs = Math.min(6, this.playerBombs + 1);
          sound.playItemPickup('B');
          this.createFloatingText(it.x, it.y, 'BOMB +1', '#00f0ff');
          this.score += 1000;
        } else {
          // Medal collected!
          this.stats.medalsCollected++;
          const scoreAdd = MEDAL_SCORES[it.medalTier - 1] || 100;
          this.score += scoreAdd;
          sound.playItemPickup('MEDAL', it.medalTier);
          this.createFloatingText(it.x, it.y, `+${scoreAdd}`, '#ffd700');

          // Increase chain tier for consecutive medals (max 5)
          this.medalChainTier = Math.min(5, this.medalChainTier + 1);
        }

        this.pickups.splice(i, 1);
        continue;
      }

      if (it.y > CANVAS_HEIGHT + 40) {
        // Dropped a medal: resets chain tier back to bronze!
        if (it.kind === 'MEDAL') {
          this.medalChainTier = 1;
        }
        this.pickups.splice(i, 1);
      }
    }

    // 3. Lightning bolts decay
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const lb = this.lightningBolts[i];
      if (!lb) {
        this.lightningBolts.splice(i, 1);
        continue;
      }
      lb.life--;
      if (lb.life <= 0) {
        this.lightningBolts.splice(i, 1);
      }
    }

    // 4. Shockwaves expanding
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      if (!sw) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      sw.radius += 16;
      if (sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    // 5. Particles update
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.alpha = p.life / p.maxLife;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // 6. Floating texts update
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      if (!ft) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 1.2;
      ft.life--;
      ft.alpha = ft.life / 40;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private createExplosion(x: number, y: number, scale: 'small' | 'medium' | 'large' | 'boss') {
    sound.playExplosion(scale);
    const count = scale === 'boss' ? 45 : scale === 'large' ? 28 : scale === 'medium' ? 16 : 8;
    const colors = ['#ffffff', '#ffeb3b', '#ff9800', '#f44336', '#d32f2f'];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * (scale === 'boss' ? 7 : 4.5) + 0.5;
      const life = Math.floor(Math.random() * 20) + 15;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life,
        maxLife: life,
        shape: Math.random() > 0.4 ? 'square' : 'spark',
      });
    }
  }

  private createSpark(x: number, y: number, color: string) {
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 3 + 1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2,
        color,
        alpha: 1,
        life: 12,
        maxLife: 12,
        shape: 'spark',
      });
    }
  }

  private createFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      id: this.nextId++,
      x,
      y,
      text,
      color,
      alpha: 1,
      life: 40,
    });
  }

  // Main Render Frame
  public render() {
    this.ctx.save();

    // Camera shake translation
    if (this.shakeAmount > 0) {
      const sx = (Math.random() - 0.5) * this.shakeAmount;
      const sy = (Math.random() - 0.5) * this.shakeAmount;
      this.ctx.translate(sx, sy);
    }

    // 1. Background
    this.renderer.drawBackground(this.ctx);

    // 2. Pickups
    this.pickups.forEach(it => {
      if (it) this.renderer.drawPickup(this.ctx, it);
    });

    // 3. Enemies
    this.enemies.forEach(en => {
      if (en) this.renderer.drawEnemy(this.ctx, en);
    });

    // 4. Boss
    if (this.boss) {
      this.renderer.drawBoss(this.ctx, this.boss);
    }

    // 5. Bullets
    this.playerBullets.forEach(b => {
      if (b) this.renderer.drawBullet(this.ctx, b);
    });
    this.enemyBullets.forEach(b => {
      if (b) this.renderer.drawBullet(this.ctx, b);
    });

    // 6. Lightning lock-on strikes
    this.lightningBolts.forEach(bolt => {
      if (bolt) this.renderer.drawLightning(this.ctx, bolt);
    });

    // 7. Shockwaves
    this.shockwaves.forEach(sw => {
      if (sw) this.renderer.drawShockwave(this.ctx, sw);
    });

    // 8. Player Aircraft
    if (this.state === 'PLAYING') {
      const chargeRatio = this.chargeFrames / MAX_CHARGE_FRAMES;
      this.renderer.drawPlayer(
        this.ctx,
        this.planeType,
        this.playerX,
        this.playerY,
        this.roll,
        this.invulnerableTimer > 0,
        chargeRatio
      );
    }

    // 9. Particles
    this.particles.forEach(p => {
      if (p) this.renderer.drawParticle(this.ctx, p);
    });

    // 10. Floating bonus texts
    this.floatingTexts.forEach(ft => {
      if (ft) this.renderer.drawFloatingText(this.ctx, ft);
    });

    // 11. Boss Warning Banner
    if (this.warningTimer > 0 && Math.floor(Date.now() / 200) % 2 === 0) {
      this.ctx.fillStyle = 'rgba(255, 0, 50, 0.4)';
      this.ctx.fillRect(0, CANVAS_HEIGHT / 2 - 40, CANVAS_WIDTH, 80);
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '900 22px "Chakra Petch", Impact';
      this.ctx.textAlign = 'center';
      this.ctx.shadowColor = '#ff0033';
      this.ctx.shadowBlur = 12;
      this.ctx.fillText('! WARNING: ENEMY FLAGSHIP APPROACHING !', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 8);
    }

    this.ctx.restore();
  }

  // Start animation loop
  public run() {
    const loop = () => {
      this.update();
      this.render();
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  public destroy() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    sound.stopBGM();
  }
}
