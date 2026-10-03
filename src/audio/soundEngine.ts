/**
 * 19XX Arcade Web Audio Synthesizer
 * Fully self-contained synth engine delivering authentic CPS2 arcade FM tones,
 * thunder arcs, explosions, pickups, and driving retro BGM without external assets.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  private bgmTimer: number | null = null;
  private bgmStep: number = 0;
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;

  constructor() {
    // Initialized on first user interaction
  }

  public init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.8, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(val: number) {
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  // Shoot SFX tailored for each aircraft
  public playShoot(style: 'LIGHTNING' | 'SHINDEN' | 'MOSQUITO' = 'LIGHTNING') {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (style === 'LIGHTNING') {
      // Twin vulcan punch
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.07);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.07);
    } else if (style === 'SHINDEN') {
      // Fast high-pitch quad cannon
      osc.type = 'square';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
    } else {
      // Deep heavy cannon thud
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.09);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.09);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playEnemyShoot() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(550, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.08);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Continuous charging hum
  public updateChargeSound(isCharging: boolean, ratio: number) {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (isCharging) {
      if (!this.chargeOsc) {
        this.chargeOsc = this.ctx.createOscillator();
        this.chargeGain = this.ctx.createGain();

        this.chargeOsc.type = 'sawtooth';
        this.chargeOsc.frequency.setValueAtTime(140, now);
        this.chargeGain.gain.setValueAtTime(0.01, now);

        this.chargeOsc.connect(this.chargeGain);
        this.chargeGain.connect(this.sfxGain);
        this.chargeOsc.start(now);
      }

      const targetFreq = 140 + ratio * 480;
      this.chargeOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
      this.chargeGain?.gain.setTargetAtTime(0.02 + ratio * 0.08, now, 0.05);
    } else {
      if (this.chargeOsc) {
        try {
          this.chargeOsc.stop(now + 0.02);
          this.chargeOsc.disconnect();
          this.chargeGain?.disconnect();
        } catch {
          // ignore
        }
        this.chargeOsc = null;
        this.chargeGain = null;
      }
    }
  }

  // 19XX Iconic Lightning Lock-On discharge
  public playLightningRelease() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Crackling frequency sweep
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(120, now);
    osc1.frequency.linearRampToValueAtTime(1200, now + 0.15);
    osc1.frequency.exponentialRampToValueAtTime(80, now + 0.5);

    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.55);

    // Sub-bass thunder roll
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(90, now);
    subOsc.frequency.linearRampToValueAtTime(45, now + 0.4);

    subGain.gain.setValueAtTime(0.35, now);
    subGain.gain.linearRampToValueAtTime(0.001, now + 0.45);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(now);
    subOsc.stop(now + 0.45);
  }

  // Bullet cancellation chime (satisfying reward sound)
  public playBulletCancel() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1046.5, now); // C6
    osc.frequency.setValueAtTime(1318.5, now + 0.04); // E6
    osc.frequency.setValueAtTime(1567.98, now + 0.08); // G6

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Super Bomb
  public playBomb() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Siren sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(750, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.8);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.8);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.85);

    this.playExplosion('boss');
  }

  // Explosions
  public playExplosion(scale: 'small' | 'medium' | 'large' | 'boss') {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const durations = { small: 0.25, medium: 0.4, large: 0.65, boss: 1.2 };
    const dur = durations[scale];

    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoffStart = scale === 'boss' ? 240 : scale === 'large' ? 450 : scale === 'medium' ? 700 : 950;
    filter.frequency.setValueAtTime(cutoffStart, now);
    filter.frequency.linearRampToValueAtTime(40, now + dur);

    const gain = this.ctx.createGain();
    const peakGain = scale === 'boss' ? 0.6 : scale === 'large' ? 0.4 : scale === 'medium' ? 0.25 : 0.15;
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(now);
  }

  // Items
  public playItemPickup(kind: 'P' | 'B' | 'MEDAL', tier = 1) {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (kind === 'P') {
      // Weapon level up chime (arpeggio C5 -> E5 -> G5 -> C6)
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.12, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.13);
      });
    } else if (kind === 'B') {
      // Bomb pickup chord
      const freqs = [440, 554.37, 659.25];
      freqs.forEach(freq => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    } else {
      // Medal ping (higher tier = higher pitch)
      const baseFreq = 800 + tier * 250;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.08);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  }

  // Boss Klaxon Warning
  public playBossWarning() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const startTime = now + i * 0.35;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(740, startTime);
      osc.frequency.setValueAtTime(587, startTime + 0.15);

      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(startTime);
      osc.stop(startTime + 0.32);
    }
  }

  // 1-UP Fanfare
  public play1Up() {
    if (!this.ctx || this.isMuted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [330, 392, 659, 523, 587, 784];
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.12, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.12);
    });
  }

  // Authentic 19XX Style Arcade Driving Chiptune BGM
  public startBGM() {
    if (this.bgmTimer) return;
    this.init();

    // 16-step bassline and arpeggio sequence
    const bassline = [
      110, 110, 130.81, 146.83, 110, 110, 98, 87.31,
      110, 110, 164.81, 146.83, 130.81, 110, 123.47, 98
    ];
    const melody = [
      440, 0, 523.25, 587.33, 0, 440, 659.25, 587.33,
      523.25, 0, 440, 392, 440, 0, 659.25, 783.99
    ];

    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || this.isMuted || !this.bgmGain) return;
      const now = this.ctx.currentTime;
      const step = this.bgmStep % 16;

      // Bass synth
      const bassFreq = bassline[step];
      if (bassFreq > 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassG = this.ctx.createGain();
        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        bassG.gain.setValueAtTime(0.12, now);
        bassG.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        bassOsc.connect(bassG);
        bassG.connect(this.bgmGain);
        bassOsc.start(now);
        bassOsc.stop(now + 0.15);
      }

      // Snare / Hat noise beat
      if (step % 4 === 2) {
        // Snare hit
        const snareBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.08), this.ctx.sampleRate);
        const data = snareBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const snare = this.ctx.createBufferSource();
        snare.buffer = snareBuffer;
        const snareGain = this.ctx.createGain();
        snareGain.gain.setValueAtTime(0.08, now);
        snareGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        snare.connect(snareGain);
        snareGain.connect(this.bgmGain);
        snare.start(now);
      }

      // Lead melody
      const melFreq = melody[step];
      if (melFreq > 0) {
        const melOsc = this.ctx.createOscillator();
        const melG = this.ctx.createGain();
        melOsc.type = 'square';
        melOsc.frequency.setValueAtTime(melFreq, now);

        melG.gain.setValueAtTime(0.06, now);
        melG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        melOsc.connect(melG);
        melG.connect(this.bgmGain);
        melOsc.start(now);
        melOsc.stop(now + 0.17);
      }

      this.bgmStep++;
    }, 150);
  }

  public stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
