export type GameSoundEvent =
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

// Dreamy cosmic Cmaj9 -> Am9 -> Fmaj7 -> G6 pad chords
const AMBIENT_CHORDS_HZ: number[][] = [
  [130.81, 196.0, 246.94, 293.66],
  [110.0, 164.81, 220.0, 261.63],
  [87.31, 130.81, 174.61, 220.0],
  [98.0, 146.83, 196.0, 246.94],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicActive = false;
  private musicTimer: number | null = null;
  private chordIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicEnabled && !this.musicActive) {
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
    } else if (this.ctx && !this.musicActive) {
      this.startAmbientLoop();
    }
  }

  public stopAmbientLoop(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startAmbientLoop(): void {
    if (!this.musicEnabled || this.musicActive) return;
    this.musicActive = true;
    this.playAmbientChord();
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.musicActive) return;
      this.playAmbientChord();
    }, 3400);
  }

  private playAmbientChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const chord = AMBIENT_CHORDS_HZ[this.chordIndex % AMBIENT_CHORDS_HZ.length];
    this.chordIndex++;
    const now = ctx.currentTime;

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.016, now + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 3.3);
    }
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
    if (!ctx) return;

    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        t0 + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.02);
  }

  public play(event: GameSoundEvent, combo = 1): void {
    if (!this.soundEnabled) return;

    switch (event) {
      case 'swap':
        this.playTone(300, 480, 0.075, 'triangle', 0.08);
        break;
      case 'invalid':
        this.playTone(210, 130, 0.11, 'sine', 0.09);
        this.playTone(165, 110, 0.11, 'sine', 0.07, 0.07);
        break;
      case 'match': {
        const idx = Math.max(0, Math.min(PENTATONIC_SCALE_HZ.length - 1, combo - 1));
        const base = PENTATONIC_SCALE_HZ[idx];
        this.playTone(base, base * 1.02, 0.18, 'sine', 0.11);
        this.playTone(base * 2, base * 2, 0.14, 'triangle', 0.04, 0.02);
        break;
      }
      case 'booster_create':
        this.playTone(523.25, 523.25, 0.1, 'triangle', 0.09, 0);
        this.playTone(659.25, 659.25, 0.1, 'triangle', 0.09, 0.05);
        this.playTone(783.99, 1046.5, 0.18, 'sine', 0.11, 0.1);
        break;
      case 'rocket':
        this.playTone(960, 210, 0.24, 'sawtooth', 0.07);
        this.playTone(520, 880, 0.18, 'triangle', 0.06, 0.03);
        break;
      case 'bomb':
        this.playTone(150, 38, 0.34, 'sine', 0.18);
        this.playTone(220, 55, 0.22, 'triangle', 0.09);
        break;
      case 'rainbow':
        this.playTone(440, 880, 0.28, 'sine', 0.08, 0);
        this.playTone(554.37, 1108.73, 0.28, 'sine', 0.07, 0.04);
        this.playTone(659.25, 1318.51, 0.3, 'triangle', 0.07, 0.08);
        break;
      case 'plane':
        this.playTone(420, 860, 0.22, 'sine', 0.09);
        this.playTone(640, 980, 0.16, 'triangle', 0.05, 0.08);
        break;
      case 'obstacle':
        this.playTone(290, 140, 0.12, 'square', 0.045);
        break;
      case 'win':
        this.playTone(523.25, 523.25, 0.12, 'triangle', 0.11, 0);
        this.playTone(659.25, 659.25, 0.12, 'triangle', 0.11, 0.1);
        this.playTone(783.99, 783.99, 0.14, 'triangle', 0.12, 0.2);
        this.playTone(1046.5, 1046.5, 0.38, 'sine', 0.14, 0.32);
        break;
      case 'lose':
        this.playTone(392.0, 349.23, 0.18, 'sine', 0.1, 0);
        this.playTone(329.63, 261.63, 0.28, 'sine', 0.1, 0.18);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
