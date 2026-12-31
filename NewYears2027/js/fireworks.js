/* =====================================================================
   FIREWORKS — champagne-gold, additive light, soft trails.
   Kinds: peony (round shell), willow (long golden drips),
   ring (a tilted halo), and "text" (sparks that gather into a word).
   Particle count is capped so phones stay smooth.
   ===================================================================== */
window.Fireworks = (function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("fireworks");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1, running = false, raf = 0, last = 0;
  let parts = [], rockets = [], textParts = [];
  const small = () => Math.min(W, H) < 560;
  const CAP = () => (small() ? 1300 : 2600);
  const PALETTES = [
    ["#fff4d8", "#f6dc9f", "#e9c278"],
    ["#ffe7b0", "#f0c873", "#d9a75a"],
    ["#fffaf0", "#f3e2bd", "#dccaa3"],
    ["#fff1d6", "#f7d9a8", "#f1c3a0"], // a breath of rose-gold
    ["#f7f3ea", "#dfe6f5", "#c9d4ea"], // silver
  ];
  let dot;

  function makeSprite() {
    dot = document.createElement("canvas"); dot.width = dot.height = 32;
    const g = dot.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.75)"); r.addColorStop(0.55, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  }
  // tinted sprites, cached per colour
  const tintCache = {};
  function tinted(col) {
    if (tintCache[col]) return tintCache[col];
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const g = c.getContext("2d"); g.drawImage(dot, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, 32, 32);
    g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.6; g.drawImage(dot, 8, 8, 16, 16);
    return (tintCache[col] = c);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];

  function rocket(tx, ty, opts = {}) {
    if (!running) start();
    const sx = tx + rand(-W * 0.06, W * 0.06);
    rockets.push({ sx, sy: H + 10, tx, ty, t0: performance.now() + (opts.delay || 0), dur: opts.dur || rand(900, 1300), kind: opts.kind || pick(["peony", "peony", "willow", "ring"]), pal: opts.pal || pick(PALETTES), size: opts.size || 1, onBurst: opts.onBurst, x: sx, y: H + 10, whoosh: false });
  }

  function burst(x, y, kind, pal, size = 1) {
    const room = CAP() - parts.length - textParts.length;
    if (room < 40) return;
    const scale = Math.min(W, H) / 800 * 0.9 + 0.35;
    window.Sound && Sound.boom(size, Math.max(-0.8, Math.min(0.8, (x / W - 0.5) * 1.6)));
    // flash
    parts.push({ x, y, vx: 0, vy: 0, life: 260, max: 260, r: 60 * scale * size, col: pal[0], drag: 1, g: 0, flash: true });
    if (kind === "willow") {
      const n = Math.min(room, Math.round(95 * size));
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), sp = rand(1.6, 3.4) * scale * size;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(2200, 3200), max: 3200, r: rand(1, 1.8), col: pick(["#f2c66f", "#e8b55c", "#ffe2a1"]), drag: 0.972, g: 0.018, glitter: true, trail: 0 });
      }
      window.Sound && Sound.crackle(18, 1.2);
    } else if (kind === "ring") {
      const n = Math.min(room, Math.round(70 * size)), tilt = rand(0.3, 0.7), rot = rand(0, Math.PI);
      const sp0 = rand(3, 3.8) * scale * size;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        let vx = Math.cos(a) * sp0, vy = Math.sin(a) * sp0 * tilt;
        const c = Math.cos(rot), s = Math.sin(rot); [vx, vy] = [vx * c - vy * s, vx * s + vy * c];
        parts.push({ x, y, vx, vy, life: rand(1300, 1700), max: 1700, r: rand(1.2, 1.9), col: pick(pal), drag: 0.965, g: 0.012 });
      }
      // a small core
      for (let i = 0; i < 18 && room > n + 18; i++) { const a = rand(0, 6.28), sp = rand(0.3, 1.1) * scale; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1100, max: 1100, r: 1.4, col: "#fff7e6", drag: 0.96, g: 0.01 }); }
    } else { // peony
      const n = Math.min(room, Math.round(120 * size));
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), u = Math.random();
        const sp = (2.2 + 2.6 * Math.sqrt(1 - u * u * 0.6)) * scale * size;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(1200, 1900), max: 1900, r: rand(1.1, 2.1), col: pick(pal), drag: 0.962, g: 0.022, crackle: Math.random() < 0.18 });
      }
      window.Sound && Sound.crackle(8, 0.9);
    }
  }

  /* ---- sparks that gather into a word ---- */
  function sampleText(el, gap) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const c = document.createElement("canvas");
    const w = Math.ceil(r.width), h = Math.ceil(r.height);
    if (!w || !h) return [];
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    g.letterSpacing = cs.letterSpacing; // supported in modern browsers; ignored elsewhere
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff";
    const text = el.dataset.text || el.textContent.trim();
    const m = g.measureText(text);
    const asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent, desc = m.fontBoundingBoxDescent || m.actualBoundingBoxDescent;
    const lh = parseFloat(cs.lineHeight) || asc + desc;
    const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    const base = (lh - (asc + desc)) / 2 + asc + (parseFloat(cs.paddingTop) || 0);
    g.fillText(text, padL + (w - padL - padR) / 2, base);
    const data = g.getImageData(0, 0, w, h).data, pts = [];
    for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) if (data[(y * w + x) * 4 + 3] > 140) pts.push({ x: r.left + x, y: r.top + y });
    return pts;
  }
  function gatherText(el, cx, cy, { holdMs = 1500 } = {}) {
    if (!running) start();
    let gap = small() ? 5 : 6, pts = sampleText(el, gap);
    const max = small() ? 900 : 1500;
    while (pts.length > max) { gap++; pts = sampleText(el, gap); }
    const now = performance.now();
    textParts = pts.map(p => {
      const a = rand(0, Math.PI * 2), sp = rand(2, 7);
      return { bx: cx, by: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, tx: p.x, ty: p.y, x: cx, y: cy, t0: now, delay: rand(260, 520), dur: rand(1100, 1500), hold: holdMs, r: rand(1, 1.7), col: pick(["#fff4d8", "#f6dc9f", "#ffe7b0", "#fffaf0"]), released: false };
    });
    return textParts.length;
  }
  function releaseText() {
    textParts.forEach(p => { parts.push({ x: p.x, y: p.y, vx: rand(-0.5, 0.5), vy: rand(-0.6, 0.2), life: rand(700, 1500), max: 1500, r: p.r, col: p.col, drag: 0.97, g: 0.02, glitter: true }); });
    textParts = [];
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(40, now - (last || now)); last = now;
    const k = dt / 16.67;
    // fade old light → trails
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, 0.2 * k)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      if (now < r.t0) continue;
      if (!r.whoosh) { r.whoosh = true; window.Sound && Sound.whoosh(0.8); }
      const p = Math.min(1, (now - r.t0) / r.dur), e = 1 - Math.pow(1 - p, 2.2);
      const wob = Math.sin(p * 9) * 2.5 * (1 - p);
      r.x = r.sx + (r.tx - r.sx) * e + wob; r.y = r.sy + (r.ty - r.sy) * e;
      ctx.globalAlpha = 0.9; ctx.drawImage(tinted("#ffe2a8"), r.x - 4, r.y - 4, 8, 8);
      if (parts.length < CAP()) parts.push({ x: r.x + rand(-1, 1), y: r.y + rand(0, 3), vx: rand(-0.25, 0.25), vy: rand(0.4, 1.2), life: rand(300, 600), max: 600, r: rand(0.6, 1.2), col: "#f3c97a", drag: 0.96, g: 0.01 });
      if (p >= 1) { rockets.splice(i, 1); burst(r.x, r.y, r.kind, r.pal, r.size); r.onBurst && r.onBurst(r.x, r.y); }
    }

    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.crackle && !p.popped) { p.popped = true; for (let j = 0; j < 3; j++) parts.push({ x: p.x, y: p.y, vx: rand(-1, 1), vy: rand(-1, 1), life: rand(120, 260), max: 260, r: 0.9, col: "#ffffff", drag: 0.9, g: 0 }); }
        parts.splice(i, 1); continue;
      }
      const f = p.life / p.max;
      if (p.flash) {
        ctx.globalAlpha = f * 0.55; const R = p.r * (1.4 - f * 0.4);
        ctx.drawImage(tinted(p.col), p.x - R, p.y - R, R * 2, R * 2); continue;
      }
      p.vx *= Math.pow(p.drag, k); p.vy = p.vy * Math.pow(p.drag, k) + p.g * k;
      p.x += p.vx * k; p.y += p.vy * k;
      let a = Math.min(1, f * 1.6);
      if (p.glitter && Math.random() < 0.18) a *= 0.2;
      ctx.globalAlpha = a;
      const R = p.r * 3.2;
      ctx.drawImage(tinted(p.col), p.x - R, p.y - R, R * 2, R * 2);
    }

    // gathering text
    if (textParts.length) {
      for (const p of textParts) {
        const age = now - p.t0;
        // free flight first
        const fl = Math.min(age, p.delay) / 16.67;
        const fx = p.bx + p.vx * fl * (1 - fl / (p.delay / 16.67) * 0.5), fy = p.by + p.vy * fl * (1 - fl / (p.delay / 16.67) * 0.5);
        if (age < p.delay) { p.x = fx; p.y = fy; }
        else {
          const q = Math.min(1, (age - p.delay) / p.dur), e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
          p.x = fx + (p.tx - fx) * e; p.y = fy + (p.ty - fy) * e;
          if (q >= 1) { p.x = p.tx + Math.sin(now / 180 + p.tx) * 0.4; p.y = p.ty + Math.cos(now / 210 + p.ty) * 0.4; }
        }
        ctx.globalAlpha = 0.75 + Math.random() * 0.25;
        const R = p.r * 2.6;
        ctx.drawImage(tinted(p.col), p.x - R, p.y - R, R * 2, R * 2);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";

    if (!parts.length && !rockets.length && !textParts.length && !keepAlive) { running = false; ctx.clearRect(0, 0, W, H); return; }
    raf = requestAnimationFrame(frame);
  }

  let keepAlive = false, show = 0;
  function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }

  /* ---- a gentle, self-limiting show while the chapter is open ---- */
  function startShow(durationMs = 16000) {
    stopShow();
    const until = performance.now() + durationMs;
    const fire = () => {
      if (reduce.matches) return;
      const now = performance.now();
      const intense = now < until;
      const n = intense && Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < n; i++) rocket(rand(W * 0.12, W * 0.88), rand(H * 0.12, H * 0.42), { delay: i * 260, size: small() ? 0.85 : 1 });
      show = setTimeout(fire, intense ? rand(900, 1700) : rand(4200, 7000));
    };
    show = setTimeout(fire, 400);
  }
  function stopShow() { clearTimeout(show); show = 0; }

  makeSprite(); resize();
  addEventListener("resize", () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); });

  return {
    rocket, burst, gatherText, releaseText, startShow, stopShow,
    keep(v) { keepAlive = v; if (v) start(); },
    clear() { stopShow(); parts = []; rockets = []; textParts = []; ctx.clearRect(0, 0, W, H); },
    get size() { return { w: W, h: H }; },
    get count() { return parts.length + textParts.length; },
  };
})();
