/**
 * Web Audio API 64-Bit 家用主機級音效合成器 (ConsoleSoundEngine)
 * 符合 iOS / iPadOS Safari 規範：於首次 pointerdown / touchstart 自動解鎖 AudioContext
 */
class ConsoleSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.lastSizzle = 0;
    this.lastWarn = 0;
    this._bindUnlock();
  }

  _bindUnlock() {
    const unlock = () => {
      this.ensure();
      if (this.ctx && this.ctx.state === 'running') {
        this.unlocked = true;
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  ensure() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return !!this.ctx;
  }

  _tone(type, f0, f1, dur, vol = 0.12, delay = 0) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    }
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  tap() {
    this._tone('sine', 520, 740, 0.045, 0.07);
  }

  pickup() {
    this._tone('triangle', 420, 660, 0.07, 0.11);
    this._tone('sine', 660, 880, 0.06, 0.08, 0.035);
  }

  drop() {
    this._tone('triangle', 340, 210, 0.065, 0.1);
  }

  chop() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    // 清脆木砧板剁聲
    this._tone('triangle', 260, 85, 0.055, 0.18);
    // 刀鋒高頻切擊噪音
    const len = Math.floor(this.ctx.sampleRate * 0.035);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.4;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    src.connect(filt).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  chopDone() {
    this._tone('triangle', 587, 587, 0.08, 0.12, 0);
    this._tone('triangle', 880, 880, 0.14, 0.13, 0.07);
  }

  sizzle(kind = 'stove') {
    if (!this.ensure()) return;
    const now = performance.now();
    if (now - this.lastSizzle < 280) return;
    this.lastSizzle = now;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.11);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = kind === 'fryer' ? 2200 : kind === 'rice_cooker' ? 1400 : 3400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.065, t);
    g.gain.exponentialRampToValueAtTime(0.004, t + 0.11);
    src.connect(filt).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  cookReady() {
    // 經典「叮！」出爐鈴聲
    this._tone('sine', 1046.5, 1046.5, 0.28, 0.16, 0);
    this._tone('triangle', 1568, 1568, 0.34, 0.13, 0.05);
    this._tone('sine', 2093, 2093, 0.3, 0.07, 0.09);
  }

  overcookWarn() {
    if (!this.ensure()) return;
    const now = performance.now();
    if (now - this.lastWarn < 650) return;
    this.lastWarn = now;
    this._tone('sawtooth', 840, 620, 0.14, 0.09, 0);
    this._tone('sawtooth', 840, 620, 0.14, 0.09, 0.16);
  }

  burnt() {
    this._tone('sawtooth', 180, 70, 0.35, 0.15, 0);
    this._tone('square', 130, 55, 0.32, 0.1, 0.08);
  }

  wash() {
    this._tone('sine', 380, 620, 0.08, 0.09, 0);
    this._tone('sine', 520, 780, 0.07, 0.07, 0.06);
  }

  washDone() {
    this._tone('sine', 784, 1046, 0.14, 0.12, 0);
    this._tone('triangle', 1318, 1568, 0.18, 0.11, 0.07);
  }

  serveSuccess(combo = 1) {
    const shift = 1 + Math.min(combo - 1, 5) * 0.06;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone('triangle', f * shift, f * shift, 0.22, 0.14, i * 0.065);
      this._tone('sine', f * 2 * shift, f * 2 * shift, 0.18, 0.06, i * 0.065);
    });
  }

  serveWrong() {
    this._tone('sawtooth', 220, 160, 0.18, 0.12, 0);
    this._tone('sawtooth', 165, 110, 0.22, 0.12, 0.12);
  }

  trash() {
    this._tone('triangle', 320, 110, 0.14, 0.11, 0);
  }

  roundOver() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this._tone('triangle', f, f, 0.32, 0.14, i * 0.09);
    });
  }

  ratSqueak() {
    this._tone('sine', 1350, 1850, 0.07, 0.1, 0);
    this._tone('sine', 1600, 1150, 0.08, 0.09, 0.07);
  }

  waterSplash() {
    this._tone('sine', 290, 480, 0.11, 0.1, 0);
    this._tone('triangle', 520, 240, 0.14, 0.09, 0.05);
  }

  feverStart() {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      this._tone('triangle', f, f, 0.25, 0.13, i * 0.055);
    });
  }

  vipArrive() {
    // 華麗皇室小號三連音提示 VIP 美食評論家駕到
    [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => {
      this._tone('triangle', f, f, 0.24, 0.14, i * 0.075);
      this._tone('sine', f * 1.5, f * 1.5, 0.18, 0.05, i * 0.075);
    });
  }

  shopBuy() {
    // 清脆收銀機金幣叮噹聲
    this._tone('sine', 1046.5, 1318.5, 0.09, 0.13, 0);
    this._tone('triangle', 1567.98, 2093, 0.22, 0.14, 0.07);
  }

  slicerTick() {
    // 機械切片機清脆俐落的高頻切音
    this._tone('triangle', 520, 260, 0.04, 0.08, 0);
    this._tone('sine', 920, 640, 0.035, 0.05, 0.02);
  }

  faultSpark() {
    // 廚具故障電火花警示音
    this._tone('sawtooth', 980, 320, 0.12, 0.1, 0);
    this._tone('square', 680, 220, 0.14, 0.08, 0.09);
  }

  repairDone() {
    // 搶修完成清脆叮聲
    this._tone('triangle', 523.25, 783.99, 0.12, 0.13, 0);
    this._tone('sine', 1046.5, 1318.5, 0.18, 0.13, 0.08);
  }

  powerDown() {
    // 停電斷電低沉下降音
    this._tone('sawtooth', 420, 95, 0.42, 0.12, 0);
    this._tone('sine', 240, 65, 0.48, 0.1, 0.05);
  }

  powerUp() {
    // 電力恢復上升音
    this._tone('triangle', 220, 660, 0.25, 0.11, 0);
    this._tone('sine', 660, 1046.5, 0.22, 0.1, 0.12);
  }

  achievementUnlock() {
    // 成就解鎖金色號角
    [659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this._tone('triangle', f, f, 0.24, 0.13, i * 0.06);
      this._tone('sine', f * 1.5, f * 1.5, 0.16, 0.05, i * 0.06);
    });
  }

  batSwoop() {
    this._tone('sine', 1650, 920, 0.09, 0.09, 0);
    this._tone('sine', 1420, 760, 0.11, 0.08, 0.08);
  }

  zombieGroan() {
    this._tone('sawtooth', 165, 110, 0.28, 0.11, 0);
    this._tone('triangle', 125, 82, 0.3, 0.09, 0.1);
  }

  bruceWatah() {
    // 李小龍經典高亢戰吼「阿打！」
    this._tone('sawtooth', 320, 880, 0.12, 0.12, 0);
    this._tone('triangle', 880, 620, 0.18, 0.14, 0.11);
  }

  santaHoHo() {
    // 聖誕鈴聲 Ho Ho Ho!
    [784, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      this._tone('sine', f, f * 1.02, 0.16, 0.11, i * 0.08);
    });
  }

  boatSplash() {
    this._tone('sine', 240, 380, 0.1, 0.09, 0);
    this._tone('triangle', 360, 210, 0.12, 0.08, 0.05);
  }
}

window.SFX = new ConsoleSoundEngine();
