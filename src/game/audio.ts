// Every sound in the building is synthesised on the fly. No audio files.

type Loop = { stop: () => void };

class Audio {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  muted = false;
  loops = new Map<string, Loop>();

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, when = 0, slide?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseBuffer(seconds = 2) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  private burst(dur = 0.4, freq = 800, vol = 0.2, q = 0.7) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur + 0.1);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case 'blip':
        this.tone(880, 0.07, 'square', 0.06);
        break;
      case 'open':
        this.tone(520, 0.08, 'triangle', 0.1);
        this.tone(780, 0.1, 'triangle', 0.1, 0.06);
        break;
      case 'close':
        this.tone(600, 0.08, 'triangle', 0.08);
        this.tone(400, 0.1, 'triangle', 0.08, 0.05);
        break;
      case 'pickup':
        [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, 'square', 0.07, i * 0.07));
        break;
      case 'stamp':
        this.burst(0.15, 200, 0.35, 1);
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, 0.1 + i * 0.09));
        break;
      case 'achievement':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.18, 'square', 0.05, i * 0.06));
        break;
      case 'success':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.09, i * 0.08));
        break;
      case 'fail':
        this.tone(220, 0.35, 'sawtooth', 0.08, 0, 90);
        this.burst(0.5, 300, 0.18);
        break;
      case 'rotate':
        this.tone(300 + Math.random() * 80, 0.05, 'square', 0.05);
        break;
      case 'ding':
        this.tone(1318, 0.6, 'sine', 0.12);
        this.tone(1046, 0.8, 'sine', 0.1, 0.18);
        break;
      case 'door':
        this.burst(0.6, 180, 0.2, 0.4);
        break;
      case 'water':
        for (let i = 0; i < 5; i++) this.tone(900 + Math.random() * 900, 0.05, 'sine', 0.05, i * 0.05);
        break;
      case 'hit':
        this.burst(0.18, 1200, 0.3, 2);
        this.tone(160, 0.15, 'square', 0.1, 0, 60);
        break;
      case 'hurt':
        this.tone(300, 0.3, 'sawtooth', 0.12, 0, 80);
        break;
      case 'freeze':
        [1760, 2093, 2637].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.06, i * 0.04));
        break;
      case 'quack':
        this.tone(620, 0.08, 'sawtooth', 0.12, 0, 420);
        this.tone(560, 0.1, 'sawtooth', 0.12, 0.11, 360);
        break;
      case 'boom':
        this.burst(1.2, 120, 0.5, 0.3);
        this.tone(80, 1, 'sine', 0.3, 0, 30);
        break;
      case 'type':
        this.tone(1200 + Math.random() * 400, 0.02, 'square', 0.025);
        break;
      case 'coffee':
        this.burst(0.8, 2400, 0.08, 0.5);
        break;
      case 'zap':
        this.tone(1400, 0.12, 'sawtooth', 0.06, 0, 200);
        break;
    }
  }

  /** Looping ambience. Idempotent per name. */
  loop(name: 'rain' | 'alarm' | 'hum' | 'lofi' | 'wind' | 'boiler') {
    if (!this.ctx || !this.master || this.loops.has(name)) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    out.connect(this.master);
    const nodes: AudioScheduledSourceNode[] = [];
    let timer: number | undefined;

    const noise = (freq: number, type: BiquadFilterType, vol: number, q = 0.5) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(3);
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(out);
      src.start();
      nodes.push(src);
      return { f, g };
    };

    if (name === 'rain') {
      noise(1800, 'highpass', 0.05);
      noise(500, 'lowpass', 0.05);
    } else if (name === 'wind') {
      const { f } = noise(400, 'bandpass', 0.06, 0.8);
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.12;
      lg.gain.value = 250;
      lfo.connect(lg).connect(f.frequency);
      lfo.start();
      nodes.push(lfo);
    } else if (name === 'hum' || name === 'boiler') {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = name === 'hum' ? 60 : 42;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = name === 'hum' ? 180 : 120;
      const g = ctx.createGain();
      g.gain.value = name === 'hum' ? 0.05 : 0.09;
      o.connect(f).connect(g).connect(out);
      o.start();
      nodes.push(o);
      if (name === 'boiler') noise(300, 'lowpass', 0.05);
    } else if (name === 'alarm') {
      const o = ctx.createOscillator();
      o.type = 'square';
      const g = ctx.createGain();
      g.gain.value = 0.035;
      o.connect(g).connect(out);
      o.start();
      nodes.push(o);
      let hi = false;
      const tick = () => {
        hi = !hi;
        o.frequency.setTargetAtTime(hi ? 880 : 660, ctx.currentTime, 0.02);
      };
      tick();
      timer = window.setInterval(tick, 420);
    } else if (name === 'lofi') {
      // A tiny generative lo-fi loop: soft chords, a lazy kick, vinyl crackle.
      noise(3000, 'highpass', 0.012);
      const chords = [
        [220, 261.6, 329.6, 392],
        [174.6, 220, 261.6, 329.6],
        [196, 246.9, 293.7, 370],
        [164.8, 196, 246.9, 293.7],
      ];
      let step = 0;
      const bar = () => {
        const t = ctx.currentTime + 0.05;
        const chord = chords[step % chords.length];
        chord.forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = f;
          o.detune.value = Math.random() * 12 - 6;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t + i * 0.03);
          g.gain.exponentialRampToValueAtTime(0.03, t + 0.1 + i * 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1100;
          o.connect(lp).connect(g).connect(out);
          o.start(t);
          o.stop(t + 2.4);
        });
        for (let b = 0; b < 4; b++) {
          const kt = t + b * 0.6;
          if (b === 0 || b === 2) {
            const k = ctx.createOscillator();
            const kg = ctx.createGain();
            k.frequency.setValueAtTime(110, kt);
            k.frequency.exponentialRampToValueAtTime(40, kt + 0.2);
            kg.gain.setValueAtTime(0.12, kt);
            kg.gain.exponentialRampToValueAtTime(0.0001, kt + 0.25);
            k.connect(kg).connect(out);
            k.start(kt);
            k.stop(kt + 0.3);
          }
        }
        step++;
      };
      bar();
      timer = window.setInterval(bar, 2400);
    }

    this.loops.set(name, {
      stop: () => {
        if (timer) clearInterval(timer);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
        setTimeout(() => {
          nodes.forEach((n) => {
            try {
              n.stop();
            } catch {
              /* already stopped */
            }
          });
          out.disconnect();
        }, 900);
      },
    });
  }

  stop(name: string) {
    const l = this.loops.get(name);
    if (l) {
      l.stop();
      this.loops.delete(name);
    }
  }

  stopAll() {
    [...this.loops.keys()].forEach((k) => this.stop(k));
  }
}

export const audio = new Audio();
