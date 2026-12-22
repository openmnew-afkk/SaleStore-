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
  | 'lose'
  | 'slot_tick'
  | 'slot_stop'
  | 'near_miss'
  | 'jackpot'
  | 'coin_shower'
  | 'fever_start';

const SFX_FILES: Record<string, string> = {
  ui_click: '/assets/audio/ui_click.m4a',
  renovate: '/assets/audio/renovate.m4a',
  swap: '/assets/audio/swap.m4a',
  invalid: '/assets/audio/invalid.m4a',
  match_1: '/assets/audio/match_1.m4a',
  match_2: '/assets/audio/match_2.m4a',
  match_3: '/assets/audio/match_3.m4a',
  match_4: '/assets/audio/match_4.m4a',
  match_5: '/assets/audio/match_5.m4a',
  booster_create: '/assets/audio/booster_create.m4a',
  rocket: '/assets/audio/rocket.m4a',
  bomb: '/assets/audio/bomb.m4a',
  rainbow: '/assets/audio/rainbow.m4a',
  plane: '/assets/audio/plane.m4a',
  obstacle: '/assets/audio/obstacle.m4a',
  win: '/assets/audio/win.m4a',
  lose: '/assets/audio/lose.m4a',
};

export type MusicScene = 'cabin' | 'match3';

const BGM_TRACKS: Record<MusicScene, string> = {
  cabin: '/assets/audio/bgm_cabin.m4a',
  match3: '/assets/audio/bgm_match3.m4a',
};

