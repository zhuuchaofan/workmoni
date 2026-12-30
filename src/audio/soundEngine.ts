/**
 * 零外部资源的 Web Audio API 程序化音效与环境雨声引擎。
 * 首次用户交互时自动解锁 AudioContext，兼容单文件离线 HTML 与移动端 Safari/Chrome。
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private sfxEnabled = true;
  private rainEnabled = true;

  public configure(sfxEnabled: boolean, rainEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    this.rainEnabled = rainEnabled;
    if (!rainEnabled) {
      this.stopRain();
    } else if (this.ctx && this.ctx.state === 'running') {
      this.startRain();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.rainEnabled) {
      this.startRain();
    }
  }

  public startRain(): void {
    if (!this.rainEnabled || !this.ctx || this.rainNode) return;
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // 温和粉红/布朗滤波噪声模拟绵密雨声
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
        data[i] *= 2.8;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.6;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.055;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.rainNode = src;
      this.rainGain = gain;
    } catch {
      // ignore
    }
  }

  public stopRain(): void {
    try {
      this.rainNode?.stop();
      this.rainNode?.disconnect();
      this.rainGain?.disconnect();
    } catch {
      // ignore
    }
    this.rainNode = null;
    this.rainGain = null;
  }

  public playTypeTick(pitch = 240): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch + (Math.random() - 0.5) * 28, now);
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // ignore
    }
  }

  public playCue(cue: 'message' | 'coin' | 'desk_slam' | 'warning' | 'stamp' | 'boomerang' | 'click'): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    try {
      if (cue === 'click') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now);
        g.gain.setValueAtTime(0.02, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.045);
      } else if (cue === 'message') {
        [660, 880].forEach((freq, i) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.07);
          g.gain.setValueAtTime(0.04, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.14);
          osc.connect(g);
          g.connect(this.ctx!.destination);
          osc.start(now + i * 0.07);
          osc.stop(now + i * 0.07 + 0.15);
        });
      } else if (cue === 'coin') {
        [988, 1319].forEach((freq, i) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.06);
          g.gain.setValueAtTime(0.045, now + i * 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.18);
          osc.connect(g);
          g.connect(this.ctx!.destination);
          osc.start(now + i * 0.06);
          osc.stop(now + i * 0.06 + 0.19);
        });
      } else if (cue === 'desk_slam' || cue === 'stamp') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(cue === 'stamp' ? 140 : 95, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (cue === 'warning') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.linearRampToValueAtTime(280, now + 0.35);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (cue === 'boomerang') {
        // 降调略走音小调钢琴和弦：克制而扎心的记忆闪回
        const freqs = [220.0, 261.63, 329.63, 415.3];
        freqs.forEach((f, idx) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f * (1 - 0.008 * (idx + 1)), now + idx * 0.06);
          osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.8);
          g.gain.setValueAtTime(0.0001, now + idx * 0.06);
          g.gain.linearRampToValueAtTime(0.045, now + idx * 0.06 + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
          osc.connect(g);
          g.connect(this.ctx!.destination);
          osc.start(now + idx * 0.06);
          osc.stop(now + 2.2);
        });
      }
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
