/**
 * Procedural Web Audio API soundscape for ENTROPY: The Lost Age.
 * Zero external audio files; strictly gated behind explicit user interaction.
 */
export class PrehistoricAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private enabled = false;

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

      // Build reusable 3-second brown-tinted noise buffer for wind, rustles, and breath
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

      // Forest wind layer slowly modulated by a sub-Hz LFO
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.9;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.085;

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = "sine";
      lfoOsc.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 110;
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

      // Deep ancient earth drone
      const droneA = ctx.createOscillator();
      const droneB = ctx.createOscillator();
      droneA.type = "sine";
      droneB.type = "triangle";
      droneA.frequency.value = 46.2;
      droneB.frequency.value = 69.3;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 115;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.065;

      droneA.connect(droneFilter);
      droneB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);
      droneA.start();
      droneB.start();

      this.droneA = droneA;
      this.droneB = droneB;
      this.droneGain = droneGain;
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.45, now, 0.35);
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  /** Modulate forest wind & earth drone gently with shared story progress [0, 1]. */
  public updateAmbience(progress: number): void {
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain || !this.droneGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const isExtinction = progress > 0.74 && progress < 0.92;
    const targetFreq = isExtinction ? 560 : 280 + Math.sin(progress * Math.PI) * 140;
    const targetWind = progress > 0.9 ? 0.045 : isExtinction ? 0.16 : 0.085;
    const targetDrone = isExtinction ? 0.11 : progress > 0.42 && progress < 0.76 ? 0.095 : 0.055;

    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.4);
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.4);
    this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.4);
  }

  /** Soft parchment page-turn rustle when crossing chapters. */
  public playPageTurn(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.36);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
    source.stop(now + 0.46);
  }

  /** Distant heavy prehistoric footstep thud (Chapter 02). */
  public playFootstepThud(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(78, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.56);
  }

  /** Optional restrained T-Rex low breath / rumble roar (triggered strictly on user click). */
  public playPredatorBreath(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    if (!this.enabled) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.42, now, 0.08);
      this.masterGain.gain.setTargetAtTime(0.0001, now + 2.35, 0.4);
    }

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.linearRampToValueAtTime(86, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(34, now + 1.9);

    const oscFilter = ctx.createBiquadFilter();
    oscFilter.type = "lowpass";
    oscFilter.frequency.setValueAtTime(160, now);
    oscFilter.frequency.linearRampToValueAtTime(340, now + 0.4);
    oscFilter.frequency.exponentialRampToValueAtTime(90, now + 1.9);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.28, now + 0.18);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

    osc.connect(oscFilter);
    oscFilter.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.1);

    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;

    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = "bandpass";
    hissFilter.frequency.setValueAtTime(420, now);
    hissFilter.frequency.exponentialRampToValueAtTime(180, now + 1.7);
    hissFilter.Q.value = 1.1;

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, now);
    hissGain.gain.linearRampToValueAtTime(0.24, now + 0.25);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    hiss.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.masterGain);
    hiss.start(now);
    hiss.stop(now + 1.95);
  }

  public dispose(): void {
    try {
      this.windSource?.stop();
      this.lfoOsc?.stop();
      this.droneA?.stop();
      this.droneB?.stop();
    } catch {
      // Oscillators/sources may already be stopped if context was never resumed.
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.droneGain = null;
    this.noiseBuffer = null;
    this.windSource = null;
    this.lfoOsc = null;
    this.droneA = null;
    this.droneB = null;
    this.enabled = false;
  }
}