const BGM_TARGET_VOL: Record<MusicScene, number> = {
  cabin: 0.26,
  match3: 0.24,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loadingStarted = false;
  private bgmEls: Partial<Record<MusicScene, HTMLAudioElement>> = {};
  private currentScene: MusicScene = 'cabin';
  private crossfadeTimer: number | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicVolume = 0.85;
  private sfxVolume = 0.9;
  private introSuppressed = true;
  private autoUnlockBound = false;

  private loadVolumes(): void {
    if (typeof window === 'undefined') return;
    try {
      const m = Number(window.localStorage.getItem('star_nest_vol_music'));
      const s = Number(window.localStorage.getItem('star_nest_vol_sfx'));
      if (Number.isFinite(m) && m >= 0 && m <= 1) this.musicVolume = m;
      if (Number.isFinite(s) && s >= 0 && s <= 1) this.sfxVolume = s;
    } catch {
      // Ignore storage errors
    }
  }

  private getTargetBgmVol(scene: MusicScene): number {
    return BGM_TARGET_VOL[scene] * this.musicVolume;
  }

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
      this.masterGain.gain.setValueAtTime(0.95 * this.sfxVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    return this.ctx;
  }

  private ensureBgmElement(scene: MusicScene): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgmEls[scene]) {
      const el = new Audio(BGM_TRACKS[scene]);
      el.loop = true;
      el.volume = this.getTargetBgmVol(scene);
      el.preload = 'auto';
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      this.bgmEls[scene] = el;
    }
    return this.bgmEls[scene] ?? null;
  }

  private startPreloadingSfx(): void {
    if (this.loadingStarted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.loadingStarted = true;

    for (const [key, url] of Object.entries(SFX_FILES)) {
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => {
          if (!arr || !this.ctx) return null;
          return this.ctx.decodeAudioData(arr);
        })
        .then((decoded) => {
          if (decoded) {
            this.buffers.set(key, decoded);
          }
        })
        .catch(() => undefined);
    }
  }

  public initAutoUnlock(): void {
    if (typeof window === 'undefined' || this.autoUnlockBound) return;
    this.autoUnlockBound = true;
    this.loadVolumes();

    const handler = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', handler, { passive: true });
    window.addEventListener('touchend', handler, { passive: true });
    window.addEventListener('click', handler, { passive: true });
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx) {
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
        void ctx.resume().catch(() => undefined);
      }

      this.startPreloadingSfx();
    }

    if (this.musicEnabled && !this.introSuppressed) {
      const bgm = this.ensureBgmElement(this.currentScene);
      if (bgm && bgm.paused) {
        bgm.volume = this.getTargetBgmVol(this.currentScene);
        void bgm.play().catch(() => undefined);
      }
    }
  }

  public setIntroSuppressed(suppressed: boolean): void {
    this.introSuppressed = suppressed;
    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    if (suppressed) {
      (Object.keys(this.bgmEls) as MusicScene[]).forEach((k) => {
        this.bgmEls[k]?.pause();
      });
      return;
    }
    if (this.musicEnabled) {
      const bgm = this.ensureBgmElement(this.currentScene);
      if (bgm && bgm.paused) {
        bgm.volume = this.getTargetBgmVol(this.currentScene);
        void bgm.play().catch(() => undefined);
      }
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(v: number): void {
    const clamped = Math.max(0, Math.min(1, v));
    this.musicVolume = clamped;
    try {
      window.localStorage.setItem('star_nest_vol_music', String(clamped));
    } catch {
      // Ignore
    }
    const bgm = this.bgmEls[this.currentScene];
    if (bgm && this.crossfadeTimer === null) {
      bgm.volume = this.getTargetBgmVol(this.currentScene);
    }
  }

  public setSfxVolume(v: number): void {
    const clamped = Math.max(0, Math.min(1, v));
    this.sfxVolume = clamped;
    try {
      window.localStorage.setItem('star_nest_vol_sfx', String(clamped));
    } catch {
      // Ignore
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(0.95 * clamped, this.ctx.currentTime);
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    if (!enabled) {
      (Object.keys(this.bgmEls) as MusicScene[]).forEach((k) => {
        this.bgmEls[k]?.pause();
      });
      return;
    }
    if (this.introSuppressed) return;
    const bgm = this.ensureBgmElement(this.currentScene);
    if (bgm && bgm.paused && this.loadingStarted) {
      bgm.volume = this.getTargetBgmVol(this.currentScene);
      void bgm.play().catch(() => undefined);
    }
  }

  public setMusicScene(scene: MusicScene): void {
    if (scene === this.currentScene) return;
    const prevScene = this.currentScene;
    this.currentScene = scene;

    if (typeof window === 'undefined') return;
    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }

    const oldEl = this.bgmEls[prevScene];
    if (!this.musicEnabled) {
      oldEl?.pause();
      return;
    }

    const newEl = this.ensureBgmElement(scene);
    if (!newEl) return;

    const targetVol = this.getTargetBgmVol(scene);
    const startOldVol = oldEl ? oldEl.volume : 0;
    const shouldStartNew = this.loadingStarted;

    if (shouldStartNew) {
      newEl.volume = 0;
      if (newEl.paused) {
        void newEl.play().catch(() => undefined);
      }
    }

    const steps = 12;
    let step = 0;
    this.crossfadeTimer = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      if (oldEl && !oldEl.paused) {
        oldEl.volume = Math.max(0, startOldVol * (1 - t));
      }
      if (shouldStartNew && !newEl.paused) {
        newEl.volume = Math.min(targetVol, targetVol * t);
      }
      if (step >= steps) {
        if (this.crossfadeTimer !== null) {
          window.clearInterval(this.crossfadeTimer);
          this.crossfadeTimer = null;
        }
        if (oldEl) {
          oldEl.pause();
          oldEl.volume = this.getTargetBgmVol(prevScene);
        }
        if (shouldStartNew) {
          newEl.volume = targetVol;
        }
      }
    }, 38);
  }

  public stopAmbientLoop(): void {
    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    (Object.keys(this.bgmEls) as MusicScene[]).forEach((k) => {
      const el = this.bgmEls[k];
      if (el && !el.paused) {
        el.pause();
      }
    });
  }

  private playBufferKey(key: string, gainVal = 0.8): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.startPreloadingSfx();

    const buf = this.buffers.get(key);
    if (!buf) {
      // Fast fallback via HTMLAudio if decoded buffer isn't cached yet
      const url = SFX_FILES[key];
      if (url) {
        const el = new Audio(url);
        el.volume = Math.min(1, gainVal * 0.75 * this.sfxVolume);
        void el.play().catch(() => undefined);
      }
      return;
    }

    const trigger = () => {
      if (!this.masterGain) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gainVal, ctx.currentTime);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(0);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger).catch(() => undefined);
    } else {
      trigger();
    }
  }

  private playSynthTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainVal: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const fire = () => {
      if (!this.masterGain) return;
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(fire).catch(() => undefined);
    } else {
      fire();
    }
  }

  public play(event: GameSoundEvent, combo = 1): void {
    if (!this.soundEnabled) return;

    if (event === 'slot_tick') {
      this.playSynthTone(620 + Math.random() * 140, 420, 0.045, 'triangle', 0.16);
      return;
    }
    if (event === 'slot_stop') {
      const pitchMap = [520, 660, 840];
      const chime = pitchMap[Math.max(0, Math.min(2, Math.trunc(combo) - 1))];
      this.playSynthTone(190, 85, 0.12, 'sine', 0.36);
      this.playSynthTone(chime, chime * 1.18, 0.09, 'triangle', 0.18, 0.01);
      return;
    }
    if (event === 'fever_start') {
      [523, 659, 784, 1047].forEach((f, i) => {
        this.playSynthTone(f, f * 1.35, 0.28, 'triangle', 0.2, i * 0.07);
        this.playSynthTone(f * 2, f * 2.1, 0.18, 'sine', 0.1, i * 0.07 + 0.03);
      });
      return;
    }
    if (event === 'near_miss') {
      this.playSynthTone(360, 720, 0.35, 'sawtooth', 0.12, 0);
      this.playSynthTone(480, 960, 0.35, 'triangle', 0.16, 0.12);
      return;
    }
    if (event === 'coin_shower') {
      [784, 988, 1175, 1568].forEach((f, i) => {
        this.playSynthTone(f, f * 1.06, 0.12, 'sine', 0.18, i * 0.06);
      });
      return;
    }
    if (event === 'jackpot') {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
        this.playSynthTone(f, f * 1.03, 0.24, 'triangle', 0.22, i * 0.075);
      });
      return;
    }

    if (event === 'match') {
      const idx = Math.max(1, Math.min(5, Math.trunc(combo)));
      this.playBufferKey(`match_${idx}`, 0.78);
      return;
    }

    const volumeMap: Record<Exclude<GameSoundEvent, 'match' | 'slot_tick' | 'slot_stop' | 'near_miss' | 'jackpot' | 'coin_shower' | 'fever_start'>, number> = {
      ui_click: 0.55,
      swap: 0.65,
      invalid: 0.6,
      booster_create: 0.82,
      rocket: 0.75,
      bomb: 0.9,
      rainbow: 0.82,
      plane: 0.76,
      obstacle: 0.72,
      renovate: 0.88,
      win: 0.88,
      lose: 0.75,
    };

    this.playBufferKey(event, volumeMap[event] ?? 0.75);
  }
}

export const soundEngine = new SoundEngine();
