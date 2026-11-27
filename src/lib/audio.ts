/**
 * Tiny Web Audio synth: every sound in ClawMaster HK is generated at runtime,
 * so the whole game ships without a single audio file.
 */

type Ctx = AudioContext;

export class GameAudio {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private motor: { osc: OscillatorNode; gain: GainNode; lfo: OscillatorNode } | null = null;
  muted = false;

  private ensure(): Ctx | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.init(new Ctor());
    } catch {
      return null;
    }
    return this.ctx;
  }

  private init(ctx: Ctx): void {
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    this.master = master;
  }

  async resume(): Promise<void> {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        /* the browser may refuse until a real gesture */
      }
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
    if (muted) this.stopMotor();
  }

  private blip(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    volume = 0.3,
    slideTo?: number,
    delay = 0,
  ): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private noise(duration: number, volume = 0.2, filterHz = 1800): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterHz;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }

  coin(): void {
    this.blip(880, 0.09, "square", 0.18);
    this.blip(1320, 0.16, "square", 0.14, undefined, 0.07);
  }

  ui(): void {
    this.blip(560, 0.05, "triangle", 0.12);
  }

  snap(): void {
    this.blip(420, 0.07, "square", 0.22, 180);
    this.noise(0.08, 0.12, 2600);
  }

  win(pitch = 1): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.blip(f * pitch, 0.26, "triangle", 0.24, undefined, i * 0.085);
      this.blip(f * pitch * 2, 0.18, "sine", 0.08, undefined, i * 0.085);
    });
  }

  bigWin(pitch = 1): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this.blip(f * pitch, 0.4, "triangle", 0.26, undefined, i * 0.1);
    });
    this.noise(0.5, 0.08, 5200);
  }

  slip(): void {
    this.blip(320, 0.28, "sawtooth", 0.16, 90);
    this.noise(0.18, 0.1, 900);
  }

  drop(): void {
    this.blip(180, 0.3, "sine", 0.2, 70);
  }

  error(): void {
    this.blip(220, 0.12, "square", 0.14, 180);
  }

  tick(): void {
    this.blip(1200, 0.04, "sine", 0.08);
  }

  startMotor(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted || this.motor) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 62;
    gain.gain.value = 0.0001;
    lfo.frequency.value = 11;
    lfoGain.gain.value = 4;
    lfo.connect(lfoGain).connect(osc.frequency);
    osc.connect(gain).connect(this.master);
    gain.gain.setTargetAtTime(0.055, ctx.currentTime, 0.08);
    osc.start();
    lfo.start();
    this.motor = { osc, gain, lfo };
  }

  stopMotor(): void {
    const ctx = this.ctx;
    if (!ctx || !this.motor) return;
    const { osc, gain, lfo } = this.motor;
    gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
    const stopAt = ctx.currentTime + 0.25;
    try {
      osc.stop(stopAt);
      lfo.stop(stopAt);
    } catch {
      /* already stopped */
    }
    this.motor = null;
  }

  dispose(): void {
    this.stopMotor();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.master = null;
    }
  }
}
