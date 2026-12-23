/**
 * Web Audio API 64-Bit 家用主機級音效與 12 關專屬主題配樂合成器 (ConsoleSoundEngine)
 * 符合 iOS / iPadOS Safari & Android Chrome 規範：
 * - 於首次 pointerdown / touchstart / keydown 自動解鎖 AudioContext
 * - 12 大關卡各自擁有獨立編曲（專屬調式、音色、貝斯、和弦琶音與打擊節奏）
 * - FEVER 狂熱／最後 30 秒衝刺自動加速 +12%，切頁自動靜音省電
 */

const LEVEL_BGM_TRACKS = {
  // 第 1 關：傳統餐廳 — 法式美式小館輕快搖擺 (C Major Bistro Swing)
  level1: {
    title: '小館輕快搖擺',
    bpm: 122,
    leadWave: 'triangle', leadVol: 0.14, leadFilter: 2400, leadDecay: 0.22,
    bassWave: 'sine', bassVol: 0.16,
    arpWave: 'sine', arpVol: 0.055,
    perc: 'swing',
    lead: [
      72, 0, 76, 79, 76, 0, 72, 0,  74, 0, 77, 81, 79, 0, 76, 0,
      79, 0, 81, 84, 81, 79, 76, 0, 74, 76, 74, 71, 72, 0, 0, 0
    ],
    bass: [
      48, 0, 52, 0, 55, 0, 52, 0,   50, 0, 53, 0, 55, 0, 50, 0,
      48, 0, 55, 0, 57, 0, 55, 0,   50, 0, 55, 0, 48, 0, 55, 0
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 67, 64,  62, 65, 69, 65, 59, 62, 67, 62,
      60, 64, 67, 72, 65, 69, 72, 69,  62, 65, 67, 71, 60, 64, 67, 60
    ]
  },

  // 第 2 關：水上餐廳 — 和風水上雅韻古箏與水滴鈴 (D Japanese Yo Pentatonic)
  level2: {
    title: '和風水上雅韻',
    bpm: 110,
    leadWave: 'triangle', leadVol: 0.15, leadFilter: 2600, leadDecay: 0.34,
    bassWave: 'sine', bassVol: 0.14,
    arpWave: 'sine', arpVol: 0.06,
    perc: 'taiko',
    lead: [
      74, 0, 76, 0, 79, 0, 81, 79,  76, 0, 74, 0, 72, 0, 0, 0,
      79, 0, 81, 0, 86, 0, 84, 81,  79, 76, 74, 0, 74, 0, 0, 0
    ],
    bass: [
      50, 0, 0, 0, 57, 0, 55, 0,    50, 0, 0, 0, 48, 0, 50, 0,
      55, 0, 0, 0, 57, 0, 55, 0,    50, 0, 57, 0, 50, 0, 0, 0
    ],
    arp: [
      62, 0, 69, 74, 67, 0, 69, 0,  62, 0, 67, 69, 60, 0, 67, 0,
      67, 0, 74, 79, 69, 0, 74, 0,  62, 0, 69, 74, 62, 0, 0, 0
    ]
  },

  // 第 3 關：快餐店 — 意式活力薄餅狂想 (A Major Diner Tarantella)
  level3: {
    title: '意式活力狂想',
    bpm: 142,
    leadWave: 'square', leadVol: 0.085, leadFilter: 1700, leadDecay: 0.15,
    bassWave: 'triangle', bassVol: 0.15,
    arpWave: 'triangle', arpVol: 0.055,
    perc: 'tarantella',
    lead: [
      69, 73, 76, 73, 69, 73, 76, 0,  74, 78, 81, 78, 76, 0, 73, 0,
      76, 78, 76, 74, 73, 74, 73, 71, 69, 71, 73, 76, 69, 0, 0, 0
    ],
    bass: [
      45, 0, 52, 0, 45, 0, 52, 0,    50, 0, 57, 0, 52, 0, 56, 0,
      52, 0, 56, 0, 45, 0, 52, 0,    50, 0, 52, 0, 45, 0, 52, 0
    ],
    arp: [
      57, 61, 64, 61, 57, 61, 64, 61, 62, 66, 69, 66, 59, 64, 68, 64,
      59, 64, 68, 64, 57, 61, 64, 61, 62, 66, 64, 68, 57, 61, 64, 0
    ]
  },

  // 第 4 關：中菜餐廳 — 粵菜酒樓古箏歡騰 (G Major Pentatonic Festive)
  level4: {
    title: '粵菜酒樓歡騰',
    bpm: 128,
    leadWave: 'triangle', leadVol: 0.15, leadFilter: 2800, leadDecay: 0.24,
    bassWave: 'triangle', bassVol: 0.14,
    arpWave: 'sine', arpVol: 0.06,
    perc: 'guzheng',
    lead: [
      79, 81, 83, 79, 86, 0, 83, 0,   81, 79, 76, 79, 74, 0, 0, 0,
      74, 76, 79, 81, 83, 86, 88, 86, 83, 81, 79, 76, 79, 0, 0, 0
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 50, 0,     45, 0, 52, 0, 50, 0, 47, 0,
      43, 0, 47, 0, 50, 0, 52, 0,     50, 0, 45, 0, 43, 0, 50, 0
    ],
    arp: [
      67, 71, 74, 71, 67, 71, 74, 71, 69, 71, 74, 76, 62, 67, 71, 67,
      67, 69, 71, 74, 76, 74, 71, 69, 67, 71, 74, 71, 67, 0, 74, 0
    ]
  },

  // 第 5 關：冰雪甜點屋 — 冰雪音樂盒水晶圓舞曲 (F Major Celesta Music Box)
  level5: {
    title: '冰雪水晶圓舞曲',
    bpm: 116,
    leadWave: 'sine', leadVol: 0.16, leadFilter: 3800, leadDecay: 0.42,
    bassWave: 'sine', bassVol: 0.13,
    arpWave: 'triangle', arpVol: 0.06,
    perc: 'waltz',
    lead: [
      77, 0, 81, 0, 84, 0, 86, 0,     84, 0, 81, 79, 77, 0, 0, 0,
      81, 0, 84, 0, 89, 0, 88, 86,    84, 0, 81, 79, 77, 0, 0, 0
    ],
    bass: [
      53, 0, 60, 0, 57, 0, 58, 0,     53, 0, 60, 0, 53, 0, 0, 0,
      57, 0, 60, 0, 58, 0, 62, 0,     60, 0, 55, 0, 53, 0, 60, 0
    ],
    arp: [
      65, 69, 72, 69, 65, 70, 74, 70, 65, 69, 72, 69, 65, 69, 72, 69,
      69, 72, 77, 72, 70, 74, 77, 74, 67, 72, 76, 72, 65, 69, 72, 0
    ]
  },

  // 第 6 關：火山燒烤屋 — 熔岩炙熱搖滾節拍 (E Phrygian Dominant Rock)
  level6: {
    title: '熔岩炙熱搖滾',
    bpm: 138,
    leadWave: 'sawtooth', leadVol: 0.08, leadFilter: 1500, leadDecay: 0.18,
    bassWave: 'sawtooth', bassVol: 0.11,
    arpWave: 'triangle', arpVol: 0.055,
    perc: 'rock',
    lead: [
      64, 0, 65, 68, 69, 0, 68, 65,   64, 0, 62, 64, 65, 0, 0, 0,
      71, 0, 72, 71, 69, 68, 65, 64,  68, 65, 64, 62, 64, 0, 0, 0
    ],
    bass: [
      40, 40, 0, 41, 40, 40, 0, 44,   40, 40, 0, 41, 43, 0, 41, 0,
      40, 40, 0, 45, 44, 0, 41, 0,    40, 41, 44, 41, 40, 0, 40, 0
    ],
    arp: [
      52, 56, 59, 56, 53, 56, 60, 56, 52, 56, 59, 56, 53, 57, 60, 57,
      52, 59, 64, 59, 53, 57, 60, 57, 56, 59, 62, 59, 52, 56, 59, 0
    ]
  },

  // 第 7 關：太空拉麵艦 — 星際賽博拉麵電子樂 (A Minor 8-Bit Synthwave)
  level7: {
    title: '星際賽博拉麵',
    bpm: 134,
    leadWave: 'square', leadVol: 0.08, leadFilter: 2100, leadDecay: 0.17,
    bassWave: 'sawtooth', bassVol: 0.10,
    arpWave: 'square', arpVol: 0.04,
    perc: 'synth',
    lead: [
      69, 0, 72, 76, 79, 0, 76, 72,   74, 0, 76, 79, 81, 0, 0, 0,
      84, 0, 83, 81, 79, 0, 76, 74,   72, 74, 76, 72, 69, 0, 0, 0
    ],
    bass: [
      45, 45, 57, 45, 45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43,
      48, 48, 60, 48, 43, 43, 55, 43, 41, 41, 53, 41, 45, 45, 57, 45
    ],
    arp: [
      57, 60, 64, 69, 64, 60, 57, 64, 53, 57, 60, 65, 55, 59, 62, 67,
      60, 64, 67, 72, 55, 59, 62, 67, 53, 57, 60, 64, 57, 60, 64, 69
    ]
  },

  // 第 8 關：吸血鬼城堡 — 哥德古堡管風琴序曲 (D Harmonic Minor Castlevania Gothic)
  level8: {
    title: '哥德古堡管風琴',
    bpm: 126,
    leadWave: 'sawtooth', leadVol: 0.08, leadFilter: 1850, leadDecay: 0.24,
    bassWave: 'triangle', bassVol: 0.15,
    arpWave: 'square', arpVol: 0.042,
    perc: 'gothic',
    lead: [
      74, 0, 77, 81, 80, 77, 74, 73,  74, 0, 69, 73, 74, 0, 0, 0,
      81, 0, 82, 81, 79, 77, 76, 74,  73, 76, 79, 76, 74, 0, 0, 0
    ],
    bass: [
      50, 0, 50, 0, 45, 0, 49, 0,     50, 0, 53, 0, 50, 0, 45, 0,
      46, 0, 46, 0, 43, 0, 46, 0,     45, 0, 49, 0, 50, 0, 45, 0
    ],
    arp: [
      62, 65, 69, 65, 61, 64, 69, 64, 62, 65, 69, 74, 69, 65, 62, 61,
      58, 62, 65, 70, 55, 58, 62, 67, 57, 61, 64, 69, 62, 65, 69, 62
    ]
  },

  // 第 9 關：殭屍中國城 — 唐人街靈異跳躍夜曲 (A Minor Mysterious Chinese Staccato)
  level9: {
    title: '唐人街靈異夜曲',
    bpm: 122,
    leadWave: 'triangle', leadVol: 0.15, leadFilter: 2200, leadDecay: 0.17,
    bassWave: 'sine', bassVol: 0.16,
    arpWave: 'sine', arpVol: 0.055,
    perc: 'jiangshi',
    lead: [
      69, 0, 72, 0, 74, 72, 69, 0,    76, 0, 74, 0, 72, 0, 69, 0,
      81, 0, 79, 76, 74, 0, 72, 0,    74, 72, 69, 67, 69, 0, 0, 0
    ],
    bass: [
      45, 0, 45, 0, 52, 0, 45, 0,     43, 0, 43, 0, 48, 0, 45, 0,
      45, 0, 52, 0, 50, 0, 48, 0,     43, 0, 45, 0, 45, 0, 52, 0
    ],
    arp: [
      57, 0, 64, 0, 60, 0, 64, 0,     55, 0, 62, 0, 57, 0, 64, 0,
      60, 0, 67, 0, 62, 0, 64, 0,     55, 0, 57, 0, 64, 0, 57, 0
    ]
  },

  // 第 10 關：香港大排檔 — 港式功夫熱血大排檔 (G Pentatonic HK Kung-Fu Funk)
  level10: {
    title: '港式功夫大排檔',
    bpm: 136,
    leadWave: 'square', leadVol: 0.085, leadFilter: 1950, leadDecay: 0.16,
    bassWave: 'triangle', bassVol: 0.16,
    arpWave: 'triangle', arpVol: 0.055,
    perc: 'kungfu',
    lead: [
      67, 0, 74, 74, 76, 74, 71, 69,  67, 69, 71, 74, 79, 0, 0, 0,
      81, 79, 76, 74, 76, 79, 74, 0,  71, 74, 71, 69, 67, 0, 0, 0
    ],
    bass: [
      43, 0, 43, 47, 50, 0, 47, 45,   43, 0, 47, 50, 43, 0, 50, 0,
      45, 0, 52, 0, 50, 0, 47, 0,     45, 47, 50, 45, 43, 0, 50, 0
    ],
    arp: [
      55, 62, 67, 62, 57, 64, 69, 64, 55, 59, 62, 67, 62, 59, 55, 62,
      57, 64, 69, 64, 59, 62, 67, 62, 57, 62, 66, 62, 55, 59, 62, 0
    ]
  },

  // 第 11 關：聖誕雪地 — 聖誕雪國歡樂頌 (G Major Festive Sleigh Bells)
  level11: {
    title: '聖誕雪國歡樂頌',
    bpm: 130,
    leadWave: 'triangle', leadVol: 0.15, leadFilter: 3200, leadDecay: 0.26,
    bassWave: 'sine', bassVol: 0.15,
    arpWave: 'sine', arpVol: 0.065,
    perc: 'sleigh',
    lead: [
      71, 71, 71, 0, 71, 71, 71, 0,   71, 74, 67, 69, 71, 0, 0, 0,
      72, 72, 72, 72, 72, 71, 71, 71, 74, 74, 72, 69, 67, 0, 0, 0
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 50, 0,     43, 0, 47, 0, 50, 0, 43, 0,
      48, 0, 52, 0, 43, 0, 50, 0,     50, 0, 54, 0, 43, 0, 50, 0
    ],
    arp: [
      67, 71, 74, 71, 67, 71, 74, 71, 67, 71, 74, 79, 74, 71, 67, 71,
      60, 64, 67, 72, 67, 71, 74, 71, 62, 66, 69, 74, 67, 71, 74, 0
    ]
  },

  // 第 12 關：兩座孤島 — 熱帶孤島鋼鼓海浪曲 (C Major Tropical Steel-Drum Calypso)
  level12: {
    title: '熱帶孤島鋼鼓曲',
    bpm: 120,
    leadWave: 'triangle', leadVol: 0.155, leadFilter: 3000, leadDecay: 0.22,
    bassWave: 'sine', bassVol: 0.16,
    arpWave: 'sine', arpVol: 0.06,
    perc: 'calypso',
    lead: [
      79, 0, 76, 72, 0, 74, 76, 0,    77, 0, 74, 71, 0, 72, 74, 0,
      76, 0, 79, 84, 0, 81, 79, 76,   74, 0, 76, 74, 72, 0, 0, 0
    ],
    bass: [
      48, 0, 0, 55, 0, 0, 52, 0,      53, 0, 0, 55, 0, 0, 50, 0,
      48, 0, 0, 55, 0, 0, 57, 0,      50, 0, 55, 0, 48, 0, 55, 0
    ],
    arp: [
      60, 64, 67, 0, 64, 67, 72, 0,   65, 69, 72, 0, 62, 67, 71, 0,
      60, 64, 67, 72, 65, 69, 72, 0,  62, 67, 71, 67, 60, 64, 67, 0
    ]
  }
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class ConsoleSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this.unlocked = false;
    this.lastSizzle = 0;
    this.lastWarn = 0;

    // 12 關獨立主題 BGM 排程狀態
    this.bgmGain = null;
    this.bgmNoiseBuf = null;
    this.currentBgmLevelId = null;
    this.bgmPlaying = false;
    this.bgmStep = 0;
    this.bgmNextNoteTime = 0;
    this.bgmTimer = 0;
    this.bgmTempoMult = 1.0;

    this._bindUnlock();
    this._bindVisibility();
  }

  _bindUnlock() {
    const unlock = () => {
      this.ensure();
      if (this.ctx && this.ctx.state === 'running') {
        this.unlocked = true;
        if (this.currentBgmLevelId && !this.bgmPlaying) {
          this._resumeBgmScheduler();
        }
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  _bindVisibility() {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this._pauseBgmScheduler();
      } else if (this.currentBgmLevelId && !this.muted && !this.bgmMuted) {
        this.ensure();
        this._resumeBgmScheduler();
      }
    });
  }

  ensure() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && !this.bgmGain) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = (this.muted || this.bgmMuted) ? 0 : 0.22;
      this.bgmGain.connect(this.ctx.destination);
    }
    if (this.ctx && !this.bgmNoiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.12);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
      this.bgmNoiseBuf = buf;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return !!this.ctx;
  }

  setMuted(flag) {
    this.muted = !!flag;
    this._syncBgmVolume();
    if (this.muted) this._pauseBgmScheduler();
    else if (this.currentBgmLevelId && !this.bgmMuted) {
      this.ensure();
      this._resumeBgmScheduler();
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setBgmMuted(flag) {
    this.bgmMuted = !!flag;
    this._syncBgmVolume();
    if (this.bgmMuted) this._pauseBgmScheduler();
    else if (this.currentBgmLevelId && !this.muted) {
      this.ensure();
      this._resumeBgmScheduler();
    }
    return this.bgmMuted;
  }

  toggleBgmMute() {
    return this.setBgmMuted(!this.bgmMuted);
  }

  _syncBgmVolume() {
    if (!this.ctx || !this.bgmGain) return;
    const target = (this.muted || this.bgmMuted) ? 0.0001 : 0.22;
    try {
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    } catch (_) {
      this.bgmGain.gain.value = target;
    }
  }

  getBgmMeta(levelId) {
    return LEVEL_BGM_TRACKS[levelId] || LEVEL_BGM_TRACKS.level1;
  }

  startBgm(levelId) {
    const id = LEVEL_BGM_TRACKS[levelId] ? levelId : 'level1';
    const switching = this.currentBgmLevelId !== id;
    this.currentBgmLevelId = id;
    if (switching) {
      this.bgmStep = 0;
      this.bgmTempoMult = 1.0;
    }
    if (this.muted || this.bgmMuted) return;
    this.ensure();
    this._syncBgmVolume();
    this._resumeBgmScheduler();
  }

  stopBgm() {
    this.currentBgmLevelId = null;
    this.bgmTempoMult = 1.0;
    this._pauseBgmScheduler();
  }

  setBgmTempoBoost(mult = 1.0) {
    const clamped = Math.max(0.85, Math.min(1.3, Number(mult) || 1.0));
    this.bgmTempoMult = clamped;
  }

  _pauseBgmScheduler() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = 0;
    }
    this.bgmPlaying = false;
  }

  _resumeBgmScheduler() {
    if (!this.currentBgmLevelId || this.muted || this.bgmMuted) return;
    if (!this.ctx) return;
    if (this.bgmPlaying && this.bgmTimer) return;
    this.bgmPlaying = true;
    this.bgmNextNoteTime = this.ctx.currentTime + 0.06;
    const self = this;
    this.bgmTimer = setInterval(function () {
      self._scheduleBgmAhead();
    }, 75);
  }

  _scheduleBgmAhead() {
    if (!this.bgmPlaying || !this.ctx || !this.currentBgmLevelId || this.muted || this.bgmMuted) return;
    if (this.ctx.state !== 'running') return;
    const track = this.getBgmMeta(this.currentBgmLevelId);
    const effBpm = track.bpm * (this.bgmTempoMult || 1.0);
    // 每拍 2 個八分音符 (1 step = half-beat)
    const stepDur = (60 / effBpm) * 0.5;
    const lookahead = 0.20;
    let safety = 0;
    if (this.bgmNextNoteTime < this.ctx.currentTime - 0.35) {
      this.bgmNextNoteTime = this.ctx.currentTime + 0.04;
    }
    while (this.bgmNextNoteTime < this.ctx.currentTime + lookahead && safety < 8) {
      this._playBgmStep(track, this.bgmStep, this.bgmNextNoteTime, stepDur);
      this.bgmStep = (this.bgmStep + 1) % 32;
      this.bgmNextNoteTime += stepDur;
      safety += 1;
    }
  }

  _bgmVoice(wave, freq, time, dur, vol, filterHz = 0, detune = 0) {
    if (!this.ctx || !this.bgmGain || !freq) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);
    if (detune) osc.detune.setValueAtTime(detune, time);

    g.gain.setValueAtTime(0.0006, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    if (filterHz > 0) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterHz, time);
      osc.connect(flt).connect(g).connect(this.bgmGain);
    } else {
      osc.connect(g).connect(this.bgmGain);
    }
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _bgmNoise(time, dur, vol, hpFreq = 4500, bp = false) {
    if (!this.ctx || !this.bgmGain || !this.bgmNoiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.bgmNoiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = bp ? 'bandpass' : 'highpass';
    flt.frequency.setValueAtTime(hpFreq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    src.connect(flt).connect(g).connect(this.bgmGain);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _bgmKick(time, vol = 0.22, f0 = 135, f1 = 42, dur = 0.13) {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(f1, time + dur);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(g).connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.015);
  }

  _playBgmStep(track, step, time, stepDur) {
    const leadMidi = track.lead[step];
    const bassMidi = track.bass[step];
    const arpMidi = track.arp[step];

    if (leadMidi) {
      const f = midiToFreq(leadMidi);
      this._bgmVoice(track.leadWave, f, time, Math.max(stepDur * 0.9, track.leadDecay || 0.2), track.leadVol, track.leadFilter || 2400);
      // 冰雪屋／聖誕雪地／孤島鋼鼓加入清澈高八度泛音
      if (track.perc === 'waltz' || track.perc === 'sleigh' || track.perc === 'calypso') {
        this._bgmVoice('sine', f * 2, time, (track.leadDecay || 0.2) * 0.65, track.leadVol * 0.28, 4800);
      }
      // 吸血鬼古堡管風琴加入低八度厚實共鳴
      if (track.perc === 'gothic') {
        this._bgmVoice('triangle', f * 0.5, time, stepDur * 1.2, track.leadVol * 0.5, 1100);
      }
    }

    if (bassMidi) {
      this._bgmVoice(track.bassWave, midiToFreq(bassMidi), time, stepDur * 1.4, track.bassVol, 650);
    }

    if (arpMidi) {
      this._bgmVoice(track.arpWave, midiToFreq(arpMidi), time, stepDur * 0.78, track.arpVol, 1800);
    }

    // 12 種主題特色打擊樂
    const p = track.perc;
    const beat = step % 8;
    if (p === 'swing') {
      if (beat === 0 || beat === 4) this._bgmKick(time, 0.14, 110, 46, 0.1);
      if (beat === 2 || beat === 6 || beat === 7) this._bgmNoise(time, 0.035, 0.038, 6200);
    } else if (p === 'taiko') {
      if (beat === 0) this._bgmKick(time, 0.18, 95, 38, 0.18);
      if (beat === 4) this._bgmKick(time, 0.11, 130, 58, 0.11);
      if (beat === 6) this._bgmVoice('sine', 920, time, 0.045, 0.04, 0); // 竹筒水聲
    } else if (p === 'tarantella') {
      if (beat === 0 || beat === 4) this._bgmKick(time, 0.17, 130, 50, 0.1);
      if (beat % 2 === 1) this._bgmNoise(time, 0.03, 0.045, 7200); // 鈴鼓
    } else if (p === 'guzheng') {
      if (beat === 0) this._bgmKick(time, 0.16, 115, 48, 0.13);
      if (beat === 2 || beat === 6) this._bgmVoice('triangle', 760, time, 0.04, 0.06, 2200); // 木魚響板
      if (beat === 4) this._bgmNoise(time, 0.05, 0.042, 3600, true);
    } else if (p === 'waltz') {
      if (step % 6 === 0) this._bgmKick(time, 0.09, 100, 50, 0.1);
      if (step % 6 === 2 || step % 6 === 4) this._bgmNoise(time, 0.03, 0.028, 8200);
    } else if (p === 'rock') {
      if (beat === 0 || beat === 3 || beat === 4) this._bgmKick(time, 0.24, 145, 42, 0.13);
      if (beat === 2 || beat === 6) this._bgmNoise(time, 0.075, 0.085, 2000, true);
      if (beat % 2 === 1) this._bgmNoise(time, 0.025, 0.032, 7500);
    } else if (p === 'synth') {
      if (beat % 2 === 0) this._bgmKick(time, 0.21, 150, 40, 0.11);
      if (beat === 2 || beat === 6) this._bgmNoise(time, 0.065, 0.065, 2600, true);
      if (beat % 2 === 1) this._bgmNoise(time, 0.025, 0.036, 8500);
    } else if (p === 'gothic') {
      if (beat === 0 || beat === 4) this._bgmKick(time, 0.2, 85, 34, 0.22); // 定音鼓
      if (beat === 6) this._bgmNoise(time, 0.05, 0.04, 3400, true);
    } else if (p === 'jiangshi') {
      // 殭屍跳躍感木魚 + 幽微鈴聲
      if (beat === 0 || beat === 4) this._bgmVoice('triangle', 620, time, 0.05, 0.08, 1600);
      if (beat === 2 || beat === 6) this._bgmVoice('triangle', 840, time, 0.045, 0.07, 2000);
      if (step === 0 || step === 16) this._bgmVoice('sine', 1568, time, 0.22, 0.045, 0);
    } else if (p === 'kungfu') {
      if (beat === 0 || beat === 3 || beat === 6) this._bgmKick(time, 0.22, 138, 44, 0.12);
      if (beat === 2 || beat === 5) this._bgmNoise(time, 0.055, 0.07, 2400, true);
      if (step === 0 || step === 16) this._bgmVoice('triangle', 440, time, 0.16, 0.06, 1400); // 小鑼點睛
    } else if (p === 'sleigh') {
      if (beat === 0 || beat === 4) this._bgmKick(time, 0.14, 118, 48, 0.1);
      // 聖誕雪橇鈴聲每拍清脆搖響！
      this._bgmNoise(time, 0.04, beat % 2 === 0 ? 0.055 : 0.032, 8800);
    } else if (p === 'calypso') {
      if (beat === 0 || beat === 3 || beat === 6) this._bgmKick(time, 0.15, 115, 48, 0.11);
      if (beat % 2 === 1) this._bgmNoise(time, 0.03, 0.042, 6800); // 熱帶沙鈴
    }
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

window.LEVEL_BGM_TRACKS = LEVEL_BGM_TRACKS;
window.SFX = new ConsoleSoundEngine();
