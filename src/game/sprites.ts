import { PlaneType, Enemy, Boss, PickupItem, Bullet, LightningTarget, Shockwave, Particle, FloatingText } from '../types/game';
import { CANVAS_WIDTH, CANVAS_HEIGHT, MEDAL_COLORS, MEDAL_SCORES } from './constants';

export class SpriteRenderer {
  // Background layer positions
  private oceanOffset = 0;
  private waveOffset = 0;
  private cloudOffset1 = 0;
  private cloudOffset2 = 0;
  private islands = [
    { x: 90, y: 120, r: 65, color: '#1e4822', innerColor: '#2d6a32' },
    { x: 380, y: -240, r: 85, color: '#193f1d', innerColor: '#24592a' },
    { x: 210, y: -620, r: 50, color: '#204a24', innerColor: '#306e36' },
    { x: 60, y: -980, r: 75, color: '#1b431e', innerColor: '#265d2c' },
  ];

  public updateBackground(speedMultiplier = 1.0) {
    this.oceanOffset = (this.oceanOffset + 1.2 * speedMultiplier) % 80;
    this.waveOffset = (this.waveOffset + 0.8 * speedMultiplier) % 40;
    this.cloudOffset1 = (this.cloudOffset1 + 2.4 * speedMultiplier) % CANVAS_HEIGHT;
    this.cloudOffset2 = (this.cloudOffset2 + 3.8 * speedMultiplier) % CANVAS_HEIGHT;

    this.islands.forEach(isl => {
      isl.y += 1.2 * speedMultiplier;
      if (isl.y > CANVAS_HEIGHT + 150) {
        isl.y = -220;
        isl.x = Math.random() * (CANVAS_WIDTH - 140) + 70;
      }
    });
  }

  public drawBackground(ctx: CanvasRenderingContext2D) {
    // 1. Deep Pacific Ocean
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    oceanGrad.addColorStop(0, '#061a2e');
    oceanGrad.addColorStop(0.5, '#0a2745');
    oceanGrad.addColorStop(1, '#0e3359');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 2. Water Caustics / Wave ripples
    ctx.strokeStyle = 'rgba(56, 125, 189, 0.25)';
    ctx.lineWidth = 1.5;
    for (let y = this.oceanOffset - 40; y < CANVAS_HEIGHT + 40; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
        const wave = Math.sin((x + this.waveOffset * 3) * 0.05) * 4;
        ctx.quadraticCurveTo(x + 16, y + wave + 4, x + 32, y + wave);
      }
      ctx.stroke();
    }

    // 3. Islands with beach shores
    this.islands.forEach(isl => {
      ctx.save();
      // Sandy coral rim
      ctx.fillStyle = '#bfa760';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, isl.r + 8, 0, Math.PI * 2);
      ctx.fill();

      // Dense tropical canopy
      ctx.fillStyle = isl.color;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2);
      ctx.fill();

