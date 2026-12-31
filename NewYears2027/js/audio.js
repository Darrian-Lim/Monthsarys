/* =====================================================================
   SOUND — off until Karis turns it on. Nothing ever autoplays.
   A soft score is generated live in the browser (E♭ major, slow, like
   a music box under a night sky). If NYE.music.src is set, that file is
   used for the music instead. Sound effects are generated either way.
   ===================================================================== */
window.Sound = (function () {
  "use strict";
  const cfg = (window.NYE && window.NYE.music) || {};
  let ctx = null, master, musicBus, sfxBus, delay, noiseBuf;
  let on = false, timer = 0, nextTime = 0, step = 0, chordIx = 0;
  let audioEl = null, fileFailed = false;
  let musicLevel = 1, musicTarget = 1;

  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  // E♭maj9 · Cm9 · A♭maj7(#11) · B♭sus4 — 4 bars each, ~62 bpm
  const CHORDS = [
    { pad: [51, 58, 62, 65], tones: [70, 74, 75, 77, 79, 82] },
    { pad: [48, 55, 58, 62], tones: [67, 70, 72, 74, 75, 79] },
    { pad: [44, 51, 55, 62], tones: [67, 68, 72, 74, 75, 79] },
    { pad: [46, 51, 53, 58], tones: [65, 70, 72, 75, 77, 82] },
  ];
  const BEAT = 60 / 62, STEPS_PER_CHORD = 16; // eighth notes

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.9;
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7;
    delay = ctx.createDelay(2); delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.36;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
    const wet = ctx.createGain(); wet.gain.value = 0.3;
    delay.connect(fb).connect(lp).connect(delay); delay.connect(wet).connect(master);
    musicBus.connect(master); musicBus.connect(delay);
    sfxBus.connect(master); sfxBus.connect(delay);
    // shared noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener("visibilitychange", () => {
      if (!ctx || !on) return;
      if (document.hidden) { ctx.suspend(); audioEl && audioEl.pause(); }
      else { ctx.resume(); audioEl && !fileFailed && audioEl.play().catch(() => {}); }
    });
    return true;
  }

  /* ---------- instruments ---------- */
  function bell(freq, t, vol, dur, bus) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o1.type = "sine"; o2.type = "sine"; o1.frequency.value = freq; o2.frequency.value = freq * 2.76;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g2.gain.setValueAtTime(vol * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.3);
    o1.connect(g).connect(bus); o2.connect(g2).connect(bus);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function pad(notes, t, dur, vol) {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 820; lp.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 1.8); g.gain.setValueAtTime(vol, t + dur - 1.2); g.gain.linearRampToValueAtTime(0, t + dur + 1.6);
    lp.connect(g).connect(musicBus);
    notes.forEach((n, i) => {
      [-4, 5].forEach(det => {
        const o = ctx.createOscillator(); o.type = i === 0 ? "sine" : "triangle";
        o.frequency.value = NOTE(n); o.detune.value = det;
        const og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.22;
        o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 1.8);
      });
    });
  }
  function noise(t, dur, { type = "bandpass", f = 1200, f2, q = 1, vol = 0.3, attack = 0.005, bus = sfxBus } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl).connect(g).connect(bus);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }

  /* ---------- generated score ---------- */
  function schedule() {
    while (nextTime < ctx.currentTime + 0.4) {
      const ch = CHORDS[chordIx];
      if (step === 0) pad(ch.pad, nextTime, BEAT * 8, 0.085);
      const lvl = musicLevel;
      if (lvl > 0.05) {
        const strong = step % 4 === 0;
        if ((strong && Math.random() < 0.7) || Math.random() < 0.22) {
          const tone = ch.tones[(Math.random() * ch.tones.length) | 0];
          bell(NOTE(tone), nextTime + (Math.random() * 0.02), 0.05 * lvl * (strong ? 1 : 0.7), 2.6, musicBus);
        }
      }
      nextTime += BEAT / 2;
      step++;
      if (step >= STEPS_PER_CHORD) { step = 0; chordIx = (chordIx + 1) % CHORDS.length; }
    }
  }
  function startMusic() {
    if (cfg.src && !fileFailed) {
      if (!audioEl) {
        audioEl = new Audio(cfg.src); audioEl.loop = true; audioEl.preload = "auto";
        audioEl.volume = Math.max(0, Math.min(1, cfg.volume == null ? 0.6 : cfg.volume));
        audioEl.addEventListener("error", () => { fileFailed = true; console.warn("[sound] Could not load " + cfg.src + " — using the generated score instead."); if (on) startMusic(); });
      }
      audioEl.play().catch(() => {});
      return;
    }
    if (timer) return;
    nextTime = ctx.currentTime + 0.1; step = 0;
    timer = setInterval(schedule, 120); schedule();
  }
  function stopMusic() {
    if (audioEl) audioEl.pause();
    clearInterval(timer); timer = 0;
  }
  function setMusicLevel(v, secs = 1.5) {
    musicTarget = v; musicLevel = v;
    if (ctx) musicBus.gain.setTargetAtTime(0.9 * v, ctx.currentTime, secs / 3);
    if (audioEl) {
      const base = cfg.volume == null ? 0.6 : cfg.volume;
      const from = audioEl.volume, to = base * v, t0 = performance.now();
      const tick = () => { const k = Math.min(1, (performance.now() - t0) / (secs * 1000)); audioEl.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(tick); };
      tick();
    }
  }

  /* ---------- public ---------- */
  function setOn(v) {
    if (v && !ctx && !build()) return false;
    on = v;
    if (!ctx) return on;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    if (on) {
      ctx.resume();
      master.gain.linearRampToValueAtTime(1, t + 1.2);
      startMusic();
    } else {
      master.gain.linearRampToValueAtTime(0, t + 0.5);
      if (audioEl) audioEl.pause();
      setTimeout(() => { if (!on) { stopMusic(); ctx.suspend(); } }, 600);
    }
    return on;
  }
  const ready = () => on && ctx && ctx.state !== "closed";

  return {
    get on() { return on; },
    toggle() { return setOn(!on); },
    setOn,
    musicLevel: setMusicLevel,
    tick(final) {
      if (!ready()) return; const t = ctx.currentTime;
      noise(t, 0.05, { type: "highpass", f: 3800, q: 0.7, vol: final ? 0.5 : 0.32, attack: 0.001 });
      bell(final ? 1760 : 1318.5, t, final ? 0.05 : 0.028, 0.25, sfxBus);
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(final ? 90 : 70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
      g.gain.setValueAtTime(final ? 0.35 : 0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.25);
    },
    hold(p) { /* ticket seal — rising shimmer */
      if (!ready() || Math.random() > 0.35) return;
      bell(NOTE(70 + Math.round(p * 12)), ctx.currentTime, 0.02, 0.6, sfxBus);
    },
    tear() {
      if (!ready()) return; const t = ctx.currentTime;
      for (let i = 0; i < 7; i++) noise(t + i * 0.035 + Math.random() * 0.02, 0.06, { f: 2200 + Math.random() * 1800, q: 1.4, vol: 0.18 });
      noise(t + 0.02, 0.35, { f: 900, f2: 3000, q: 0.8, vol: 0.12 });
      [75, 79, 82, 87].forEach((n, i) => bell(NOTE(n), t + 0.25 + i * 0.11, 0.05, 2.4, sfxBus));
    },
    chime(i, n) {
      if (!ready()) return; const t = ctx.currentTime;
      const scale = [63, 65, 67, 70, 72, 75, 77, 79, 82];
      const note = scale[i % scale.length];
      bell(NOTE(note + 12), t, 0.07, 3.2, sfxBus);
      bell(NOTE(note + 19), t + 0.09, 0.03, 2.4, sfxBus);
      noise(t, 0.6, { type: "highpass", f: 7000, vol: 0.04, attack: 0.02 });
    },
    line() { if (!ready()) return; noise(ctx.currentTime, 1.1, { f: 3000, f2: 6000, q: 3, vol: 0.035, attack: 0.3 }); },
    complete() {
      if (!ready()) return; const t = ctx.currentTime;
      [63, 67, 70, 74, 75, 79, 82, 87].forEach((n, i) => bell(NOTE(n + 12), t + i * 0.12, 0.05, 3.5, sfxBus));
    },
    flip() { if (!ready()) return; noise(ctx.currentTime, 0.25, { f: 1400, f2: 600, q: 0.6, vol: 0.1, attack: 0.04 }); },
    paper() { if (!ready()) return; const t = ctx.currentTime; noise(t, 0.5, { f: 1800, f2: 700, q: 0.5, vol: 0.12, attack: 0.08 }); noise(t + 0.45, 0.4, { f: 1500, f2: 600, q: 0.5, vol: 0.09, attack: 0.06 }); },
    whoosh(vol = 1) {
      if (!ready()) return; const t = ctx.currentTime;
      noise(t, 0.9, { f: 500, f2: 3800, q: 1.2, vol: 0.06 * vol, attack: 0.25 });
    },
    boom(size = 1, pan = 0) {
      if (!ready()) return; const t = ctx.currentTime + 0.02;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine";
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.6);
      g.gain.setValueAtTime(0.32 * size, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      let out = g;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
      o.connect(g); out.connect(sfxBus); o.start(t); o.stop(t + 1);
      noise(t, 0.7, { type: "lowpass", f: 900, f2: 200, q: 0.5, vol: 0.22 * size });
    },
    crackle(n = 14, delayS = 0.5) {
      if (!ready()) return; const t = ctx.currentTime + delayS;
      for (let i = 0; i < n; i++) noise(t + Math.random() * 1.1, 0.025, { type: "highpass", f: 3000 + Math.random() * 4000, vol: 0.05 + Math.random() * 0.06, attack: 0.001 });
    },
    swell() {
      if (!ready()) return; const t = ctx.currentTime;
      noise(t, 2.6, { type: "lowpass", f: 300, f2: 5000, q: 0.4, vol: 0.12, attack: 1.6 });
      pad([51, 58, 62, 67, 70], t + 0.2, 5, 0.12);
      [75, 79, 82, 86, 87].forEach((n, i) => bell(NOTE(n), t + 0.4 + i * 0.16, 0.05, 4, musicBus));
    },
  };
})();
