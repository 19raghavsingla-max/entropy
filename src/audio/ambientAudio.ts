/**
 * Procedural Web Audio API 8-chapter cinematic soundscape & foley voice engine for ENTROPY.
 * Zero external audio files. Automatically arms on mount and unlocks on the browser's
 * very first pointer/wheel/keydown/touch gesture (browser autoplay policy).
 *
 * Chapter Voices:
 *  00 — THE EYE:        Double heartbeat + low predator throat rumble
 *  01 — THE LOST WORLD: Multi-note tropical birdsong + distant pterosaur screech + waterfall hush
 *  02 — FOOTPRINTS:     Heavy seismic dinosaur footstep booms + gravel crunch after-shake
 *  03 — THE KING:       Deep iconic T-Rex roar (formant growl + breath roar + sub-boom)
 *  04 — THE HUNT:       Close-range menacing snarl / heavy nostril exhale + tense heartbeat
 *  05 — EXTINCTION:     Incoming meteor whistle -> explosive asteroid blast boom + shockwave
 *  06 — WHAT REMAINS:   Hollow cavern wind + crystalline fossil/mineral chimes
 *  07 — REFLECTION:     Warm golden chord pad + interactive star-chime harp notes
 */
export class PrehistoricAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private padA: OscillatorNode | null = null;
  private padB: OscillatorNode | null = null;
  private padC: OscillatorNode | null = null;
  private pulseTimer: number | null = null;
  private jungleTimer: number | null = null;
  private currentChapter = 0;
  private enabled = true;
  private unlockBound = false;

  private readonly onFirstGesture = () => {
    this.removeUnlockListeners();
    if (this.enabled) {
      this.ensureContext();
      this.fadeMasterIn();
      this.playChapterCue(this.currentChapter);
    }
  };

  private removeUnlockListeners(): void {
    if (typeof window === "undefined" || !this.unlockBound) return;
    window.removeEventListener("pointerdown", this.onFirstGesture);
    window.removeEventListener("wheel", this.onFirstGesture);
    window.removeEventListener("keydown", this.onFirstGesture);
    window.removeEventListener("touchstart", this.onFirstGesture);
    this.unlockBound = false;
  }

  public armAutoUnlock(): void {
    if (typeof window === "undefined") return;
    this.enabled = true;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "running") {
      this.fadeMasterIn();
      return;
    }
    if (!this.unlockBound) {
      this.unlockBound = true;
      window.addEventListener("pointerdown", this.onFirstGesture, { passive: true, once: true });
      window.addEventListener("wheel", this.onFirstGesture, { passive: true, once: true });
      window.addEventListener("keydown", this.onFirstGesture, { passive: true, once: true });
      window.addEventListener("touchstart", this.onFirstGesture, { passive: true, once: true });
    }
  }

  private fadeMasterIn(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.5, now, 0.4);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;

      const ctx = new AudioCtor();
      this.ctx = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
      this.masterGain = masterGain;

      // 3-second brown/pink noise buffer for jungle air, waterfall, breaths, gravel & blasts
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 3.2;
      }
      this.noiseBuffer = noiseBuffer;

      // Continuous wind / waterfall / ash atmosphere bed
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 260;
      windFilter.Q.value = 0.8;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.07;

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = "sine";
      lfoOsc.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfoOsc.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      lfoOsc.start();

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSource.start();

      this.windSource = windSource;
      this.windFilter = windFilter;
      this.windGain = windGain;
      this.lfoOsc = lfoOsc;

      // Deep ancient earth / predator drone
      const droneA = ctx.createOscillator();
      const droneB = ctx.createOscillator();
      droneA.type = "sine";
      droneB.type = "triangle";
      droneA.frequency.value = 41.2;
      droneB.frequency.value = 61.7;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 110;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.085;

      droneA.connect(droneFilter);
      droneB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);
      droneA.start();
      droneB.start();

      this.droneA = droneA;
      this.droneB = droneB;
      this.droneFilter = droneFilter;
      this.droneGain = droneGain;

      // Serene golden chord pad for 06 / 07
      const padA = ctx.createOscillator();
      const padB = ctx.createOscillator();
      const padC = ctx.createOscillator();
      padA.type = "sine";
      padB.type = "sine";
      padC.type = "triangle";
      padA.frequency.value = 146.83; // D3
      padB.frequency.value = 220.0;  // A3
      padC.frequency.value = 185.0;  // F#3

      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 480;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.0001;

      padA.connect(padFilter);
      padB.connect(padFilter);
      padC.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(masterGain);
      padA.start();
      padB.start();
      padC.start();

      this.padA = padA;
      this.padB = padB;
      this.padC = padC;
      this.padGain = padGain;

      // Periodic chapter-specific vocal/foley ambience pulse
      this.pulseTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        if (this.currentChapter === 0) {
          this.playHeartbeat(0.2);
          if (Math.random() < 0.45) this.playPredatorSnarl(0.12, 1.0);
        } else if (this.currentChapter === 4) {
          this.playHeartbeat(0.26);
          if (Math.random() < 0.55) this.playPredatorSnarl(0.18, 1.35);
        } else if (this.currentChapter === 6) {
          if (Math.random() < 0.55) this.playMineralChime(Math.random() < 0.5 ? 587.33 : 880, 0.075);
        }
      }, 1900);

      // Rich jungle bird calls & occasional distant pterosaur screech on Chapter 01
      this.jungleTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        if (this.currentChapter === 1) {
          if (Math.random() < 0.72) this.playJungleBirdCall();
          else this.playPterosaurCall();
        }
      }, 2400);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().then(() => {
        if (this.enabled) this.fadeMasterIn();
      });
    }

    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.fadeMasterIn();
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  /** Crossfade environmental beds per chapter [0, 1]. */
  public updateAmbience(progress: number): void {
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain || !this.droneGain || !this.padGain || !this.droneFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    let windF = 280;
    let windG = 0.08;
    let droneG = 0.06;
    let droneF = 110;
    let padG = 0.0001;
    let freqA = 41.2;
    let freqB = 61.7;

    if (progress < 0.13) {
      windF = 175; windG = 0.05; droneG = 0.11; droneF = 92; freqA = 36.7; freqB = 55.0;
    } else if (progress < 0.27) {
      // 01 — Jungle waterfall rush + light airy canopy
      windF = 620; windG = 0.17; droneG = 0.03; droneF = 96; padG = 0.01;
    } else if (progress < 0.4) {
      // 02 — Canyon wind + seismic earth tremor
      windF = 340; windG = 0.1; droneG = 0.09; droneF = 88; freqA = 38.9; freqB = 58.3;
    } else if (progress < 0.55) {
      // 03 — Regal brassy apex fifth
      windF = 250; windG = 0.065; droneG = 0.13; droneF = 160; freqA = 43.7; freqB = 65.4;
    } else if (progress < 0.69) {
      // 04 — Tense close-range air hiss
      windF = 440; windG = 0.085; droneG = 0.125; droneF = 140; freqA = 41.2; freqB = 58.3;
    } else if (progress < 0.82) {
      // 05 — Roaring incandescent ash storm
      windF = 820; windG = 0.22; droneG = 0.16; droneF = 210; freqA = 46.2; freqB = 69.3;
    } else if (progress < 0.92) {
      // 06 — Hollow stone silence
      windF = 300; windG = 0.055; droneG = 0.038; droneF = 92; padG = 0.025;
    } else {
      // 07 — Serene celestial golden chord pad
      windF = 220; windG = 0.025; droneG = 0.02; droneF = 82; padG = 0.072;
    }

    this.windFilter.frequency.setTargetAtTime(windF, now, 0.4);
    this.windGain.gain.setTargetAtTime(windG, now, 0.4);
    this.droneGain.gain.setTargetAtTime(droneG, now, 0.4);
    this.droneFilter.frequency.setTargetAtTime(droneF, now, 0.4);
    this.padGain.gain.setTargetAtTime(padG, now, 0.5);
    this.droneA?.frequency.setTargetAtTime(freqA, now, 0.55);
    this.droneB?.frequency.setTargetAtTime(freqB, now, 0.55);
  }

  /** Trigger each chapter's distinctive signature voice / foley cue. */
  public playChapterCue(chapterIndex: number): void {
    this.currentChapter = chapterIndex;
    if (!this.enabled || !this.ctx || this.ctx.state !== "running" || !this.masterGain) return;

    switch (chapterIndex) {
      case 0:
        this.playHeartbeat(0.24);
        this.playPredatorSnarl(0.14, 1.1);
        break;
      case 1:
        this.playJungleBirdCall();
        window.setTimeout(() => this.playPterosaurCall(), 550);
        break;
      case 2:
        this.playFootstepThud();
        break;
      case 3:
        this.playTRexRoar();
        break;
      case 4:
        this.playPredatorSnarl(0.28, 1.6);
        this.playHeartbeat(0.26);
        break;
      case 5:
        this.playMeteorBlast();
        break;
      case 6:
        this.playMineralChime(587.33, 0.14);
        window.setTimeout(() => this.playMineralChime(440.0, 0.09), 340);
        break;
      case 7:
        this.playStarChime(3);
        break;
      default:
        break;
    }
  }

  /** Multi-note melodic tropical jungle birdsong call (FM-modulated whistles + chirps). */
  private playJungleBirdCall(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = 1850 + Math.random() * 1400;
    const notes = Math.random() < 0.5 ? [0, 0.16, 0.34] : [0, 0.14];

    notes.forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const f0 = base * (idx === 1 ? 1.28 : idx === 2 ? 0.92 : 1.0);
      osc.frequency.setValueAtTime(f0, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f0 * (idx % 2 === 0 ? 1.38 : 0.78), now + offset + 0.11);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(0.065, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  /** Distant prehistoric pterosaur cry echoing across the misty canopy. */
  private playPterosaurCall(): void {
    if (!this.ctx || !this.masterGain || this.currentChapter !== 1) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.65);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.65);
    filter.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  /** Iconic deep cinematic T-Rex roar (dual formant growl + breath noise + chest sub-boom). */
  public playTRexRoar(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1) Chest sub-bass fundamental sweep
    const sub = this.ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(74, now);
    sub.frequency.linearRampToValueAtTime(98, now + 0.35);
    sub.frequency.exponentialRampToValueAtTime(34, now + 2.15);

    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.32, now + 0.22);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 2.25);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 2.3);

    // 2) Gritty sawtooth throat formant roar
    const vocal = this.ctx.createOscillator();
    vocal.type = "sawtooth";
    vocal.frequency.setValueAtTime(92, now);
    vocal.frequency.linearRampToValueAtTime(138, now + 0.42);
    vocal.frequency.exponentialRampToValueAtTime(52, now + 1.95);

    const vFilter = this.ctx.createBiquadFilter();
    vFilter.type = "bandpass";
    vFilter.frequency.setValueAtTime(240, now);
    vFilter.frequency.linearRampToValueAtTime(560, now + 0.38);
    vFilter.frequency.exponentialRampToValueAtTime(160, now + 1.9);
    vFilter.Q.value = 1.9;

    const vG = this.ctx.createGain();
    vG.gain.setValueAtTime(0.0001, now);
    vG.gain.linearRampToValueAtTime(0.24, now + 0.2);
    vG.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
    vocal.connect(vFilter);
    vFilter.connect(vG);
    vG.connect(this.masterGain);
    vocal.start(now);
    vocal.stop(now + 2.1);

    // 3) Filtered roaring breath noise layer
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = "bandpass";
    bFilter.frequency.setValueAtTime(420, now);
    bFilter.frequency.linearRampToValueAtTime(920, now + 0.4);
    bFilter.frequency.exponentialRampToValueAtTime(240, now + 1.9);
    bFilter.Q.value = 0.8;

    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.0001, now);
    bG.gain.linearRampToValueAtTime(0.22, now + 0.18);
    bG.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
    breath.connect(bFilter);
    bFilter.connect(bG);
    bG.connect(this.masterGain);
    breath.start(now);
    breath.stop(now + 2.1);
  }

  /** Close-range menacing predator throat growl / heavy nostril exhale (Chapters 00 & 04). */
  private playPredatorSnarl(peak: number, duration: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration + 0.08);
  }

  /** Colossal meteor whistle -> explosive asteroid blast boom -> rumbling shockwave (Chapter 05). */
  public playMeteorBlast(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1) Descending high-altitude entry whistle
    const whistle = this.ctx.createOscillator();
    whistle.type = "sine";
    whistle.frequency.setValueAtTime(1120, now);
    whistle.frequency.exponentialRampToValueAtTime(180, now + 0.42);
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(0.0001, now);
    wG.gain.linearRampToValueAtTime(0.08, now + 0.08);
    wG.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    whistle.connect(wG);
    wG.connect(this.masterGain);
    whistle.start(now);
    whistle.stop(now + 0.5);

    // 2) Explosive impact boom & shockwave roar
    const hit = now + 0.36;
    const sub = this.ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(118, hit);
    sub.frequency.exponentialRampToValueAtTime(24, hit + 1.65);
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.0001, hit);
    sG.gain.linearRampToValueAtTime(0.42, hit + 0.03);
    sG.gain.exponentialRampToValueAtTime(0.0001, hit + 1.8);
    sub.connect(sG);
    sG.connect(this.masterGain);
    sub.start(hit);
    sub.stop(hit + 1.85);

    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = "lowpass";
    bFilter.frequency.setValueAtTime(1850, hit);
    bFilter.frequency.exponentialRampToValueAtTime(140, hit + 2.2);
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.0001, hit);
    bG.gain.linearRampToValueAtTime(0.36, hit + 0.04);
    bG.gain.exponentialRampToValueAtTime(0.0001, hit + 2.35);
    blast.connect(bFilter);
    bFilter.connect(bG);
    bG.connect(this.masterGain);
    blast.start(hit);
    blast.stop(hit + 2.45);
  }

  private playHeartbeat(volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (const [offset, fStart, gain] of [[0, 62, volume], [0.22, 54, volume * 0.74]] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.18);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(gain, now + offset + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.24);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.28);
    }
  }

  private playMineralChime(freq: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  /** Interactive golden star chime on Chapter 07 hover/click (pentatonic scale!). */
  public playStarChime(star: number): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99]; // D4, F#4, A4, D5, F#5
    const freq = notes[Math.max(0, Math.min(notes.length - 1, star - 1))];
    this.playMineralChime(freq, 0.12);
  }

  public playPageTurn(fStart = 1100, fEnd = 480, peak = 0.14): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(fStart, now);
    filter.frequency.exponentialRampToValueAtTime(fEnd, now + 0.42);
    filter.Q.value = 1.3;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
    source.stop(now + 0.52);
  }

  /** Heavy seismic dinosaur footstep boom + crunching earth/gravel debris (Chapter 02). */
  public playFootstepThud(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.52);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);

    // Subtle gravel / mud displacement crunch trailing the boom
    if (this.noiseBuffer) {
      const crunch = this.ctx.createBufferSource();
      crunch.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.42);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.02);
      cg.gain.linearRampToValueAtTime(0.14, now + 0.07);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      crunch.connect(filter);
      filter.connect(cg);
      cg.connect(this.masterGain);
      crunch.start(now + 0.02);
      crunch.stop(now + 0.52);
    }
  }

  public playPredatorBreath(): void {
    // Safe no-op retained for backwards compatibility with legacy prototype files
  }

  public dispose(): void {
    this.removeUnlockListeners();
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.jungleTimer !== null) {
      window.clearInterval(this.jungleTimer);
      this.jungleTimer = null;
    }
    try {
      this.windSource?.stop();
      this.lfoOsc?.stop();
      this.droneA?.stop();
      this.droneB?.stop();
      this.padA?.stop();
      this.padB?.stop();
      this.padC?.stop();
    } catch {
      // Sources may already be stopped if context was never resumed.
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.droneGain = null;
    this.droneFilter = null;
    this.padGain = null;
    this.noiseBuffer = null;
    this.windSource = null;
    this.lfoOsc = null;
    this.droneA = null;
    this.droneB = null;
    this.padA = null;
    this.padB = null;
    this.padC = null;
  }
}
