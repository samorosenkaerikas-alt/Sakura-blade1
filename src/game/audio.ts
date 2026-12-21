// Cheerful upbeat Anime Opening OST (Royal Road IV-V-iii-vi progression) & procedural combat SFX
import { MusicTheme } from './types';

type MusicMode = 'calm' | 'combat' | 'boss';

// Iconic cheerful anime opening "Royal Road" (Ōdō Shinkō) in C major: Fmaj7 -> G7 -> Em7 -> Am7
// Bright, uplifting, catchy J-pop/anime vibe using warm electric piano, bell flute, pizzicato & crisp pop drums!
const ROYAL_CHORDS: number[][] = [
  [349.23, 440.0, 523.25, 659.25], // Fmaj7
  [392.0, 493.88, 587.33, 698.46], // G7
  [329.63, 392.0, 493.88, 587.33], // Em7
  [220.0, 329.63, 392.0, 523.25],  // Am7 (hopeful lift)
];
const ROYAL_BASS = [174.61, 196.0, 164.81, 110.0]; // F3, G3, E3, A2

// Happy bouncy anime OP melody (32 eighth-notes over 4 bars)
const CHEERFUL_MELODY = [
  // Bar 1 (Fmaj7): soaring bright hook
  659.25, 0, 783.99, 880.0, 0, 783.99, 659.25, 523.25,
  // Bar 2 (G7): climbing excitement
  587.33, 0, 698.46, 783.99, 880.0, 0, 783.99, 587.33,
  // Bar 3 (Em7): sparkling anime bounce
  659.25, 783.99, 987.77, 0, 880.0, 783.99, 659.25, 0,
  // Bar 4 (Am7): joyful resolution back to F
  523.25, 659.25, 783.99, 880.0, 0, 659.25, 523.25, 587.33,
];

// Second uplifting phrase (alternate 4 bars for rich non-repetitive song!)
const CHEERFUL_MELODY_B = [
  880.0, 0, 783.99, 659.25, 587.33, 659.25, 783.99, 0,
  987.77, 0, 880.0, 783.99, 698.46, 783.99, 880.0, 0,
  1046.5, 0, 987.77, 783.99, 659.25, 783.99, 987.77, 0,
  880.0, 783.99, 659.25, 523.25, 587.33, 0, 659.25, 0,
];

// Heroic brighter Shonen battle melody (F -> G -> Am -> C)
const HEROIC_MELODY = [
  523.25, 587.33, 659.25, 0, 783.99, 0, 659.25, 523.25,
  587.33, 0, 659.25, 783.99, 880.0, 0, 783.99, 587.33,
  659.25, 0, 783.99, 880.0, 1046.5, 0, 880.0, 783.99,
  880.0, 783.99, 659.25, 523.25, 659.25, 0, 783.99, 0,
];

