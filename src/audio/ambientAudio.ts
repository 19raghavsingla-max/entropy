/**
 * Procedural Web Audio API 8-chapter living soundscape & organic voice engine for ENTROPY.
 *
 * Upgraded with:
 *  - Procedural stereo Convolution Reverb (ConvolverNode) for real canyon/forest/hall depth
 *  - Stereo Panning (StereoPannerNode) so birds, calls, thunder & droplets live in 3D space
 *  - Rich, natural, evolving recurring voices in EVERY chapter (matching Chapter 1's standard):
 *      00 — THE EYE:        Warm low predator heartbeat + nocturnal owl hoots + deep breathing exhale
 *      01 — THE LOST WORLD: Multi-species stereo tropical birdsong + distant pterosaur calls + waterfall
 *      02 — FOOTPRINTS:     Echoing seismic giant footsteps + earth crunch + startled distant flock
 *      03 — THE KING:       Echoing deep resonant canyon bellow (multi-harmonic formant, zero harsh buzz)
 *      04 — THE HUNT:       Intimate low predator inhale/exhale + tight heartbeat + subtle leaf rustle
 *      05 — EXTINCTION:     Rolling distant thunder boom + incandescent wind roar + crackling ember pops
 *      06 — WHAT REMAINS:   Hollow stone cavern wind + echoing museum marimba/mineral droplets
 *      07 — REFLECTION:     Warm major-7th cinema chord pad + stereo celestial harp droplets + star chimes
 */
