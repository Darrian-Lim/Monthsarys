/* =====================================================================
   SKY — the night behind every chapter.
   Three depths of stars, slow drift, a little gold dust, and the very
   occasional shooting star. Each chapter sets a "mood".
   ===================================================================== */
window.Sky = (function () {
  "use strict";
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, dpr = 1, stars = [], motes = [], dust = [], shoot = null, nextShoot = 0;
  let mood = { bright: 1, motes: 0.5, drift: 1, shoot: true };
  let cur = { bright: 0, motes: 0.5, drift: 1 };
  let px = 0, py = 0, tpx = 0, tpy = 0, last = 0, running = false;
  let sprite;

  function makeSprite() {
    sprite = document.createElement("canvas"); sprite.width = sprite.height = 64;
    const g = sprite.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,246,222,1)"); r.addColorStop(0.18, "rgba(250,226,170,.55)"); r.addColorStop(0.5, "rgba(233,196,120,.12)"); r.addColorStop(1, "rgba(233,196,120,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(340, (W * H) / 5200));
    stars = Array.from({ length: n }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * W, y: Math.random() * H, depth,
        r: 0.25 + depth * depth * 1.35, a: 0.18 + Math.random() * 0.6,
        tw: 0.4 + Math.random() * 1.6, ph: Math.random() * 6.283,
        warm: Math.random() < 0.35,
        big: depth > 0.93,
      };
    });
    motes = Array.from({ length: Math.round(Math.min(46, W / 30)) }, newMote);
  }
  function newMote(m) {
    m = m || {};
    m.x = Math.random() * W; m.y = Math.random() * H; m.r = 0.6 + Math.random() * 1.6;
    m.vy = -(0.04 + Math.random() * 0.12); m.vx = (Math.random() - 0.5) * 0.05; m.ph = Math.random() * 6.283; m.a = 0.15 + Math.random() * 0.35;
    return m;
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(50, now - (last || now)); last = now;
    const k = Math.min(1, dt / 900);
    cur.bright += (mood.bright - cur.bright) * k * 1.5;
    cur.motes += (mood.motes - cur.motes) * k;
    cur.drift += (mood.drift - cur.drift) * k;
    px += (tpx - px) * 0.04; py += (tpy - py) * 0.04;
    const still = reduce.matches;

    ctx.clearRect(0, 0, W, H);
    // stars
    const t = now / 1000;
    for (const s of stars) {
      if (!still) { s.x -= 0.006 * (0.3 + s.depth) * cur.drift * dt; if (s.x < -4) s.x += W + 8; }
      const tw = still ? 0.85 : 0.6 + 0.4 * Math.sin(t * s.tw + s.ph);
      const a = Math.min(1, s.a * tw * cur.bright);
      if (a < 0.02) continue;
      const x = s.x + px * (s.depth * 14), y = s.y + py * (s.depth * 10);
      if (s.big) {
        const R = 7 + s.r * 4;
        ctx.globalAlpha = a * 0.8; ctx.drawImage(sprite, x - R, y - R, R * 2, R * 2);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? "#f6e2b8" : "#e7ecf8";
      ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
    }
    // gold motes
    if (cur.motes > 0.02) {
      for (const m of motes) {
        if (!still) { m.y += m.vy * dt * 0.06 * 16; m.x += m.vx * dt * 0.06 * 16 + Math.sin(t * 0.6 + m.ph) * 0.08; if (m.y < -6) { newMote(m); m.y = H + 6; } }
        const a = m.a * cur.motes * (0.6 + 0.4 * Math.sin(t * 1.3 + m.ph));
        const R = m.r * 5;
        ctx.globalAlpha = a; ctx.drawImage(sprite, m.x - R, m.y - R, R * 2, R * 2);
      }
    }
    // dust (from the ticket)
    if (dust.length) {
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i]; d.life -= dt;
        if (d.life <= 0) { dust.splice(i, 1); continue; }
        d.vx *= 0.985; d.vy = d.vy * 0.985 - 0.0025 * dt * 0.06; d.x += d.vx * dt * 0.06; d.y += d.vy * dt * 0.06;
        const f = d.life / d.max, R = d.r * (1.5 + (1 - f) * 2);
        ctx.globalAlpha = Math.min(1, f * 1.4) * 0.9; ctx.drawImage(sprite, d.x - R, d.y - R, R * 2, R * 2);
      }
    }
    // shooting star
    if (!still && mood.shoot) {
      if (!shoot && now > nextShoot) {
        if (nextShoot) {
          const fromLeft = Math.random() < 0.5;
          shoot = { x: fromLeft ? W * (0.05 + Math.random() * 0.4) : W * (0.55 + Math.random() * 0.4), y: H * (0.04 + Math.random() * 0.3), dir: fromLeft ? 1 : -1, t0: now, dur: 900 + Math.random() * 500, len: 120 + Math.random() * 120 };
        }
        nextShoot = now + 14000 + Math.random() * 16000;
      }
      if (shoot) drawShoot(shoot, now);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  function drawShoot(s, now) {
    const p = (now - s.t0) / s.dur;
    if (p >= 1) { shoot = null; return; }
    const dist = p * Math.min(W, 900) * 0.55;
    const hx = s.x + s.dir * dist, hy = s.y + dist * 0.38;
    const tx = hx - s.dir * s.len, ty = hy - s.len * 0.38;
    const a = Math.sin(p * Math.PI) * cur.bright;
    const g = ctx.createLinearGradient(tx, ty, hx, hy);
    g.addColorStop(0, "rgba(255,240,210,0)"); g.addColorStop(1, `rgba(255,244,220,${0.85 * a})`);
    ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.globalAlpha = a; ctx.drawImage(sprite, hx - 8, hy - 8, 16, 16);
  }

  function start() {
    if (running) return; running = true; last = 0; requestAnimationFrame(frame);
  }

  makeSprite(); resize();
  addEventListener("resize", () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 120); });
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    tpx = (e.clientX / W - 0.5) * 2; tpy = (e.clientY / H - 0.5) * 2;
  }, { passive: true });

  return {
    start,
    setMood(m) { Object.assign(mood, m); },
    /** scatter gold dust from a rectangle (the torn ticket) */
    dust(rect, count = 140) {
      if (reduce.matches) return;
      for (let i = 0; i < count; i++) {
        const life = 1400 + Math.random() * 2200;
        dust.push({ x: rect.left + Math.random() * rect.width, y: rect.top + Math.random() * rect.height, vx: (Math.random() - 0.5) * 1.2, vy: -Math.random() * 1.4, r: 0.8 + Math.random() * 2, life, max: life });
      }
    },
    shootNow() { nextShoot = performance.now() - 1; shoot = null; },
  };
})();
