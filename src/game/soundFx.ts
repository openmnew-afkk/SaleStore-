type SoundKind =
  | 'click'
  | 'spin_tick'
  | 'reel_stop'
  | 'win_coins'
  | 'cannon_hit'
  | 'shield_heal'
  | 'jackpot'
  | 'raid_boom'
  | 'upgrade'
  | 'chest_open'
  | 'stage_clear';

class BobSoundFx {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureCtx();
  }

  public setEnabled(v: boolean): void {
    this.enabled = v;
  }

  private tone(start: number, end: number, dur: number, type: OscillatorType, gainVal: number, delay = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, end), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public play(kind: SoundKind, step = 1): void {
    if (!this.enabled) return;
    switch (kind) {
      case 'click':
        this.tone(520, 680, 0.055, 'triangle', 0.14);
        break;
      case 'spin_tick':
        this.tone(640 + Math.random() * 140, 420, 0.04, 'triangle', 0.1);
        break;
      case 'reel_stop': {
        const pitch = [460, 600, 760][Math.max(0, Math.min(2, step - 1))];
        this.tone(180, 75, 0.09, 'sine', 0.28);
        this.tone(pitch, pitch * 1.15, 0.07, 'triangle', 0.15, 0.01);
        break;
      }
      case 'win_coins':
        [660, 880, 1046].forEach((f, i) => this.tone(f, f * 1.05, 0.12, 'sine', 0.16, i * 0.055));
        break;
      case 'cannon_hit':
        this.tone(240, 55, 0.22, 'sawtooth', 0.18);
        this.tone(120, 42, 0.18, 'triangle', 0.25, 0.03);
        break;
      case 'shield_heal':
        [440, 554, 659].forEach((f, i) => this.tone(f, f * 1.2, 0.16, 'sine', 0.14, i * 0.06));
        break;
      case 'raid_boom':
        [200, 140, 523, 784, 1047].forEach((f, i) => this.tone(f, f * 1.08, 0.2, i < 2 ? 'sawtooth' : 'triangle', 0.18, i * 0.07));
        break;
      case 'jackpot':
      case 'stage_clear':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f * 1.04, 0.22, 'triangle', 0.18, i * 0.065));
        break;
      case 'upgrade':
        this.tone(420, 840, 0.14, 'triangle', 0.18);
        this.tone(840, 1180, 0.12, 'sine', 0.14, 0.08);
        break;
      case 'chest_open':
        [330, 440, 660, 990].forEach((f, i) => this.tone(f, f * 1.1, 0.16, 'triangle', 0.17, i * 0.06));
        break;
    }
  }
}

export const soundFx = new BobSoundFx();
