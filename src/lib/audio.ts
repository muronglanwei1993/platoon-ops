// 纯本地 Web Audio API 白噪音 + 番茄完成金属钟声合成器（零外链、离线 100% 可用）

export type AmbientKind = 'off' | 'rain' | 'fireplace' | 'forest' | 'tick';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioNode | null = null;
  private gainNode: GainNode | null = null;
  private tickTimer: number | null = null;
  private currentKind: AmbientKind = 'off';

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
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.noiseNode) {
      try {
        (this.noiseNode as AudioBufferSourceNode).stop?.();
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

  public setAmbient(kind: AmbientKind, volume = 0.25) {
    if (kind === this.currentKind && kind !== 'off') {
      if (this.gainNode) this.gainNode.gain.value = volume;
      return;
    }
    this.stopAmbient();
    if (kind === 'off') return;
    this.currentKind = kind;
    const ctx = this.ensureCtx();

    if (kind === 'tick') {
      this.playTick(volume * 0.45);
      this.tickTimer = window.setInterval(() => this.playTick(volume * 0.45), 1000);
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
    if (this.gainNode) {
      this.gainNode.gain.value = volume;
    }
  }

  private playTick(vol: number) {
    try {
      const ctx = this.ensureCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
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