export class PrehistoricAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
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
  private padOscs: OscillatorNode[] = [];
  private voiceTimer: number | null = null;
  private secondaryTimer: number | null = null;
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
    this.masterGain.gain.setTargetAtTime(0.56, now, 0.45);
  }

  private buildImpulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        // Slightly warm low-frequency reverb tail (less fizzy)
        const white = Math.random() * 2 - 1;
        data[i] = (i > 0 ? data[i - 1] * 0.35 + white * 0.65 : white) * env;
      }
    }
    return impulse;
  }

  /** Route a voice cleanly through stereo panner -> dry bus + spacious convolution reverb. */
  private connectSpatial(node: AudioNode, pan = 0, wet = 0.55): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    node.connect(panner);

    const dryG = this.ctx.createGain();
    dryG.gain.value = 1 - wet * 0.35;
    panner.connect(dryG);
    dryG.connect(this.dryBus);

    const wetG = this.ctx.createGain();
    wetG.gain.value = wet;
    panner.connect(wetG);
    wetG.connect(this.reverbSend);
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

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 18;
      limiter.ratio.value = 4;
      masterGain.connect(limiter);
      limiter.connect(ctx.destination);
      this.masterGain = masterGain;

      const dryBus = ctx.createGain();
      dryBus.gain.value = 0.88;
      dryBus.connect(masterGain);
      this.dryBus = dryBus;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.buildImpulseResponse(ctx, 2.9, 2.6);
      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = "lowpass";
      reverbFilter.frequency.value = 3400;
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.62;
      reverbSend.connect(convolver);
      convolver.connect(reverbFilter);
      reverbFilter.connect(masterGain);
      this.reverbSend = reverbSend;
      this.convolver = convolver;

      // 3-second warm pink/brown noise buffer for air, wind, breaths, footsteps & thunder
      const length = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 3.1;
      }
      this.noiseBuffer = noiseBuffer;

      // Continuous living atmospheric wind / waterfall / cavern air bed
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 280;
      windFilter.Q.value = 0.72;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.075;

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = "sine";
      lfoOsc.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfoOsc.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      lfoOsc.start();

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(dryBus);
      windSource.start();

      this.windSource = windSource;
      this.windFilter = windFilter;
      this.windGain = windGain;
      this.lfoOsc = lfoOsc;

      // Deep warm earth sub-drone
      const droneA = ctx.createOscillator();
      const droneB = ctx.createOscillator();
      droneA.type = "sine";
      droneB.type = "triangle";
      droneA.frequency.value = 41.2;
      droneB.frequency.value = 61.7;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 105;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.085;

      droneA.connect(droneFilter);
      droneB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(dryBus);
      droneA.start();
      droneB.start();

      this.droneA = droneA;
      this.droneB = droneB;
      this.droneFilter = droneFilter;
      this.droneGain = droneGain;

      // Lush detuned Dmaj7 warm cinema chord pad for 06 / 07
      const freqs = [146.83, 220.0, 185.0, 277.18]; // D3, A3, F#3, C#4
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 540;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.0001;
      padFilter.connect(padGain);
      padGain.connect(dryBus);
      const padWet = ctx.createGain();
      padWet.gain.value = 0.55;
      padGain.connect(padWet);
      padWet.connect(reverbSend);

      this.padOscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 3 ? "sine" : "triangle";
        osc.frequency.value = f + (idx - 1.5) * 0.28; // gentle analog chorus width
        const og = ctx.createGain();
        og.gain.value = idx === 3 ? 0.16 : 0.28;
        osc.connect(og);
        og.connect(padFilter);
        osc.start();
        return osc;
      });
      this.padGain = padGain;

      // Primary living chapter voice loop (every ~2.3s)
      this.voiceTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const ch = this.currentChapter;
        if (ch === 0) {
          this.playHeartbeat(0.24);
          if (Math.random() < 0.48) this.playOwlHoot();
        } else if (ch === 1) {
          this.playJungleBirdCall();
        } else if (ch === 2) {
          if (Math.random() < 0.6) this.playFootstepThud();
          else this.playStartledFlock();
        } else if (ch === 3) {
          if (Math.random() < 0.5) this.playDistantBellow();
        } else if (ch === 4) {
          this.playHeartbeat(0.28);
          if (Math.random() < 0.68) this.playWarmBreathing(0.2, 1.45);
        } else if (ch === 5) {
          if (Math.random() < 0.55) this.playRollingThunder(0.26);
          else this.playEmberCrackles();
        } else if (ch === 6) {
          this.playMuseumDroplet();
        } else if (ch === 7) {
          this.playCelestialHarp();
        }
      }, 2350);

      // Secondary counter-rhythm voice layer (every ~3.7s) for rich spatial call-and-response!
      this.secondaryTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const ch = this.currentChapter;
        if (ch === 0) {
          this.playWarmBreathing(0.14, 1.9);
        } else if (ch === 1) {
          if (Math.random() < 0.62) this.playJungleBirdCall();
          else this.playPterosaurCall();
        } else if (ch === 3) {
          if (Math.random() < 0.55) this.playWarmBreathing(0.16, 1.7);
        } else if (ch === 4) {
          this.playLeafRustle();
        } else if (ch === 5) {
          this.playEmberCrackles();
        } else if (ch === 6) {
          this.playMuseumDroplet();
        } else if (ch === 7) {
          this.playCelestialHarp();
        }
      }, 3750);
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

  /** Crossfade environmental beds smoothly per active chapter. */
  public updateAmbience(progress: number): void {
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain || !this.droneGain || !this.padGain || !this.droneFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    let windF = 280; let windG = 0.08; let droneG = 0.06; let droneF = 105; let padG = 0.0001;
    let freqA = 41.2; let freqB = 61.7;

    if (progress < 0.13) {
      windF = 190; windG = 0.06; droneG = 0.11; droneF = 92; freqA = 36.7; freqB = 55.0;
    } else if (progress < 0.27) {
      windF = 640; windG = 0.17; droneG = 0.025; droneF = 90; padG = 0.008;
    } else if (progress < 0.4) {
      windF = 360; windG = 0.11; droneG = 0.085; droneF = 88; freqA = 38.9; freqB = 58.3;
    } else if (progress < 0.55) {
      windF = 280; windG = 0.075; droneG = 0.125; droneF = 148; freqA = 43.7; freqB = 65.4;
    } else if (progress < 0.69) {
      windF = 410; windG = 0.08; droneG = 0.115; droneF = 132; freqA = 41.2; freqB = 58.3;
    } else if (progress < 0.82) {
      windF = 780; windG = 0.21; droneG = 0.14; droneF = 185; freqA = 46.2; freqB = 69.3;
    } else if (progress < 0.92) {
      windF = 310; windG = 0.06; droneG = 0.035; droneF = 92; padG = 0.032;
    } else {
      windF = 210; windG = 0.022; droneG = 0.015; droneF = 80; padG = 0.088;
    }

    this.windFilter.frequency.setTargetAtTime(windF, now, 0.4);
    this.windGain.gain.setTargetAtTime(windG, now, 0.4);
    this.droneGain.gain.setTargetAtTime(droneG, now, 0.4);
    this.droneFilter.frequency.setTargetAtTime(droneF, now, 0.4);
    this.padGain.gain.setTargetAtTime(padG, now, 0.5);
    this.droneA?.frequency.setTargetAtTime(freqA, now, 0.55);
    this.droneB?.frequency.setTargetAtTime(freqB, now, 0.55);
  }

  /** Immediate rich entrance voice when crossing into any chapter. */
  public playChapterCue(chapterIndex: number): void {
    this.currentChapter = chapterIndex;
    if (!this.enabled || !this.ctx || this.ctx.state !== "running" || !this.masterGain) return;

    switch (chapterIndex) {
      case 0:
        this.playHeartbeat(0.24);
        window.setTimeout(() => this.playOwlHoot(), 380);
        break;
      case 1:
        this.playJungleBirdCall();
        window.setTimeout(() => this.playPterosaurCall(), 600);
        break;
      case 2:
        this.playFootstepThud();
        window.setTimeout(() => this.playStartledFlock(), 450);
        break;
      case 3:
        this.playDistantBellow();
        break;
      case 4:
        this.playWarmBreathing(0.26, 1.85);
        this.playHeartbeat(0.28);
        break;
      case 5:
        this.playRollingThunder(0.36);
        window.setTimeout(() => this.playEmberCrackles(), 600);
        break;
      case 6:
        this.playMuseumDroplet();
        window.setTimeout(() => this.playMuseumDroplet(), 420);
        break;
      case 7:
        this.playCelestialHarp();
        break;
      default:
        break;
    }
  }

  /** 00 — Deep nocturnal owl-like resonant hoot floating in forest reverb. */
  private playOwlHoot(): void {
    if (!this.ctx || this.currentChapter !== 0) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.4;
    for (const [offset, freq, dur, vol] of [[0, 392, 0.34, 0.055], [0.42, 349, 0.52, 0.048]] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 1.04, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + offset + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(vol, now + offset + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(g);
      this.connectSpatial(g, pan, 0.72);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.05);
    }
  }

  /** 01 — Multi-species stereo tropical birdsong (melodic whistles + trills). */
  private playJungleBirdCall(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.6;
    const species = Math.floor(Math.random() * 3);
    const base = species === 0 ? 1950 + Math.random() * 850 : species === 1 ? 2600 + Math.random() * 900 : 1450 + Math.random() * 450;
    const pattern = species === 0 ? [0, 0.16, 0.34] : species === 1 ? [0, 0.09, 0.18, 0.28] : [0, 0.24];

    pattern.forEach((offset, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const f0 = base * (idx === 1 ? 1.24 : idx === 2 ? 0.95 : 1.0);
      osc.frequency.setValueAtTime(f0, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f0 * (idx % 2 === 0 ? 1.36 : 0.78), now + offset + 0.1);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(species === 2 ? 0.055 : 0.068, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);

      osc.connect(g);
      this.connectSpatial(g, pan, 0.65);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  /** 01 — Distant echoing pterosaur cry across the misty valley. */
  private playPterosaurCall(): void {
    if (!this.ctx || this.currentChapter !== 1) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.5;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.72);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1180, now);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.72);
    filter.Q.value = 3.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    osc.connect(filter);
    filter.connect(g);
    this.connectSpatial(g, pan, 0.78);
    osc.start(now);
    osc.stop(now + 0.84);
  }

  /** 02 — Startled distant flock chirps rising away in stereo canyon reverb. */
  private playStartledFlock(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let b = 0; b < 4; b += 1) {
      const off = b * 0.11 + Math.random() * 0.06;
      const f = 1700 + Math.random() * 1400;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + off);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + off + 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.linearRampToValueAtTime(0.036, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.1);
      osc.connect(g);
      this.connectSpatial(g, -0.6 + b * 0.4, 0.78);
      osc.start(now + off);
      osc.stop(now + off + 0.12);
    }
  }

  /** 03 — Majestic deep resonant dinosaur canyon bellow (organic filtered harmonics + reverb!). */
  private playDistantBellow(): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.5;

    // 1) Deep resonant fundamental (sine + slight octave warmth, zero harsh sawtooth buzz!)
    const f1 = this.ctx.createOscillator();
    const f2 = this.ctx.createOscillator();
    f1.type = "sine";
    f2.type = "triangle";
    f1.frequency.setValueAtTime(62, now);
    f1.frequency.linearRampToValueAtTime(86, now + 0.55);
    f1.frequency.exponentialRampToValueAtTime(42, now + 2.4);
    f2.frequency.setValueAtTime(124, now);
    f2.frequency.linearRampToValueAtTime(172, now + 0.55);
    f2.frequency.exponentialRampToValueAtTime(84, now + 2.4);

    const formant = this.ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.setValueAtTime(160, now);
    formant.frequency.linearRampToValueAtTime(340, now + 0.55);
    formant.frequency.exponentialRampToValueAtTime(120, now + 2.35);
    formant.Q.value = 1.6;

    const vg = this.ctx.createGain();
    vg.gain.setValueAtTime(0.0001, now);
    vg.gain.linearRampToValueAtTime(0.28, now + 0.35);
    vg.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

    f1.connect(vg);
    f2.connect(formant);
    formant.connect(vg);
    this.connectSpatial(vg, pan, 0.72);
    f1.start(now); f2.start(now);
    f1.stop(now + 2.6); f2.stop(now + 2.6);

    // 2) Warm breathy air chest layer echoing in canyon
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bf = this.ctx.createBiquadFilter();
    bf.type = "bandpass";
    bf.frequency.setValueAtTime(280, now);
    bf.frequency.linearRampToValueAtTime(620, now + 0.55);
    bf.frequency.exponentialRampToValueAtTime(180, now + 2.3);
    bf.Q.value = 0.9;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.18, now + 0.3);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    breath.connect(bf);
    bf.connect(bg);
    this.connectSpatial(bg, pan, 0.75);
    breath.start(now);
    breath.stop(now + 2.5);
  }

  /** 00, 03 & 04 — Deep organic warm predator breathing (inhale + textured misty exhale). */
  private playWarmBreathing(peak: number, duration: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(190, now);
    filter.frequency.linearRampToValueAtTime(420, now + duration * 0.35);
    filter.frequency.exponentialRampToValueAtTime(140, now + duration);
    filter.Q.value = 1.05;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + duration * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    breath.connect(filter);
    filter.connect(g);
    this.connectSpatial(g, (Math.random() - 0.5) * 0.5, 0.48);
    breath.start(now);
    breath.stop(now + duration + 0.1);
  }

  /** 04 — Subtle close undergrowth leaf rustle. */
  private playLeafRustle(): void {
    if (!this.ctx || !this.noiseBuffer || this.currentChapter !== 4) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    src.connect(filter);
    filter.connect(g);
    this.connectSpatial(g, (Math.random() - 0.5) * 1.4, 0.4);
    src.start(now);
    src.stop(now + 0.72);
  }

  /** 05 — Rolling cinematic distant sky-thunder & atmospheric shockwave washed in reverb. */
  private playRollingThunder(peak: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.1;

    const sub = this.ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 1.9);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(peak * 0.95, now + 0.09);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    sub.connect(sg);
    this.connectSpatial(sg, pan, 0.6);
    sub.start(now);
    sub.stop(now + 2.2);

    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const rf = this.ctx.createBiquadFilter();
    rf.type = "lowpass";
    rf.frequency.setValueAtTime(1250, now);
    rf.frequency.exponentialRampToValueAtTime(120, now + 2.8);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.0001, now);
    rg.gain.linearRampToValueAtTime(peak, now + 0.14);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);
    rumble.connect(rf);
    rf.connect(rg);
    this.connectSpatial(rg, pan, 0.85);
    rumble.start(now);
    rumble.stop(now + 3.0);
  }

  /** 05 — Delicate warm fire / ash ember crackle pops in stereo space. */
  private playEmberCrackles(): void {
    if (!this.ctx || !this.noiseBuffer || this.currentChapter !== 5) return;
    const now = this.ctx.currentTime;
    for (let k = 0; k < 5; k += 1) {
      const off = k * 0.18 + Math.random() * 0.15;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800 + Math.random() * 2400;
      filter.Q.value = 4.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.linearRampToValueAtTime(0.065, now + off + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.045);
      src.connect(filter);
      filter.connect(g);
      this.connectSpatial(g, (Math.random() - 0.5) * 1.6, 0.35);
      src.start(now + off);
      src.stop(now + off + 0.06);
    }
  }

  /** 06 — Resonant stone/glass mineral droplet echoing in a serene cavern. */
  private playMuseumDroplet(): void {
    if (!this.ctx) return;
    const scale = [293.66, 369.99, 440.0, 587.33, 659.25];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    osc.connect(g);
    this.connectSpatial(g, (Math.random() - 0.5) * 1.5, 0.85);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  /** 07 — Soft stereo celestial harp arpeggio notes drifting over the golden chord pad. */
  private playCelestialHarp(): void {
    if (!this.ctx) return;
    const scale = [293.66, 369.99, 440.0, 554.37, 587.33, 739.99];
    const now = this.ctx.currentTime;
    const f = scale[Math.floor(Math.random() * scale.length)];
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, now);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.068, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(filter);
    filter.connect(g);
    this.connectSpatial(g, (Math.random() - 0.5) * 1.4, 0.88);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  /** Interactive golden star chime on Chapter 07 hover/click. */
  public playStarChime(star: number): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
    const freq = notes[Math.max(0, Math.min(notes.length - 1, star - 1))];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    osc.connect(g);
    this.connectSpatial(g, (star - 3) * 0.35, 0.82);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  /** Soft muffled velvet predator double heartbeat (00 & 04). */
  private playHeartbeat(volume: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [offset, fStart, gain] of [[0, 62, volume], [0.24, 52, volume * 0.72]] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.2);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(gain, now + offset + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.26);
      osc.connect(g);
      this.connectSpatial(g, 0, 0.35);
      osc.start(now + offset);
      osc.stop(now + offset + 0.3);
    }
  }

  public playPageTurn(): void {
    this.playCelestialHarp();
  }

  /** 02 — Echoing seismic dinosaur footstep boom + subtle gravel displacement crunch. */
  public playFootstepThud(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.7;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(g);
    this.connectSpatial(g, pan, 0.62);
    osc.start(now);
    osc.stop(now + 0.7);

    if (this.noiseBuffer) {
      const crunch = this.ctx.createBufferSource();
      crunch.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(105, now + 0.48);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.02);
      cg.gain.linearRampToValueAtTime(0.14, now + 0.08);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      crunch.connect(filter);
      filter.connect(cg);
      this.connectSpatial(cg, pan, 0.65);
      crunch.start(now + 0.02);
      crunch.stop(now + 0.62);
    }
  }

  public playPredatorBreath(): void {
    // Safe no-op kept for legacy prototype compatibility
  }

  public dispose(): void {
    this.removeUnlockListeners();
    if (this.voiceTimer !== null) {
      window.clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }
    if (this.secondaryTimer !== null) {
      window.clearInterval(this.secondaryTimer);
      this.secondaryTimer = null;
    }
    try {
      this.windSource?.stop();
      this.lfoOsc?.stop();
      this.droneA?.stop();
      this.droneB?.stop();
      this.padOscs.forEach((o) => o.stop());
    } catch {
      // Sources may already be stopped if context was never resumed.
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.convolver = null;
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
    this.padOscs = [];
  }
}
