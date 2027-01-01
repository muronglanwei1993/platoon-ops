// 纯本地 Web Audio API 白噪音 + 番茄完成金属钟声合成器（零外链、离线 100% 可用）

export type AmbientKind = 'off' | 'rain' | 'fireplace' | 'forest' | 'tick';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private currentKind: AmbientKind = 'off';
  private currentVolume = 0.25;

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stopAmbient() {
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {}
      this.noiseNode = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {}
      this.gainNode = null;
    }
    this.currentKind = 'off';
  }

  private createTickBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate, sampleRate);
    const data = buffer.getChannelData(0);
    const tickSamples = Math.min(sampleRate, Math.floor(sampleRate * 0.05));
    let phase = 0;

    for (let i = 0; i < tickSamples; i++) {
      const t = i / sampleRate;
      const freq = t <= 0.03 ? 1650 * Math.pow(520 / 1650, t / 0.03) : 520;
      phase = (phase + freq / sampleRate) % 1;
      const tri = 4 * Math.abs(phase - 0.5) - 1;
      const attack = t < 0.001 ? t / 0.001 : 1;
      const decay = t <= 0.045 ? Math.pow(0.0001, t / 0.045) : 0;
      data[i] = tri * attack * decay * 0.45;
    }
    return buffer;
  }

  public setAmbient(kind: AmbientKind, volume = 0.25) {
    this.currentVolume = volume;
    if (kind === this.currentKind && kind !== 'off') {
      this.setVolume(volume);
      return;
    }
    this.stopAmbient();
    if (kind === 'off') return;
    this.currentKind = kind;
    const ctx = this.ensureCtx();

    if (kind === 'tick') {
      const src = ctx.createBufferSource();
      src.buffer = this.createTickBuffer(ctx);
      src.loop = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.noiseNode = src;
      this.gainNode = gain;
      return;
    }

    // Generate 3-second seamless pink/brown noise buffer
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
        data[i] = pink;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (kind === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;
    } else if (kind === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.9;
    } else {
      // forest breeze
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      filter.Q.value = 0.5;
    }

    const gain = ctx.createGain();
    gain.gain.value = volume;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.noiseNode = src;
    this.gainNode = gain;
  }

  public setVolume(volume: number) {
    this.currentVolume = volume;
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.015);
    } else if (this.gainNode) {
      this.gainNode.gain.value = volume;
    }
  }

  // Luxury champagne bell chord when Pomodoro / Speech completes
  public playCompletionChime() {
    try {
      const ctx = this.ensureCtx();
      const now = ctx.currentTime;
      const notes = [587.33, 880.0, 1174.66]; // D5 - A5 - D6
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        g.gain.setValueAtTime(0.0001, now + i * 0.14);
        g.gain.linearRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 1.8);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 1.9);
      });
    } catch {}
  }
}

export const soundEngine = new SoundEngine();