// Gentle music-box shrine melody (G -> D -> Em -> C)
const CALM_CHORDS = [
  [392.0, 493.88, 587.33],
  [293.66, 369.99, 440.0],
  [329.63, 392.0, 493.88],
  [261.63, 329.63, 392.0],
];
const CALM_MELODY = [
  783.99, 0, 659.25, 587.33, 0, 587.33, 659.25, 0,
  739.99, 0, 587.33, 440.0, 0, 493.88, 587.33, 0,
  659.25, 0, 587.33, 493.88, 0, 392.0, 493.88, 0,
  523.25, 0, 659.25, 587.33, 493.88, 0, 0, 0,
];

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private musicMode: MusicMode = 'calm';
  private musicTheme: MusicTheme = 'cheerful';
  private stepIndex = 0;
  private musicTimer: number | null = null;
  private unlocked = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.34 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.52 : 0;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this.startMusicLoop();
    }
  }

  public setSettings(musicEnabled: boolean, sfxEnabled: boolean, theme?: MusicTheme): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    const themeChanged = theme !== undefined && theme !== this.musicTheme;
    if (theme) this.musicTheme = theme;

    if (this.ctx && this.musicGain && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(musicEnabled ? 0.34 : 0, now, 0.08);
      this.sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.52 : 0, now, 0.05);
    }
    if (themeChanged && this.unlocked) {
      this.restartMusicLoop();
    }
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.unlocked) {
      this.restartMusicLoop();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    let intervalMs = 195; // ~154 BPM eighth-note cheerful anime OP groove!
    if (this.musicTheme === 'calm') {
      intervalMs = 265;
    } else if (this.musicTheme === 'heroic') {
      intervalMs = this.musicMode === 'boss' ? 168 : 182;
    } else {
      intervalMs = this.musicMode === 'boss' ? 176 : this.musicMode === 'combat' ? 188 : 210;
    }
    this.musicTimer = window.setInterval(() => {
      this.playMusicStep();
    }, intervalMs);
  }

  private restartMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.startMusicLoop();
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    const step = this.stepIndex % 64;
    const localStep = step % 32;
    const bar = Math.floor(localStep / 8);
    const beat = localStep % 8;
    const isPhraseB = step >= 32;
    this.stepIndex++;

    // Gentle Shrine Music-Box theme
    if (this.musicTheme === 'calm') {
      const chord = CALM_CHORDS[bar];
      if (beat % 2 === 0) {
        this.playMusicBox(chord[(beat / 2) % chord.length] * 2, now, 0.55, 0.14);
      }
      if (beat === 0) {
        this.playWarmPad(chord[0], chord[1], now, 2.0, 0.055);
      }
      const mel = CALM_MELODY[localStep];
      if (mel > 0) {
        this.playFlute(mel, now, 0.58, 0.14);
      }
      return;
    }

    // Cheerful or Heroic Royal Road Anime OP!
    const chord = ROYAL_CHORDS[bar];
    const bass = ROYAL_BASS[bar];

    // Bouncy octave bass (no harsh saw buzz — clean triangle + warm sub)
    const bassFreq = beat % 2 === 0 ? bass : bass * 2;
    this.playWarmBass(bassFreq, now, 0.17, beat === 0 ? 0.28 : 0.18);

    // Sparkling anime electric-piano chords on upbeat rhythm
    if (beat === 0 || beat === 3 || beat === 6) {
      chord.forEach((f, idx) => {
        this.playElectricPiano(f, now + idx * 0.008, 0.34, 0.068);
      });
    }

    // Dancing high music-box / bell arpeggio sparkle
    this.playMusicBox(chord[beat % chord.length] * 2, now, 0.2, 0.065);

    // Catchy soaring anime melody (warm flute + bright bell double!)
    const melodyArr =
      this.musicTheme === 'heroic'
        ? HEROIC_MELODY
        : isPhraseB
        ? CHEERFUL_MELODY_B
        : CHEERFUL_MELODY;
    const mel = melodyArr[localStep];
    if (mel > 0) {
      this.playBrightFlute(mel, now, 0.34, this.musicTheme === 'heroic' ? 0.17 : 0.16);
      if (this.musicTheme === 'cheerful' || isPhraseB) {
        this.playMusicBox(mel, now, 0.24, 0.085);
      }
    }

    // Crisp happy anime pop/J-rock drum groove
    const activeBeat = this.musicMode !== 'calm' || this.musicTheme === 'cheerful';
    if (activeBeat) {
      if (beat === 0 || beat === 4 || (this.musicMode === 'boss' && beat === 6)) {
        this.playPopKick(now, this.musicMode === 'combat' || this.musicMode === 'boss' ? 0.34 : 0.22);
      }
      if (beat === 2 || beat === 6) {
        this.playCrispClap(now, this.musicMode === 'combat' || this.musicMode === 'boss' ? 0.14 : 0.08);
      }
      if (beat % 2 === 1 || this.musicMode === 'boss') {
        this.playHiHat(now, beat % 2 === 1 ? 0.048 : 0.025);
      }
    }
  }

  private playElectricPiano(freq: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const tine = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2, time);
    const tineGain = this.ctx.createGain();
    tineGain.gain.setValueAtTime(0.18, time);
    tineGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.45);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    tine.connect(tineGain);
    tineGain.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    tine.start(time);
    osc.stop(time + dur + 0.03);
    tine.stop(time + dur + 0.03);
  }

  private playMusicBox(freq: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 3, time);
    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.16, time);
    overGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    over.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    over.start(time);
    osc.stop(time + dur + 0.02);
    over.stop(time + dur + 0.02);
  }

  private playBrightFlute(freq: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.992, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.028);

    vib.frequency.value = 5.4;
    vibGain.gain.value = freq * 0.006;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq * 3.2;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    vib.start(time);
    osc.stop(time + dur + 0.03);
    vib.stop(time + dur + 0.03);
  }

  private playFlute(freq: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.994, time);
    osc.frequency.linearRampToValueAtTime(freq, time + 0.09);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playWarmPad(f1: number, f2: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    [f1, f2].forEach((f) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainVal, time + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    });
  }

  private playWarmBass(freq: number, time: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = freq * 4;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playPopKick(time: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.14);
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playCrispClap(time: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1750;
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.1);
  }

  private playHiHat(time: number, gainVal: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.036);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.045);
  }

  // --- Combat & Loot SFX ---

  public playSlash(comboStep: number): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const base = 1100 + comboStep * 260;
    filter.frequency.setValueAtTime(base * 1.4, now);
    filter.frequency.exponentialRampToValueAtTime(base * 0.35, now + 0.16);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32 + comboStep * 0.06, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.2);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620 + comboStep * 140, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    og.gain.setValueAtTime(0.08, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playHit(isCrit: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 260 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (isCrit ? 0.16 : 0.11));

    gain.gain.setValueAtTime(isCrit ? 0.36 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.18 : 0.12));

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);

    if (isCrit) {
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1046.5, now);
      chime.frequency.exponentialRampToValueAtTime(1567.98, now + 0.14);
      cg.gain.setValueAtTime(0.16, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(now);
      chime.stop(now + 0.24);
    }
  }

  public playDash(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.22);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playLand(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playSpiritSlash(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 0.94, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.08, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.15 : 0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.55);
    });

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.42);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.48);
  }

  public playShardPickup(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 783.99 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.1);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playLootPickup(rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'rainbow'): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes =
      rarity === 'rainbow'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
        : rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : rarity === 'epic'
        ? [493.88, 659.25, 880.0, 1174.66]
        : rarity === 'rare'
        ? [440.0, 587.33, 880.0]
        : [523.25, 659.25];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * (rarity === 'rainbow' ? 0.048 : 0.055);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = rarity === 'rainbow' || rarity === 'legendary' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(
        rarity === 'rainbow' ? 0.22 : rarity === 'legendary' ? 0.2 : 0.14,
        t + 0.012
      );
      gain.gain.exponentialRampToValueAtTime(0.001, t + (rarity === 'rainbow' ? 0.46 : 0.36));
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + (rarity === 'rainbow' ? 0.48 : 0.38));
    });
  }

  public playElixirDrink(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99].forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.08, t + 0.18);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playUpgrade(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playPlayerHurt(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playWaveClear(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playBossSpawn(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.85);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.85);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playGameOver(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [392.0, 311.13, 261.63, 196.0].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.16;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
