/* =====================================================================
   OUR LITTLE UNIVERSE — the constellation.
   Canvas draws the sky; invisible <button>s sit on each star so it works
   with touch, mouse, keyboard and screen readers.
   ===================================================================== */
window.Constellation = (function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let host, canvas, ctx, btnLayer, W = 0, H = 0, dpr = 1;
  let stars = [], edges = [], bg = [], order = [];
  let pointer = { x: -999, y: -999, in: false }, par = { x: 0, y: 0 };
  let running = false, raf = 0, completeAt = 0, completeDone = false, shoot = null;
  let cb = {}, glow, spike;
  const BOX_ASPECT = 0.8; // width / height of the shape's frame
  const LINE_MS = 1100, IGNITE_MS = 950;

  function sprites() {
    glow = document.createElement("canvas"); glow.width = glow.height = 128;
    let g = glow.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,250,235,1)"); r.addColorStop(0.1, "rgba(255,236,190,.9)"); r.addColorStop(0.3, "rgba(240,205,140,.32)"); r.addColorStop(0.62, "rgba(233,196,120,.08)"); r.addColorStop(1, "rgba(233,196,120,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    spike = document.createElement("canvas"); spike.width = 256; spike.height = 8;
    g = spike.getContext("2d"); r = g.createLinearGradient(0, 0, 256, 0);
    r.addColorStop(0, "rgba(255,240,205,0)"); r.addColorStop(0.5, "rgba(255,246,225,.9)"); r.addColorStop(1, "rgba(255,240,205,0)");
    g.fillStyle = r; g.fillRect(0, 3, 256, 2);
  }

  function init(opts) {
    host = opts.host; canvas = opts.canvas; btnLayer = opts.buttons; cb = opts;
    ctx = canvas.getContext("2d");
    sprites();
    stars = opts.stars.map((s, i) => ({ ...s, i, found: false, t0: 0, hover: 0, px: 0, py: 0, ph: Math.random() * 6.28, hintOff: i * 610 }));
    edges = (opts.lines || []).filter(([a, b]) => stars[a] && stars[b]).map(([a, b]) => ({ a, b, t0: 0, from: a }));
    // buttons
    btnLayer.innerHTML = "";
    stars.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "star-btn"; b.dataset.i = i;
      b.setAttribute("aria-label", `Star ${i + 1} of ${stars.length} — not yet discovered`);
      b.addEventListener("click", () => discover(i, true));
      b.addEventListener("pointerenter", () => { s.hoverLock = true; });
      b.addEventListener("pointerleave", () => { s.hoverLock = false; });
      b.addEventListener("focus", () => { s.hoverLock = true; });
      b.addEventListener("blur", () => { s.hoverLock = false; });
      btnLayer.appendChild(b); s.btn = b;
    });
    host.addEventListener("pointermove", e => { const r = host.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.in = true; }, { passive: true });
    host.addEventListener("pointerleave", () => { pointer.in = false; });
    addEventListener("resize", () => { if (running) layout(); });
  }

  function layout() {
    const r = host.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = W < 760;
    // leave room for the heading (top/left) and footer
    const top = mobile ? Math.min(H * 0.36, 270) : Math.max(90, H * 0.14);
    const bottom = mobile ? 185 : 120; // clear of the star count and button
    const left = mobile ? W * 0.12 : Math.max(W * 0.38, 420);
    const right = mobile ? W * 0.12 : W * 0.1;
    const availW = Math.max(120, W - left - right), availH = Math.max(140, H - top - bottom);
    let bh = Math.min(availH, availW / BOX_ASPECT), bw = bh * BOX_ASPECT;
    if (!mobile) { bh = Math.min(bh, 620); bw = bh * BOX_ASPECT; }
    const ox = left + (availW - bw) / 2, oy = top + (availH - bh) / 2;
    stars.forEach(s => {
      s.px = ox + s.x * bw; s.py = oy + s.y * bh;
      s.btn.style.left = s.px + "px"; s.btn.style.top = s.py + "px";
    });
    const n = Math.round(Math.min(260, (W * H) / 4200));
    bg = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() < 0.9 ? 0.3 + Math.random() * 0.7 : 1 + Math.random() * 0.6, a: 0.15 + Math.random() * 0.55, tw: 0.5 + Math.random() * 2, ph: Math.random() * 6.28, d: Math.random() }));
    // the "nebula" that sits behind the shape
    neb = { x: ox + bw * 0.5, y: oy + bh * 0.5, r: Math.max(bw, bh) * 0.85 };
  }
  let neb = { x: 0, y: 0, r: 0 };

  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function discover(i, user) {
    const s = stars[i];
    if (!s) return;
    if (s.found) { cb.onRevisit && cb.onRevisit(i, s); return; }
    const now = performance.now();
    s.found = true; s.t0 = now; order.push(i);
    s.btn.classList.add("found");
    s.btn.setAttribute("aria-label", `Star ${i + 1}: ${s.title}`);
    let k = 0;
    edges.forEach(e => {
      if ((e.a === i && stars[e.b].found) || (e.b === i && stars[e.a].found)) {
        e.from = e.a === i ? e.b : e.a; // draw from the star she already knew towards the new one
        e.t0 = now + (reduce.matches ? 0 : 380 + k * 260); k++;
        setTimeout(() => window.Sound && Sound.line(), reduce.matches ? 0 : 380);
      }
    });
    window.Sound && Sound.chime(i, stars.length);
    cb.onDiscover && cb.onDiscover(i, s, order.length);
    if (order.length === stars.length) {
      const lastLine = Math.max(now, ...edges.map(e => e.t0));
      completeAt = lastLine + LINE_MS + 3400; // time to read the last star's message first
      completeDone = false;
    }
  }

  function frame(now) {
    if (!running) return;
    const t = now / 1000, still = reduce.matches;
    ctx.clearRect(0, 0, W, H);
    par.x += (((pointer.in ? pointer.x / W : 0.5) - 0.5) - par.x) * 0.05;
    par.y += (((pointer.in ? pointer.y / H : 0.5) - 0.5) - par.y) * 0.05;
    const complete = completeAt && now >= completeAt;
    if (complete && !completeDone) { completeDone = true; shoot = still ? null : { t0: now }; cb.onComplete && cb.onComplete(); window.Sound && Sound.complete(); }
    const cp = complete ? Math.min(1, (now - completeAt) / 2400) : 0;

    // nebula
    const nebA = 0.1 + order.length / stars.length * 0.1 + cp * 0.12;
    const ng = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    ng.addColorStop(0, `rgba(70,96,160,${nebA})`); ng.addColorStop(0.45, `rgba(60,70,130,${nebA * 0.5})`); ng.addColorStop(1, "rgba(20,30,60,0)");
    ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    if (cp > 0) {
      const gg = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r * 0.8);
      gg.addColorStop(0, `rgba(233,196,120,${0.1 * easeIO(cp)})`); gg.addColorStop(1, "rgba(233,196,120,0)");
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    }

    // background stars
    for (const b of bg) {
      const a = b.a * (still ? 0.8 : 0.55 + 0.45 * Math.sin(t * b.tw + b.ph));
      ctx.globalAlpha = a; ctx.fillStyle = "#e9eef9";
      ctx.beginPath(); ctx.arc(b.x - par.x * b.d * 16, b.y - par.y * b.d * 12, b.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // lines
    ctx.lineCap = "round";
    for (const e of edges) {
      if (!e.t0 || now < e.t0) continue;
      const p = still ? 1 : ease(Math.min(1, (now - e.t0) / LINE_MS));
      const A = stars[e.from], B = stars[e.from === e.a ? e.b : e.a];
      const x2 = A.px + (B.px - A.px) * p, y2 = A.py + (B.py - A.py) * p;
      const pulse = cp > 0 ? 0.25 * Math.max(0, Math.sin((now - completeAt) / 380 - (edges.indexOf(e)) * 0.7)) * (1 - cp * 0.5) : 0;
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(233,196,120,${0.1 + pulse + cp * 0.06})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = `rgba(250,226,175,${0.7 + pulse})`; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(x2, y2); ctx.stroke();
      if (p < 1) { const R = 14; ctx.globalAlpha = 1; ctx.drawImage(glow, x2 - R, y2 - R, R * 2, R * 2); }
      ctx.globalCompositeOperation = "source-over";
    }

    // the seven stars
    ctx.globalCompositeOperation = "lighter";
    for (const s of stars) {
      const d = pointer.in ? Math.hypot(pointer.x - s.px, pointer.y - s.py) : 999;
      const near = Math.max(0, 1 - d / 150), target = s.hoverLock ? 1 : near;
      s.hover += (target - s.hover) * 0.12;
      if (!s.found) {
        // dormant: soft, with a slow "I'm here" pulse each in turn
        const breathe = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.4 + s.ph);
        const R = 10 + s.hover * 22 + breathe * 3;
        ctx.globalAlpha = 0.35 + s.hover * 0.55; ctx.drawImage(glow, s.px - R, s.py - R, R * 2, R * 2);
        ctx.globalAlpha = 0.75; ctx.fillStyle = "#fff4dc";
        ctx.beginPath(); ctx.arc(s.px, s.py, 1.5 + s.hover * 1.6, 0, 6.283); ctx.fill();
        if (!still) {
          const cyc = ((now + s.hintOff) % 4300) / 4300;
          if (cyc < 0.45) {
            const q = cyc / 0.45; ctx.globalAlpha = (1 - q) * 0.28 * (0.6 + s.hover); ctx.strokeStyle = "#f0dcae"; ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.arc(s.px, s.py, 6 + q * 26, 0, 6.283); ctx.stroke();
          }
        }
        if (s.hover > 0.4) { // a whisper of a spike as you get close
          const L = 18 + s.hover * 22; ctx.globalAlpha = (s.hover - 0.4) * 0.8;
          ctx.drawImage(spike, s.px - L, s.py - 2, L * 2, 4);
          ctx.save(); ctx.translate(s.px, s.py); ctx.rotate(Math.PI / 2); ctx.drawImage(spike, -L * 0.7, -2, L * 1.4, 4); ctx.restore();
        }
      } else {
        const age = now - s.t0, ig = still ? 1 : Math.min(1, age / IGNITE_MS);
        const wave = cp > 0 ? Math.max(0, Math.sin((now - completeAt) / 300 - order.indexOf(s.i) * 0.9)) * (1 - cp) : 0;
        const steady = 1 + (still ? 0 : 0.08 * Math.sin(t * 2.2 + s.ph)) + wave * 0.6 + cp * 0.15;
        // ignition ring
        if (ig < 1) {
          const q = ease(ig);
          ctx.globalAlpha = (1 - q) * 0.9; ctx.strokeStyle = "#fff2d2"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(s.px, s.py, 6 + q * 70, 0, 6.283); ctx.stroke();
          ctx.globalAlpha = (1 - q) * 0.5; ctx.beginPath(); ctx.arc(s.px, s.py, 4 + q * 40, 0, 6.283); ctx.stroke();
        }
        const flare = ig < 1 ? 1 + Math.sin(ig * Math.PI) * 1.6 : 1;
        const R = (30 + s.hover * 8) * steady * flare;
        ctx.globalAlpha = 0.95; ctx.drawImage(glow, s.px - R, s.py - R, R * 2, R * 2);
        // diffraction spikes, turning very slowly
        const L = (34 + s.hover * 10) * steady * (ig < 1 ? 0.6 + ig * 0.4 : 1) * flare;
        ctx.save(); ctx.translate(s.px, s.py); ctx.rotate(still ? 0 : t * 0.05 + s.ph);
        ctx.globalAlpha = 0.75; ctx.drawImage(spike, -L, -2, L * 2, 4);
        ctx.rotate(Math.PI / 2); ctx.globalAlpha = 0.55; ctx.drawImage(spike, -L * 0.75, -2, L * 1.5, 4);
        ctx.rotate(Math.PI / 4); ctx.globalAlpha = 0.18; ctx.drawImage(spike, -L * 0.45, -2, L * 0.9, 4);
        ctx.rotate(Math.PI / 2); ctx.drawImage(spike, -L * 0.45, -2, L * 0.9, 4);
        ctx.restore();
        ctx.globalAlpha = 1; ctx.fillStyle = "#fffaf0";
        ctx.beginPath(); ctx.arc(s.px, s.py, 2.6 * steady, 0, 6.283); ctx.fill();
      }
    }

    // a shooting star to celebrate
    if (shoot) {
      const p = (now - shoot.t0) / 1500;
      if (p >= 1) shoot = null;
      else {
        const sx = W * 0.15, sy = H * 0.12, ex = W * 0.92, ey = H * 0.38;
        const hx = sx + (ex - sx) * easeIO(p), hy = sy + (ey - sy) * easeIO(p);
        const len = 160, ang = Math.atan2(ey - sy, ex - sx);
        const tx = hx - Math.cos(ang) * len, ty = hy - Math.sin(ang) * len;
        const a = Math.sin(p * Math.PI);
        const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, "rgba(255,240,210,0)"); g.addColorStop(1, `rgba(255,246,225,${a})`);
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.globalAlpha = a; ctx.drawImage(glow, hx - 16, hy - 16, 32, 32);
      }
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  return {
    init,
    start() { if (running) return; running = true; layout(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    relayout() { if (running) layout(); },
    reset() {
      stars.forEach((s, i) => { s.found = false; s.t0 = 0; s.btn.classList.remove("found"); s.btn.setAttribute("aria-label", `Star ${i + 1} of ${stars.length} — not yet discovered`); });
      edges.forEach(e => { e.t0 = 0; });
      order = []; completeAt = 0; completeDone = false; shoot = null;
    },
    starPos(i) { const s = stars[i]; return s ? { x: s.px, y: s.py, w: W, h: H } : null; },
    get found() { return order.length; },
    get total() { return stars.length; },
  };
})();
