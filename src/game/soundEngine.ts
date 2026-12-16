export type GameSoundEvent =
  | 'ui_click'
  | 'renovate'
  | 'swap'
  | 'invalid'
  | 'match'
  | 'booster_create'
  | 'rocket'
  | 'bomb'
  | 'rainbow'
  | 'plane'
  | 'obstacle'
  | 'win'
  | 'lose';

const PENTATONIC_SCALE_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
];

// Warm cosmic Cmaj9 -> Am9 -> Fmaj7 -> G6 pad chords
const AMBIENT_CHORDS_HZ: number[][] = [
  [130.81, 196.0, 246.94, 293.66],
  [110.0, 164.81, 220.0, 261.63],
  [87.31, 130.81, 174.61, 220.0],
  [98.0, 146.83, 196.0, 246.94],
];

const AMBIENT_MELODY_HZ = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.0, 783.99];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicActive = false;
  private chordTimer: number | null = null;
  private melodyTimer: number | null = null;
  private chordIndex = 0;
  private melodyStep = 0;
  private autoUnlockBound = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
      const nav = navigator as unknown as {
        audioSession?: { type?: string };
      };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore if AudioSession API unavailable
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    return this.ctx;
  }

  public initAutoUnlock(): void {
    if (typeof window === 'undefined' || this.autoUnlockBound) return;
    this.autoUnlockBound = true;

    const handler = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', handler, { passive: true });
    window.addEventListener('touchend', handler, { passive: true });
    window.addEventListener('click', handler, { passive: true });
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Play a 1-sample silent buffer synchronously to wake iOS WKWebView audio
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore
    }

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (this.musicEnabled && !this.musicActive) {
            this.startAmbientLoop();
          }
        })
        .catch(() => undefined);
    } else if (this.musicEnabled && !this.musicActive) {
      this.startAmbientLoop();
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopAmbientLoop();
    } else {
      const ctx = this.ctx;
      if (ctx && ctx.state === 'running' && !this.musicActive) {
        this.startAmbientLoop();
      }
    }
  }

  public stopAmbientLoop(): void {
    this.musicActive = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.melodyTimer !== null) {
      window.clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  private startAmbientLoop(): void {
    if (!this.musicEnabled || this.musicActive) return;
    this.musicActive = true;
    this.playAmbientChord();
    this.chordTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.musicActive) return;
      this.playAmbientChord();
    }, 3400);

    this.melodyTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.musicActive) return;
      this.playAmbientPluck();
    }, 950);
  }

  private playAmbientChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const chord = AMBIENT_CHORDS_HZ[this.chordIndex % AMBIENT_CHORDS_HZ.length];
    this.chordIndex++;
    const now = ctx.currentTime;

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.75);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.25);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 3.35);
    }
  }

  private playAmbientPluck(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const freq = AMBIENT_MELODY_HZ[this.melodyStep % AMBIENT_MELODY_HZ.length];
    this.melodyStep++;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    delaySec = 0
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const fire = () => {
      if (!this.masterGain) return;
      const t0 = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(25, freqEnd),
          t0 + durationSec
        );
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + durationSec + 0.02);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(fire).catch(() => undefined);
    } else {
      fire();
    }
  }

  public play(event: GameSoundEvent, combo = 1): void {
    if (!this.soundEnabled) return;

    switch (event) {
      case 'ui_click':
        this.playTone(620, 780, 0.055, 'sine', 0.16);
        break;
      case 'renovate':
        this.playTone(523.25, 523.25, 0.14, 'triangle', 0.22, 0);
        this.playTone(659.25, 659.25, 0.14, 'triangle', 0.22, 0.07);
        this.playTone(783.99, 783.99, 0.16, 'triangle', 0.24, 0.14);
        this.playTone(1046.5, 1174.66, 0.35, 'sine', 0.26, 0.22);
        break;
      case 'swap':
        this.playTone(320, 540, 0.08, 'triangle', 0.18);
        break;
      case 'invalid':
        this.playTone(220, 140, 0.12, 'sine', 0.2);
        this.playTone(170, 115, 0.12, 'sine', 0.16, 0.07);
        break;
      case 'match': {
        const idx = Math.max(0, Math.min(PENTATONIC_SCALE_HZ.length - 1, combo - 1));
        const base = PENTATONIC_SCALE_HZ[idx];
        this.playTone(base, base * 1.03, 0.2, 'sine', 0.24);
        this.playTone(base * 2, base * 2, 0.15, 'triangle', 0.1, 0.02);
        break;
      }
      case 'booster_create':
        this.playTone(523.25, 523.25, 0.12, 'triangle', 0.2, 0);
        this.playTone(659.25, 659.25, 0.12, 'triangle', 0.2, 0.055);
        this.playTone(783.99, 1046.5, 0.22, 'sine', 0.24, 0.11);
        break;
      case 'rocket':
        this.playTone(980, 220, 0.26, 'sawtooth', 0.15);
        this.playTone(520, 920, 0.2, 'triangle', 0.14, 0.03);
        break;
      case 'bomb':
        this.playTone(160, 42, 0.36, 'sine', 0.34);
        this.playTone(240, 62, 0.24, 'triangle', 0.18);
        break;
      case 'rainbow':
        this.playTone(440, 880, 0.3, 'sine', 0.18, 0);
        this.playTone(554.37, 1108.73, 0.3, 'sine', 0.16, 0.045);
        this.playTone(659.25, 1318.51, 0.32, 'triangle', 0.16, 0.09);
        break;
      case 'plane':
        this.playTone(440, 880, 0.24, 'sine', 0.2);
        this.playTone(660, 1020, 0.18, 'triangle', 0.12, 0.08);
        break;
      case 'obstacle':
        this.playTone(300, 145, 0.12, 'square', 0.11);
        break;
      case 'win':
        this.playTone(523.25, 523.25, 0.14, 'triangle', 0.24, 0);
        this.playTone(659.25, 659.25, 0.14, 'triangle', 0.24, 0.1);
        this.playTone(783.99, 783.99, 0.16, 'triangle', 0.25, 0.2);
        this.playTone(1046.5, 1046.5, 0.42, 'sine', 0.28, 0.32);
        break;
      case 'lose':
        this.playTone(392.0, 349.23, 0.2, 'sine', 0.2, 0);
        this.playTone(329.63, 261.63, 0.3, 'sine', 0.2, 0.18);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