      // Ridge highlight
      ctx.fillStyle = isl.innerColor;
      ctx.beginPath();
      ctx.arc(isl.x - 12, isl.y - 12, isl.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 4. Parallax Cloud Layer 1 (Lower translucent layer)
    ctx.fillStyle = 'rgba(235, 245, 255, 0.07)';
    for (let i = 0; i < 3; i++) {
      const cy = (this.cloudOffset1 + i * 260) % (CANVAS_HEIGHT + 200) - 100;
      const cx = 80 + i * 140;
      ctx.beginPath();
      ctx.arc(cx, cy, 75, 0, Math.PI * 2);
      ctx.arc(cx + 40, cy - 15, 60, 0, Math.PI * 2);
      ctx.arc(cx - 35, cy + 10, 50, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Parallax Cloud Layer 2 (Upper wispy fast layer)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let i = 0; i < 2; i++) {
      const cy = (this.cloudOffset2 + i * 360) % (CANVAS_HEIGHT + 240) - 120;
      const cx = 130 + i * 200;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.arc(cx + 60, cy - 25, 70, 0, Math.PI * 2);
      ctx.arc(cx - 50, cy + 15, 65, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw Player Aircraft based on selected plane and bank angle
  public drawPlayer(
    ctx: CanvasRenderingContext2D,
    planeType: PlaneType,
    x: number,
    y: number,
    roll: number, // -1 (left bank) to 1 (right bank)
    isInvulnerable: boolean,
    chargeRatio: number
  ) {
    if (isInvulnerable && Math.floor(Date.now() / 60) % 2 === 0) return;

    ctx.save();
    ctx.translate(x, y);

    // Roll scale squish to simulate 3D banking
    const rollScale = 1 - Math.abs(roll) * 0.35;
    ctx.scale(rollScale, 1);
    ctx.rotate(roll * 0.12);

    // Afterburner jet flames
    const flameH = 14 + Math.random() * 8;
    const flameGrad = ctx.createLinearGradient(0, 15, 0, 15 + flameH);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.3, '#ffcc00');
    flameGrad.addColorStop(0.7, '#ff3b30');
    flameGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = flameGrad;

    if (planeType === 'LIGHTNING') {
      // Twin-boom twin jets
      ctx.fillRect(-16, 20, 5, flameH);
      ctx.fillRect(11, 20, 5, flameH);
      this.drawP38(ctx);
    } else if (planeType === 'SHINDEN') {
      // Pusher propeller engine at the rear
      ctx.fillRect(-4, 22, 8, flameH + 4);
      this.drawShinden(ctx);
    } else {
      // DH.98 Mosquito twin nacelle engines
      ctx.fillRect(-18, 18, 6, flameH);
      ctx.fillRect(12, 18, 6, flameH);
      this.drawMosquito(ctx);
    }

    // Charging Lightning Aura
    if (chargeRatio > 0.05) {
      ctx.save();
      const auraRadius = 28 + chargeRatio * 14;
      const isMax = chargeRatio >= 1.0;

      // Glow halo
      ctx.strokeStyle = isMax ? '#00ffff' : 'rgba(0, 210, 255, 0.7)';
      ctx.lineWidth = isMax ? 3 : 1.5;
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = isMax ? 16 : 8;

      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Crackling lightning mini-arcs around ship
      const arcCount = isMax ? 6 : 3;
      for (let i = 0; i < arcCount; i++) {
        const ang = (Date.now() * 0.01 + i * (Math.PI * 2 / arcCount)) % (Math.PI * 2);
        const r1 = auraRadius - 6;
        const r2 = auraRadius + 8 + Math.random() * 6;
        const x1 = Math.cos(ang) * r1;
        const y1 = Math.sin(ang) * r1;
        const x2 = Math.cos(ang + 0.3) * r2;
        const y2 = Math.sin(ang + 0.3) * r2;

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo((x1 + x2) / 2 + (Math.random() - 0.5) * 8, (y1 + y2) / 2 + (Math.random() - 0.5) * 8);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // P-38 Lightning: Iconic twin booms, central pod, twin tailfins
  private drawP38(ctx: CanvasRenderingContext2D) {
    // Twin Booms (Port & Starboard)
    ctx.fillStyle = '#3c4f5c';
    ctx.fillRect(-18, -12, 8, 36);
    ctx.fillRect(10, -12, 8, 36);

    // Wings
    ctx.fillStyle = '#4a5f6e';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(34, 4);
    ctx.lineTo(32, 14);
    ctx.lineTo(-32, 14);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();

    // Central Pod / Cockpit
    ctx.fillStyle = '#546b7a';
    ctx.beginPath();
    ctx.ellipse(0, -4, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red wingtips (Capcom 19XX insignia)
    ctx.fillStyle = '#e63946';
    ctx.fillRect(28, 2, 6, 8);
    ctx.fillRect(-34, 2, 6, 8);

    // Twin Tail Horizontal Stabilizer
    ctx.fillStyle = '#3c4f5c';
    ctx.fillRect(-18, 22, 36, 4);

    // Glass Canopy
    ctx.fillStyle = '#a8dadc';
    ctx.beginPath();
    ctx.ellipse(0, -8, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -14, 2, 8);
  }

  // J7W Shinden: Forward canards, swept wings, pusher-prop rear
  private drawShinden(ctx: CanvasRenderingContext2D) {
    // Main swept delta wings
    ctx.fillStyle = '#2d5a37';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(32, 16);
    ctx.lineTo(26, 24);
    ctx.lineTo(0, 18);
    ctx.lineTo(-26, 24);
    ctx.lineTo(-32, 16);
    ctx.closePath();
    ctx.fill();

    // Forward Canards (Foreplane)
    ctx.fillStyle = '#3b7549';
    ctx.beginPath();
    ctx.moveTo(-16, -20);
    ctx.lineTo(16, -20);
    ctx.lineTo(12, -15);
    ctx.lineTo(-12, -15);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    ctx.fillStyle = '#376843';
    ctx.beginPath();
    ctx.ellipse(0, -2, 8, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hinomaru Red Roundels
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.arc(20, 12, 5, 0, Math.PI * 2);
    ctx.arc(-20, 12, 5, 0, Math.PI * 2);
    ctx.fill();

    // Canopy
    ctx.fillStyle = '#90e0ef';
    ctx.beginPath();
    ctx.ellipse(0, -6, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // DH.98 Mosquito: Broad wooden wings, streamlined nose, heavy twin nacelles
  private drawMosquito(ctx: CanvasRenderingContext2D) {
    // Engine nacelles
    ctx.fillStyle = '#483c32';
    ctx.fillRect(-20, -14, 10, 32);
    ctx.fillRect(10, -14, 10, 32);

    // Thick main wing
    ctx.fillStyle = '#5c4d3f';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(36, 6);
    ctx.lineTo(34, 16);
    ctx.lineTo(0, 12);
    ctx.lineTo(-34, 16);
    ctx.lineTo(-36, 6);
    ctx.closePath();
    ctx.fill();

    // Central fuselage
    ctx.fillStyle = '#6b5b4c';
    ctx.beginPath();
    ctx.ellipse(0, -2, 11, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Yellow identification wing stripes
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(-30, 4, 4, 8);
    ctx.fillRect(26, 4, 4, 8);

    // Glass Greenhouse Cockpit
    ctx.fillStyle = '#caf0f8';
    ctx.beginPath();
    ctx.ellipse(0, -8, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw Enemies
  public drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    if (enemy.type === 'SCOUT') {
      // Crimson Scout Fighter
      ctx.fillStyle = '#c1121f';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(16, -12);
      ctx.lineTo(0, -7);
      ctx.lineTo(-16, -12);
      ctx.closePath();
      ctx.fill();

      // Wing markings
      ctx.fillStyle = '#780000';
      ctx.fillRect(-14, -10, 4, 8);
      ctx.fillRect(10, -10, 4, 8);
      // Yellow cockpit
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(-2, 2, 4, 6);
    } else if (enemy.type === 'TWIN_INTERCEPTOR') {
      // Heavy Twin-Boom Interceptor
      ctx.fillStyle = '#495057';
      ctx.fillRect(-22, -8, 7, 28);
      ctx.fillRect(15, -8, 7, 28);
      ctx.fillStyle = '#6c757d';
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.lineTo(26, -4);
      ctx.lineTo(-26, -4);
      ctx.closePath();
      ctx.fill();
      // Yellow engine tips
      ctx.fillStyle = '#ffd60a';
      ctx.fillRect(-22, 16, 7, 4);
      ctx.fillRect(15, 16, 7, 4);
    } else if (enemy.type === 'HEAVY_BOMBER') {
      // 4-Engine Flying Fortress Bomber
      ctx.fillStyle = '#2b4129';
      // Wingspan
      ctx.fillRect(-48, -10, 96, 18);
      // Hull
      ctx.fillStyle = '#1e331c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      // 4 Yellow Propeller Spinners
      ctx.fillStyle = '#ffd166';
      [-36, -18, 18, 36].forEach(px => {
        ctx.fillRect(px - 3, 6, 6, 6);
      });
      // Glass Turret Nose
      ctx.fillStyle = '#90e0ef';
      ctx.beginPath();
      ctx.arc(0, 32, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'ROCKET_DIVE') {
      // Swept wing Me-163 rocket plane
      ctx.fillStyle = '#0077b6';
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(20, -14);
      ctx.lineTo(0, -6);
      ctx.lineTo(-20, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-2, -6, 4, 12);
    } else if (enemy.type === 'NAVAL_CORVETTE') {
      // Surface Corvette Gunboat in Water
      // Water wake
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.moveTo(-16, -30);
      ctx.lineTo(-26, -55);
      ctx.lineTo(-12, -45);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -30);
      ctx.lineTo(26, -55);
      ctx.lineTo(12, -45);
      ctx.fill();

      // Armored warship hull
      ctx.fillStyle = '#343a40';
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.lineTo(18, 10);
      ctx.lineTo(16, -35);
      ctx.lineTo(-16, -35);
      ctx.lineTo(-18, 10);
      ctx.closePath();
      ctx.fill();

      // Deck superstructure
      ctx.fillStyle = '#495057';
      ctx.fillRect(-10, -20, 20, 32);

      // Rotating Gun Turrets
      ctx.fillStyle = '#212529';
      ctx.beginPath();
      ctx.arc(0, -8, 8, 0, Math.PI * 2);
      ctx.arc(0, 14, 7, 0, Math.PI * 2);
      ctx.fill();
      // Gun Barrels
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 4);
      ctx.stroke();
    }

    // Health bar for heavier enemies
    if (enemy.maxHp > 8 && enemy.hp < enemy.maxHp) {
      const barW = Math.min(enemy.width, 48);
      const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(-barW / 2, -enemy.height / 2 - 10, barW, 4);
      ctx.fillStyle = hpRatio > 0.4 ? '#00e676' : '#ff1744';
      ctx.fillRect(-barW / 2, -enemy.height / 2 - 10, barW * hpRatio, 4);
    }

    ctx.restore();
  }

  // Draw Multi-Phase Airborne Battleship Boss
  public drawBoss(ctx: CanvasRenderingContext2D, boss: Boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Enraged emergency flashing hull glow
    if (boss.isEnraged && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.shadowColor = '#ff0033';
      ctx.shadowBlur = 24;
    }

    // 1. Massive Flying Battleship Armor Wings
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.moveTo(0, 75);
    ctx.lineTo(160, -25);
    ctx.lineTo(145, -65);
    ctx.lineTo(60, -50);
    ctx.lineTo(0, -35);
    ctx.lineTo(-60, -50);
    ctx.lineTo(-145, -65);
    ctx.lineTo(-160, -25);
    ctx.closePath();
    ctx.fill();

    // 2. Heavy Armor Plating Layer
    ctx.fillStyle = '#37474f';
    ctx.fillRect(-110, -35, 220, 36);

    // 3. Engine Thrusters / Jet Pods
    ctx.fillStyle = '#ff5722';
    [-115, -75, 75, 115].forEach(ex => {
      ctx.fillRect(ex - 8, -68, 16, 6);
      // Thrust flame
      const thrusterH = 12 + Math.random() * 8;
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(ex - 5, -68 - thrusterH, 10, thrusterH);
      ctx.fillStyle = '#ff5722';
    });

    // 4. Destructible AA Gun Turrets
    boss.turrets.forEach(t => {
      ctx.save();
      ctx.translate(t.relX, t.relY);
      if (t.destroyed) {
        // Destroyed crater with smoke
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Active Gun Turret Base
        ctx.fillStyle = '#455a64';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();

        // Gun Barrel pointing in angle
        ctx.rotate(t.angle);
        ctx.fillStyle = '#212121';
        ctx.fillRect(-3, 0, 6, 16);

        // Turret HP ring
        const tRatio = t.hp / t.maxHp;
        ctx.strokeStyle = tRatio > 0.4 ? '#4caf50' : '#f44336';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2 * tRatio);
        ctx.stroke();
      }
      ctx.restore();
    });

    // 5. Central Reactor / Destructive Core
    const hpRatio = boss.hp / boss.maxHp;
    ctx.save();
    // Core housing
    ctx.fillStyle = '#1c2833';
    ctx.beginPath();
    ctx.arc(0, 18, 24, 0, Math.PI * 2);
    ctx.fill();

    // Reactor Core Glow
    const coreGrad = ctx.createRadialGradient(0, 18, 2, 0, 18, 22);
    if (boss.isEnraged) {
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.5, '#ff1744');
      coreGrad.addColorStop(1, '#9b0000');
    } else {
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.4, '#ffd600');
      coreGrad.addColorStop(1, '#ff6d00');
    }
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Boss Identification Markings
    ctx.fillStyle = '#cfd8dc';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EX-DESTINY GOLIATHAN', 0, -20);

    // 7. Boss Health Bar (Top of Screen Bezel HUD)
    ctx.restore();

    // Screen top Boss Gauge
    ctx.save();
    const barW = 320;
    const barX = (CANVAS_WIDTH - barW) / 2;
    const barY = 48;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, 12);
    ctx.strokeStyle = '#90a4ae';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX - 2, barY - 2, barW + 4, 12);

    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    if (boss.isEnraged) {
      barGrad.addColorStop(0, '#ff1744');
      barGrad.addColorStop(1, '#ff5252');
    } else {
      barGrad.addColorStop(0, '#ff9100');
      barGrad.addColorStop(1, '#ffd600');
    }
    ctx.fillStyle = barGrad;
    ctx.fillRect(barX, barY, barW * Math.max(0, hpRatio), 8);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TARGET: DESTINY GOLIATHAN', barX, barY - 4);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(hpRatio * 100)}%`, barX + barW, barY - 4);
    ctx.restore();
  }

  // Draw Bullets
  public drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet) {
    ctx.save();
    if (bullet.isPlayer) {
      // Glowing player plasma vulcan round
      ctx.fillStyle = bullet.color;
      ctx.shadowColor = bullet.glowColor;
      ctx.shadowBlur = 8;
      ctx.fillRect(bullet.x - bullet.radius, bullet.y - bullet.radius * 2.5, bullet.radius * 2, bullet.radius * 5);
    } else {
      // 19XX Classic Glowing Orange/Red Enemy Orb Bullet
      ctx.shadowColor = bullet.glowColor;
      ctx.shadowBlur = 6;

      ctx.fillStyle = bullet.color;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Bright white core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw 19XX Signature Lightning Lock-On
  public drawLightning(ctx: CanvasRenderingContext2D, bolt: LightningTarget) {
    ctx.save();
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 14;

    // Draw main zigzag bolt
    ctx.beginPath();
    ctx.moveTo(bolt.startX, bolt.startY);

    const steps = 7;
    let currX = bolt.startX;
    let currY = bolt.startY;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const tx = bolt.startX + (bolt.targetX - bolt.startX) * t + (Math.random() - 0.5) * 36;
      const ty = bolt.startY + (bolt.targetY - bolt.startY) * t + (Math.random() - 0.5) * 20;
      ctx.lineTo(tx, ty);
      currX = tx;
      currY = ty;
    }
    ctx.lineTo(bolt.targetX, bolt.targetY);
    ctx.stroke();

    // Inner bright white electrical core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Lock-on Target Crosshair at the destination
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bolt.targetX, bolt.targetY, 18 + Math.random() * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // Draw Pickups: [P] Power, [B] Bomb, [★] Medal
  public drawPickup(ctx: CanvasRenderingContext2D, item: PickupItem) {
    ctx.save();
    ctx.translate(item.x, item.y);

    if (item.kind === 'P') {
      // Crimson Power-up capsule
      ctx.fillStyle = '#d00000';
      ctx.beginPath();
      ctx.roundRect(-12, -12, 24, 24, 4);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -12, 24, 24);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px Impact';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', 0, 0);
    } else if (item.kind === 'B') {
      // Cyan Bomb capsule
      ctx.fillStyle = '#0077b6';
      ctx.beginPath();
      ctx.roundRect(-12, -12, 24, 24, 4);
      ctx.fill();

      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -12, 24, 24);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px Impact';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', 0, 0);
    } else {
      // Rotating Multi-Tier Star Medal
      const color = MEDAL_COLORS[item.medalTier - 1] || '#ffd700';
      const bounce = Math.sin(item.bounceTimer * 0.15) * 0.3 + 0.7;
      ctx.scale(bounce, 1);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#000000';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 0);
    }
    ctx.restore();
  }

  // Draw Bomb Shockwave
  public drawShockwave(ctx: CanvasRenderingContext2D, wave: Shockwave) {
    ctx.save();
    const alpha = 1 - wave.radius / wave.maxRadius;
    ctx.strokeStyle = wave.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
    ctx.lineWidth = wave.lineWidth * alpha;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw Particle FX
  public drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    if (p.shape === 'spark') {
      ctx.fillRect(p.x - p.size, p.y - p.size / 2, p.size * 2, p.size);
    } else if (p.shape === 'smoke') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }

  // Draw Floating Score Texts (e.g. +1000, +5000)
  public drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText) {
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 12px "Chakra Petch", monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}
