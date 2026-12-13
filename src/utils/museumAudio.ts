/**
 * Procedural Web Audio synthesizer for museum chimes, hotspot pins,
 * and optional ambient gallery soundscape (zero external audio files).
 */
export class MuseumAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientEnabled = false;
  public sfxEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playSelectChime(pitchMultiplier = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(
      659.25 * pitchMultiplier,
      now + 0.14
    );

    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(1046.5 * pitchMultiplier, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    oscHarm.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + 0.34);
    oscHarm.stop(now + 0.34);
  }

  public playPinChime(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.06;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playScaleSnap(isTrueRatio: boolean): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTrueRatio ? 392 : 493.88, now);
    osc.frequency.exponentialRampToValueAtTime(
      isTrueRatio ? 587.33 : 440,
      now + 0.12
    );
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public setAmbience(enabled: boolean): void {
    this.ambientEnabled = enabled;
    if (!enabled) {
      this.stopAmbienceNodes();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.ambientOscs.length > 0) return;

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    ambGain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 1.2);
    ambGain.connect(this.masterGain);
    this.ambientGain = ambGain;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.connect(ambGain);

    // Warm D-minor9 museum drone pad (D2, A2, F3, E4)
    const freqs = [73.42, 110.0, 174.61, 329.63];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4;
      osc.connect(filter);
      osc.start();
      this.ambientOscs.push(osc);
    });
  }

  private stopAmbienceNodes(): void {
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }
    const oscs = this.ambientOscs.splice(0);
    setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore
        }
      });
    }, 320);
  }

  public dispose(): void {
    this.ambientEnabled = false;
    this.stopAmbienceNodes();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.ambientGain = null;
  }

  public isAmbienceEnabled(): boolean {
    return this.ambientEnabled;
  }
}
