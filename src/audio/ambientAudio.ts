/**
 * Procedural Web Audio API 8-chapter soundscape engine for ENTROPY.
 * Zero external audio files. Automatically arms on mount and unlocks cleanly
 * on the browser's very first pointer/wheel/keydown/touch gesture (autoplay policy).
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
  private heartbeatTimer: number | null = null;
  private insectTimer: number | null = null;
  private currentChapter = 0;
  private enabled = true;
  private unlockBound = false;

  private readonly onFirstGesture = () => {
    this.removeUnlockListeners();
    if (this.enabled) {
      this.ensureContext();
      this.fadeMasterIn();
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
    this.masterGain.gain.setTargetAtTime(0.46, now, 0.45);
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

      // 3-second brown-tinted noise buffer for forest wind, waterfall hush & ash roar
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.028 * white) / 1.028;
        data[i] = lastOut * 3.1;
      }
      this.noiseBuffer = noiseBuffer;

      // Continuous wind / waterfall / ash noise bed
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 260;
      windFilter.Q.value = 0.85;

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

      // Serene golden harmonic pad for Reflection (07) & Museum resonance (06)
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
      padFilter.frequency.value = 460;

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

      // Periodic subtle heartbeat pulse for Chapter 00 & 04
      this.heartbeatTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        if (this.currentChapter === 0) this.playHeartbeat(0.18);
        else if (this.currentChapter === 4) this.playHeartbeat(0.24);
      }, 1750);

      // Periodic delicate forest nocturnal harmonic chirp for Chapter 01
      this.insectTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        if (this.currentChapter === 1) this.playForestChirp();
      }, 2800);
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

  /** Crossfade wind, drone, and golden harmonic pad smoothly per active chapter. */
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
      // 00 — THE EYE: Deep obsidian dread
      windF = 175; windG = 0.05; droneG = 0.11; droneF = 92; freqA = 36.7; freqB = 55.0;
    } else if (progress < 0.27) {
      // 01 — THE LOST WORLD: Night forest breeze + waterfall hush
      windF = 540; windG = 0.14; droneG = 0.035; droneF = 100; padG = 0.012;
    } else if (progress < 0.4) {
      // 02 — FOOTPRINTS: Open canyon wind + seismic earth rumble
      windF = 340; windG = 0.095; droneG = 0.085; droneF = 88; freqA = 38.9; freqB = 58.3;
    } else if (progress < 0.55) {
      // 03 — THE KING: Monumental brassy apex fifth
      windF = 240; windG = 0.065; droneG = 0.135; droneF = 155; freqA = 43.7; freqB = 65.4;
    } else if (progress < 0.69) {
      // 04 — THE HUNT: Tight suffocating proximity pulse
      windF = 420; windG = 0.085; droneG = 0.12; droneF = 135; freqA = 41.2; freqB = 58.3;
    } else if (progress < 0.82) {
      // 05 — EXTINCTION: Sweeping incandescent atmospheric roar
      windF = 760; windG = 0.2; droneG = 0.15; droneF = 195; freqA = 46.2; freqB = 69.3;
    } else if (progress < 0.92) {
      // 06 — WHAT REMAINS: Hollow stone stillness + mineral whisper
      windF = 290; windG = 0.055; droneG = 0.04; droneF = 95; padG = 0.025;
    } else {
      // 07 — REFLECTION: Serene celestial golden chord pad
      windF = 220; windG = 0.028; droneG = 0.02; droneF = 82; padG = 0.068;
    }

    this.windFilter.frequency.setTargetAtTime(windF, now, 0.45);
    this.windGain.gain.setTargetAtTime(windG, now, 0.45);
    this.droneGain.gain.setTargetAtTime(droneG, now, 0.45);
    this.droneFilter.frequency.setTargetAtTime(droneF, now, 0.45);
    this.padGain.gain.setTargetAtTime(padG, now, 0.55);
    this.droneA?.frequency.setTargetAtTime(freqA, now, 0.6);
    this.droneB?.frequency.setTargetAtTime(freqB, now, 0.6);
  }

  /** Play bespoke signature sound cue whenever entering a new chapter. */
  public playChapterCue(chapterIndex: number): void {
    this.currentChapter = chapterIndex;
    if (!this.enabled || !this.ctx || this.ctx.state !== "running" || !this.masterGain) return;

    switch (chapterIndex) {
      case 0: this.playHeartbeat(0.22); break;
      case 1: this.playPageTurn(980, 520, 0.14); break;
      case 2: this.playFootstepThud(); break;
      case 3: this.playHornSwell(55.0, 0.24, 1.35); break;
      case 4: this.playHeartbeat(0.26); break;
      case 5: this.playPageTurn(1450, 320, 0.24); break;
      case 6: this.playMineralChime(587.33, 0.12); break; // D5 stone chime
      case 7: this.playMineralChime(440.0, 0.14); break;  // A4 golden chime
      default: break;
    }
  }

  private playHeartbeat(volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (const [offset, fStart, gain] of [[0, 62, volume], [0.22, 54, volume * 0.72]] as const) {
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

  private playForestChirp(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freq = 2400 + Math.random() * 900;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.018, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  private playHornSwell(baseFreq: number, peakGain: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.96, now + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(140, now);
    filter.frequency.linearRampToValueAtTime(280, now + duration * 0.35);
    filter.frequency.exponentialRampToValueAtTime(110, now + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + duration * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.08);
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

  public playPageTurn(fStart = 1100, fEnd = 480, peak = 0.16): void {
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

  public playFootstepThud(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(78, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.56);
  }

  public playPredatorBreath(): void {
    // Preserved as a safe no-op method for backwards compatibility with older prototypes
  }

  public dispose(): void {
    this.removeUnlockListeners();
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.insectTimer !== null) {
      window.clearInterval(this.insectTimer);
      this.insectTimer = null;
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
