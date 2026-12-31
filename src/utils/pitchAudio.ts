// Synthetic Web Audio API sound effects for tactical referee whistles and leather ball strikes.

class PitchAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions until next user gesture
      });
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const durationSec = 1.0;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private triggerSingleWhistle(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    peakGain: number,
    pitchOffset = 0,
  ): void {
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, startTime);
    master.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.018);
    master.gain.setValueAtTime(peakGain * 0.92, startTime + Math.max(0.03, duration - 0.045));
    master.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    // Classic pea-whistle dual-harmonic chamber tones
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(2680 + pitchOffset, startTime);
    oscA.frequency.exponentialRampToValueAtTime(2740 + pitchOffset, startTime + 0.025);
    oscA.frequency.setValueAtTime(2720 + pitchOffset, startTime + duration - 0.04);
    oscA.frequency.exponentialRampToValueAtTime(2620 + pitchOffset, startTime + duration);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(2865 + pitchOffset, startTime);
    oscB.frequency.exponentialRampToValueAtTime(2910 + pitchOffset, startTime + 0.03);
    oscB.frequency.exponentialRampToValueAtTime(2790 + pitchOffset, startTime + duration);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.35, startTime);

    // Subtle metallic pea trill amplitude modulation
    const trill = ctx.createOscillator();
    trill.type = 'sine';
    trill.frequency.setValueAtTime(34, startTime);
    const trillDepth = ctx.createGain();
    trillDepth.gain.setValueAtTime(peakGain * 0.28, startTime);

    // Air breath component through bandpass filter
    const breath = ctx.createBufferSource();
    breath.buffer = this.getNoiseBuffer(ctx);
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(3100 + pitchOffset, startTime);
    breathFilter.Q.setValueAtTime(3.2, startTime);
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.18, startTime);

    oscA.connect(master);
    oscB.connect(oscBGain);
    oscBGain.connect(master);
    breath.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(master);

    trill.connect(trillDepth);
    trillDepth.connect(master.gain);

    master.connect(ctx.destination);

    oscA.start(startTime);
    oscB.start(startTime);
    trill.start(startTime);
    breath.start(startTime);

    const stopAt = startTime + duration + 0.02;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    trill.stop(stopAt);
    breath.stop(stopAt);
  }

  public playWhistle(variant: 'start' | 'end' | 'pip' = 'start'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.005;

    if (variant === 'start') {
      this.triggerSingleWhistle(ctx, now, 0.24, 0.11);
    } else if (variant === 'end') {
      this.triggerSingleWhistle(ctx, now, 0.14, 0.09, -40);
      this.triggerSingleWhistle(ctx, now + 0.2, 0.34, 0.115, 25);
    } else {
      this.triggerSingleWhistle(ctx, now, 0.1, 0.065, 110);
    }
  }

  public playBallStrike(intensity: 'soft' | 'snap' | 'firm' = 'soft'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.004;

    const presets = {
      soft: { startHz: 148, endHz: 56, thumpGain: 0.22, slapHz: 880, slapGain: 0.09, dur: 0.12 },
      snap: { startHz: 185, endHz: 62, thumpGain: 0.3, slapHz: 1320, slapGain: 0.16, dur: 0.14 },
      firm: { startHz: 168, endHz: 48, thumpGain: 0.38, slapHz: 1080, slapGain: 0.22, dur: 0.18 },
    } as const;

    const p = presets[intensity];

    // 1. Hollow inflated leather body thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(p.startHz, now);
    thump.frequency.exponentialRampToValueAtTime(p.endHz, now + p.dur * 0.65);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.exponentialRampToValueAtTime(p.thumpGain, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);

    // 2. Crisp boot-on-leather impact transient
    const slap = ctx.createBufferSource();
    slap.buffer = this.getNoiseBuffer(ctx);

    const slapFilter = ctx.createBiquadFilter();
    slapFilter.type = 'bandpass';
    slapFilter.frequency.setValueAtTime(p.slapHz, now);
    slapFilter.Q.setValueAtTime(1.8, now);

    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.0001, now);
    slapGain.gain.exponentialRampToValueAtTime(p.slapGain, now + 0.003);
    slapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    slap.connect(slapFilter);
    slapFilter.connect(slapGain);
    slapGain.connect(ctx.destination);

    // 3. Brief turf brush tail
    const turf = ctx.createBufferSource();
    turf.buffer = this.getNoiseBuffer(ctx);
    const turfFilter = ctx.createBiquadFilter();
    turfFilter.type = 'highpass';
    turfFilter.frequency.setValueAtTime(2200, now);
    const turfGain = ctx.createGain();
    turfGain.gain.setValueAtTime(0.0001, now);
    turfGain.gain.linearRampToValueAtTime(p.slapGain * 0.22, now + 0.02);
    turfGain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur + 0.04);

    turf.connect(turfFilter);
    turfFilter.connect(turfGain);
    turfGain.connect(ctx.destination);

    thump.start(now);
    slap.start(now);
    turf.start(now);

    thump.stop(now + p.dur + 0.02);
    slap.stop(now + 0.08);
    turf.stop(now + p.dur + 0.06);
  }

  public playResetCue(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.004;
    this.playBallStrike('soft');
    const tick = ctx.createOscillator();
    tick.type = 'sine';
    tick.frequency.setValueAtTime(520, now + 0.07);
    tick.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    tick.connect(gain);
    gain.connect(ctx.destination);
    tick.start(now + 0.07);
    tick.stop(now + 0.16);
  }
}

export const pitchAudio = new PitchAudioEngine();
