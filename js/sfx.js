/* sfx.js — 全程序化合成音效 + 原创爵士循环（无外部音频文件，离线可用）
   风格参考：怪盗题材的短促电子提示音、磁带噪底、纸页翻动、机械咔哒、七和弦爵士 */
window.P5 = window.P5 || {};
(function (P) {
  let ctx = null, master, sfxBus, bgmBus, verb, verbSend, noiseBuf, analyser;
  let sfxOn = false, bgmOn = false;
  let bgmTimer = null, nextStepTime = 0, stepIdx = 0, hoverAt = 0;

  const BPM = 132;
  const STEP = 60 / BPM / 4;      // 16 分音符时长
  const BARS = 4, STEPS = BARS * 16;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------------- context / buses ---------------- */
  function makeIR(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 12000;
    lp.connect(master);

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(analyser);

    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(lp);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0; bgmBus.connect(lp);

    verb = ctx.createConvolver();
    verb.buffer = makeIR(1.6, 2.6);
    verbSend = ctx.createGain(); verbSend.gain.value = 0.3;
    verbSend.connect(verb); verb.connect(master);

    const len = Math.floor(ctx.sampleRate * 2.0);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

    return ctx;
  }

  /* ---------------- tiny synth primitives ---------------- */
  function tone(o) {
    // o: {f, to, type, t, dur, gain, dest, verb, attack, fm}
    const t = o.t, dur = o.dur || 0.2, dest = o.dest || sfxBus;
    let src;
    if (o.fm) {
      // FM-ish bell: 载波 + 调制器
      const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
      car.type = o.type || 'sine'; mod.type = 'sine';
      car.frequency.setValueAtTime(o.f, t);
      mod.frequency.setValueAtTime(o.f * o.fm, t);
      mg.gain.setValueAtTime(o.f * o.fmAmt, t);
      mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.9);
      mod.connect(mg); mg.connect(car.frequency);
      mod.start(t); mod.stop(t + dur + 0.05);
      src = car;
    } else {
      src = ctx.createOscillator();
      src.type = o.type || 'sine';
      src.frequency.setValueAtTime(o.f, t);
      if (o.to) src.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.92);
    }
    const g = ctx.createGain();
    const a = o.attack == null ? 0.008 : o.attack;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain == null ? 0.12 : o.gain), t + Math.max(0.004, a));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g); g.connect(dest);
    if (o.verb) { const s = ctx.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(verbSend); }
    src.start(t); src.stop(t + dur + 0.05);
    return g;
  }

  function hiss(o) {
    // o: {t, dur, gain, type, f0, f1, q, dest, verb}
    const t = o.t, dur = o.dur || 0.2, dest = o.dest || sfxBus;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.playbackRate.value = o.rate || 1;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1200, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur * 0.95);
    f.Q.value = o.q == null ? 1.1 : o.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain == null ? 0.1 : o.gain), t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    if (o.verb) { const vg = ctx.createGain(); vg.gain.value = o.verb; g.connect(vg); vg.connect(verbSend); }
    s.start(t); s.stop(t + dur + 0.05);
  }

  /* ---------------- one-shot library ---------------- */
  const LIB = {
    // UI：短促、明亮、带一点电子味
    hover: function (t) {
      tone({ t: t, f: 1560, to: 1220, type: 'square', dur: 0.05, gain: 0.035 });
      hiss({ t: t, dur: 0.03, gain: 0.02, type: 'highpass', f0: 4200 });
    },
    select: function (t) {
      tone({ t: t, f: 988, type: 'square', dur: 0.055, gain: 0.06 });
      tone({ t: t + 0.055, f: 1319, type: 'square', dur: 0.12, gain: 0.055, verb: 0.25 });
      hiss({ t: t, dur: 0.05, gain: 0.05, type: 'bandpass', f0: 3200, f1: 1800 });
    },
    cancel: function (t) {
      tone({ t: t, f: 740, type: 'square', dur: 0.06, gain: 0.05 });
      tone({ t: t + 0.06, f: 494, to: 392, type: 'triangle', dur: 0.16, gain: 0.05 });
    },
    // 翻页：纸张摩擦 + 落页闷响
    turn: function (t) {
      hiss({ t: t, dur: 0.42, gain: 0.16, type: 'bandpass', f0: 520, f1: 2700, q: 0.8, attack: 0.05 });
      hiss({ t: t + 0.06, dur: 0.3, gain: 0.07, type: 'highpass', f0: 3000, attack: 0.04 });
      tone({ t: t + 0.3, f: 96, to: 62, type: 'sine', dur: 0.24, gain: 0.16 });
    },
    thud: function (t) {
      tone({ t: t, f: 120, to: 66, type: 'sine', dur: 0.22, gain: 0.13 });
      hiss({ t: t, dur: 0.16, gain: 0.05, type: 'lowpass', f0: 700, f1: 220 });
    },
    // 机关弹起：弹簧 + 纸片
    fold: function (t) {
      tone({ t: t, f: 190, to: 560, type: 'triangle', dur: 0.26, gain: 0.09, verb: 0.2 });
      hiss({ t: t, dur: 0.22, gain: 0.07, type: 'bandpass', f0: 1800, f1: 3600, q: 1.4 });
    },
    pop: function (t) {
      tone({ t: t, f: 620, to: 300, type: 'sine', dur: 0.1, gain: 0.1 });
      hiss({ t: t, dur: 0.06, gain: 0.05, type: 'bandpass', f0: 2400 });
    },
    click: function (t) {
      tone({ t: t, f: 900, to: 700, type: 'square', dur: 0.035, gain: 0.045 });
      hiss({ t: t, dur: 0.03, gain: 0.05, type: 'bandpass', f0: 3600, q: 2 });
    },
    // 铜铃：金属泛音 + 长尾
    bell: function (t) {
      [1, 2.02, 2.97, 4.1].forEach(function (r, i) {
        tone({
          t: t + i * 0.004, f: 880 * r, type: 'sine',
          dur: 1.4 / (1 + i * 0.5), gain: 0.1 / (1 + i * 0.9), verb: 0.5
        });
      });
      hiss({ t: t, dur: 0.06, gain: 0.05, type: 'highpass', f0: 5200 });
    },
    // 木门/铁门：吱呀 + 轻撞
    door: function (t) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.30, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      g.connect(sfxBus);
      const s = ctx.createOscillator();
      s.type = 'sawtooth';
      s.frequency.setValueAtTime(120, t);
      s.frequency.linearRampToValueAtTime(96, t + 0.35);
      s.frequency.linearRampToValueAtTime(152, t + 0.75);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 3;
      bp.frequency.setValueAtTime(520, t);
      bp.frequency.linearRampToValueAtTime(880, t + 0.62);
      s.connect(bp); bp.connect(g);
      s.start(t); s.stop(t + 0.92);
      hiss({ t: t + 0.05, dur: 0.7, gain: 0.05, type: 'bandpass', f0: 700, f1: 1600, q: 3 });
      tone({ t: t + 0.55, f: 88, to: 58, type: 'sine', dur: 0.35, gain: 0.14 });
    },
    // 木桥落板
    clack: function (t) {
      [0, 0.09].forEach(function (d, i) {
        hiss({ t: t + d, dur: 0.09, gain: 0.11 - i * 0.03, type: 'bandpass', f0: 1100, f1: 620, q: 3 });
        tone({ t: t + d, f: 210 - i * 30, to: 150, type: 'triangle', dur: 0.12, gain: 0.1 });
      });
    },
    // 书页哗啦（图书馆）
    pages: function (t) {
      for (let i = 0; i < 5; i++) {
        const d = i * 0.07 + Math.random() * 0.03;
        hiss({ t: t + d, dur: 0.14, gain: 0.055, type: 'bandpass', f0: 1600 + Math.random() * 1600, f1: 900, q: 1.2 });
      }
      tone({ t: t + 0.34, f: 104, to: 74, type: 'sine', dur: 0.2, gain: 0.09 });
    },
    // 齿轮棘轮
    gear: function (t) {
      for (let i = 0; i < 7; i++) {
        hiss({ t: t + i * 0.045, dur: 0.035, gain: 0.11 - i * 0.007, type: 'bandpass', f0: 2600 - i * 120, q: 4 });
      }
      tone({ t: t, f: 150, to: 92, type: 'square', dur: 0.28, gain: 0.05 });
    },
    // 风
    wind: function (t) {
      hiss({ t: t, dur: 1.6, gain: 0.16, type: 'lowpass', f0: 560, f1: 1700, attack: 0.28 });
      hiss({ t: t + 0.1, dur: 1.3, gain: 0.08, type: 'bandpass', f0: 900, f1: 2600, q: 0.7, attack: 0.22 });
    },
    // 灯塔亮起：上行的微光
    light: function (t) {
      [0, 0.09, 0.2, 0.34].forEach(function (d, i) {
        tone({ t: t + d, f: hz(72 + i * 5), type: 'sine', dur: 1.6 - i * 0.15, gain: 0.055, verb: 0.6 });
      });
      hiss({ t: t, dur: 0.7, gain: 0.05, type: 'highpass', f0: 3000, f1: 7000, attack: 0.2 });
    },
    chime: function (t) {
      [76, 79, 83].forEach(function (m, i) {
        tone({ t: t + i * 0.09, f: hz(m), type: 'sine', dur: 1.1 - i * 0.15, gain: 0.07, verb: 0.55 });
      });
    },
    whoosh: function (t) {
      hiss({ t: t, dur: 0.5, gain: 0.15, type: 'bandpass', f0: 300, f1: 2400, q: 0.6, attack: 0.08 });
      hiss({ t: t + 0.02, dur: 0.4, gain: 0.08, type: 'bandpass', f0: 1800, f1: 400, q: 0.9 });
    },
    // 盖章式重击 —— 怪盗味儿
    stamp: function (t) {
      hiss({ t: t, dur: 0.14, gain: 0.16, type: 'lowpass', f0: 1400, f1: 300, attack: 0.002 });
      tone({ t: t, f: 190, to: 58, type: 'sine', dur: 0.35, gain: 0.18, verb: 0.35 });
      tone({ t: t, f: 880, to: 660, type: 'square', dur: 0.05, gain: 0.05 });
    }
  };

  /* ---------------- public play ---------------- */
  P.sound = function (name) {
    if (!sfxOn) return;
    if (!ensure()) return;
    const fn = LIB[name];
    if (!fn) return;
    fn(ctx.currentTime + 0.005);
  };

  P.audio = {
    get sfxOn() { return sfxOn; },
    get bgmOn() { return bgmOn; },
    setSfx: function (v) {
      sfxOn = !!v;
      if (sfxOn) { ensure(); P.sound('select'); }
    },
    setBgm: function (v) {
      bgmOn = !!v;
      if (bgmOn) { if (!ensure()) { bgmOn = false; return; } startBgm(); }
      else stopBgm();
    },
    hover: function () {
      if (!sfxOn) return;
      const now = performance.now();
      if (now - hoverAt < 90) return;
      hoverAt = now;
      P.sound('hover');
    },
    // 调试用：返回当前总输出峰值 0..1
    level: function () {
      if (!analyser) return 0;
      const a = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(a);
      let p = 0;
      for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > p) p = v; }
      return p;
    }
  };

  /* ---------------- original acid-jazz loop ---------------- */
  /* 和声：Dm7 | G7 | Cmaj7 | A7 —— 只用了最常见的 ii-V-I-vi 走向，旋律与音色均为本文件即时合成 */
  const CHORDS = [
    { bass: 38, notes: [62, 65, 69, 72] },   // Dm7
    { bass: 43, notes: [59, 62, 65, 67] },   // G7
    { bass: 36, notes: [60, 64, 67, 71] },   // Cmaj7
    { bass: 45, notes: [57, 61, 64, 67] }    // A7
  ];
  const BASS_PAT = [0, 7, 12, 10];          // 根音 / 五度 / 八度 / 七度
  const STAB_STEPS = [2, 7, 10, 15];
  const RIDE_EVERY = 2;

  function bassNote(t, midi, gain) {
    const f = hz(midi);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.01, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass'; flt.frequency.value = 420; flt.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(flt); flt.connect(g); g.connect(bgmBus);
    o.start(t); o.stop(t + 0.45);
  }

  function stab(t, notes, gain) {
    notes.forEach(function (m, i) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz(m), t);
      const mod = ctx.createOscillator();
      mod.type = 'sine'; mod.frequency.value = hz(m) * 2;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(hz(m) * 0.7, t);
      mg.gain.exponentialRampToValueAtTime(1, t + 0.25);
      mod.connect(mg); mg.connect(o.frequency);
      mod.start(t); mod.stop(t + 0.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * (i ? 0.7 : 1), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g); g.connect(bgmBus);
      o.start(t); o.stop(t + 0.3);
    });
  }

  function ride(t, gain) {
    hiss({ t: t, dur: 0.06, gain: gain, type: 'highpass', f0: 6200, attack: 0.003, dest: bgmBus });
    hiss({ t: t, dur: 0.14, gain: gain * 0.4, type: 'bandpass', f0: 3200, q: 2, dest: bgmBus });
  }

  function scheduleStep(s, t) {
    const bar = Math.floor(s / 16) % BARS;
    const si = s % 16;
    const ch = CHORDS[bar];
    const swing = (si % 2) ? STEP * 0.18 : 0;   // 轻微摇摆

    if (si % 4 === 0) {
      const i = (si / 4) | 0;
      bassNote(t + swing, ch.bass + BASS_PAT[i % 4], 0.5);
    }
    if (STAB_STEPS.indexOf(si) >= 0) {
      stab(t + swing + STEP * 0.1, ch.notes, 0.09);
    }
    if (si % RIDE_EVERY === 0) {
      ride(t + swing, si % 8 === 0 ? 0.045 : 0.026);
    }
    if (si === 4 || si === 12) {
      hiss({ t: t + swing, dur: 0.11, gain: 0.045, type: 'bandpass', f0: 1800, q: 1.2, dest: bgmBus });
    }
  }

  function startBgm() {
    if (bgmTimer) return;
    nextStepTime = ctx.currentTime + 0.08;
    stepIdx = 0;
    bgmBus.gain.cancelScheduledValues(ctx.currentTime);
    bgmBus.gain.setValueAtTime(Math.max(0.0001, bgmBus.gain.value), ctx.currentTime);
    bgmBus.gain.linearRampToValueAtTime(0.36, ctx.currentTime + 1.2);

    bgmTimer = setInterval(function () {
      if (!ctx) return;
      while (nextStepTime < ctx.currentTime + 0.2) {
        scheduleStep(stepIdx, nextStepTime);
        nextStepTime += STEP;
        stepIdx = (stepIdx + 1) % STEPS;
      }
    }, 60);
  }

  function stopBgm() {
    if (!bgmTimer) return;
    clearInterval(bgmTimer);
    bgmTimer = null;
    if (ctx) {
      bgmBus.gain.cancelScheduledValues(ctx.currentTime);
      bgmBus.gain.setValueAtTime(bgmBus.gain.value, ctx.currentTime);
      bgmBus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    }
  }

  P.audio.stop = function () {
    sfxOn = false; bgmOn = false;
    stopBgm();
  };
})(window.P5);
