/* =====================================================================
   A YEAR BEGINS WITH YOU — the director
   Runs the film: one chapter on screen at a time, title cards between
   chapters, and every interaction inside them.
   (Personal content lives in js/content.js — not here.)
   ===================================================================== */
(() => {
  "use strict";

  const C = window.NYE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;
  const rmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const RM = () => rmQuery.matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const announce = t => { const a = $("#announcer"); a.textContent = ""; setTimeout(() => (a.textContent = t), 30); };
  const S = window.Sound || new Proxy({}, { get: () => () => {} });

  /* ---------------------------------------------------------------
     Placeholders: any string starting with "TODO:" is shown with a
     dashed outline, and counted in the Draft ribbon.
     --------------------------------------------------------------- */
  const TODO_RE = /^\s*TODO:\s*/i;
  const isTodo = s => typeof s === "string" && TODO_RE.test(s);
  const clean = s => String(s == null ? "" : s).replace(TODO_RE, "");
  const marks = C.showPlaceholderMarks !== false;
  function setText(el, s) {
    if (!el) return;
    el.textContent = clean(s);
    el.classList.toggle("todo", marks && isTodo(s));
    if (isTodo(s)) el.title = "Placeholder — personalise this in js/content.js";
    else el.removeAttribute("title");
  }
  const get = path => path.split(".").reduce((o, k) => (o == null ? o : o[k]), C);

  function countPlaceholders() {
    const found = [];
    (function walk(v, path) {
      if (typeof v === "string") { if (isTodo(v)) found.push(path); }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
      else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], path ? `${path}.${k}` : k));
    })(C, "");
    (C.memories || []).forEach((m, i) => { if (!m.photo) found.push(`memories[${i}].photo (empty)`); });
    return found;
  }

  /* ---------------------------------------------------------------
     Chapters
     --------------------------------------------------------------- */
  const SCENES = [
    { key: "invitation", num: "01", title: "The Invitation", card: false, mood: { bright: 1, motes: 0.6, drift: 1, shoot: true } },
    { key: "memories", num: "02", title: "The Year That Was", card: true, mood: { bright: 0.85, motes: 0.45, drift: 0.8, shoot: true } },
    { key: "universe", num: "03", title: "Our Little Universe", card: true, mood: { bright: 0.25, motes: 0.15, drift: 0.4, shoot: false } },
    { key: "countdown", num: "04", title: "Before the Clock Turns", card: true, mood: { bright: 0.7, motes: 0.3, drift: 0.5, shoot: false } },
    { key: "midnight", num: "05", title: "00:00", card: false, mood: { bright: 1.25, motes: 0.9, drift: 0.6, shoot: false } },
    { key: "letter", num: "06", title: "For Every Year After", card: true, mood: { bright: 0.9, motes: 0.55, drift: 0.7, shoot: true } },
    { key: "credits", num: "", title: "Fin", card: false, mood: { bright: 1, motes: 0.7, drift: 1, shoot: true }, epilogue: true },
  ];
  SCENES.forEach(s => (s.el = $("#scene-" + s.key)));
  const H = {}; // per-scene hooks: { enter, leave }
  let cur = -1, busy = false, lock = false;
  const seen = new Set();

  let pending = null, target = -1;
  async function go(i, opts = {}) {
    const { card = true, instant = false } = opts;
    if (lock || !SCENES[i]) return false;
    if (busy) { if (i !== target) pending = [i, opts]; return false; } // a tap mid-transition is remembered, not lost
    if (i === cur) return false;
    busy = true; target = i;
    if (Viewer.isOpen()) Viewer.close(true);
    const from = SCENES[cur], to = SCENES[i];
    if (from) {
      from.el.classList.remove("is-in");
      H[from.key] && H[from.key].leave && H[from.key].leave();
      if (!instant) await wait(RM() ? 200 : 750);
      from.el.classList.remove("is-active");
    }
    body.classList.remove("lb-thin");
    if (card && to.card && !instant) await titleCard(to);
    else if (!to.card) body.classList.remove("lb-on");
    cur = i; seen.add(i);
    window.Sky && Sky.setMood(to.mood);
    to.el.scrollTop = 0; body.classList.remove("scrolled");
    to.el.classList.add("is-active");
    void to.el.offsetWidth;
    to.el.classList.add("is-in");
    updateReel();
    H[to.key] && H[to.key].enter && H[to.key].enter();
    announce(to.epilogue ? "The end credits" : `Chapter ${to.num}: ${to.title}`);
    const h = to.el.querySelector("h1, h2");
    if (h && !to.el.contains(document.activeElement)) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    await wait(RM() ? 120 : 600);
    busy = false;
    if (pending) { const [pi, po] = pending; pending = null; go(pi, po); }
    return true;
  }
  const next = () => go(cur + 1);

  async function titleCard(s) {
    const tc = $("#titlecard");
    $(".tc-num", tc).textContent = "Chapter " + s.num;
    $(".tc-title", tc).textContent = s.title;
    body.classList.add("lb-on");
    tc.classList.remove("hide", "show");
    void tc.offsetWidth;
    tc.classList.add("show");
    window.Sound && S.whoosh(0.5);
    await wait(RM() ? 900 : 2100);
    tc.classList.add("hide");
    await wait(RM() ? 200 : 650);
    tc.classList.remove("show", "hide");
    body.classList.remove("lb-on");
  }

  /* reel (chapter navigation) */
  const reel = $("#reel");
  SCENES.forEach((s, i) => {
    if (s.epilogue) return;
    if (i) { const sep = document.createElement("i"); sep.className = "reel-sep"; sep.dataset.i = i; reel.appendChild(sep); }
    const b = document.createElement("button");
    b.type = "button"; b.className = "reel-btn"; b.dataset.i = i;
    b.innerHTML = `${s.num}<span class="reel-label">${s.title}</span>`;
    b.setAttribute("aria-label", `Chapter ${s.num}: ${s.title}`);
    b.addEventListener("click", () => { if (i === 4) { Countdown.reset(); go(3); } else go(i); });
    reel.appendChild(b);
  });
  function updateReel() {
    $$(".reel-btn", reel).forEach(b => {
      const i = +b.dataset.i;
      b.classList.toggle("is-current", i === cur);
      b.classList.toggle("is-seen", seen.has(i));
      // midnight is only reached through the countdown
      b.disabled = !seen.has(i) || lock;
      if (i === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $$(".reel-sep", reel).forEach(s => s.classList.toggle("is-seen", seen.has(+s.dataset.i)));
    body.classList.toggle("reel-hidden", cur === 0 && !Invitation.revealed || SCENES[cur].epilogue);
  }

  SCENES.forEach(s => s.el.addEventListener("scroll", () => body.classList.toggle("scrolled", s.el.scrollTop > 30), { passive: true }));
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-next]");
    if (!b || b.disabled) return;
    const k = SCENES.findIndex(s => s.el.contains(b)); // each "next" belongs to its own chapter
    go((k < 0 ? cur : k) + 1);
  });

  /* ---------------------------------------------------------------
     Fill the simple text slots ([data-c="path.in.content"])
     --------------------------------------------------------------- */
  $$("[data-c]").forEach(el => setText(el, get(el.dataset.c)));

  /* ===============================================================
     01 · THE INVITATION
     =============================================================== */
  const Invitation = (() => {
    const scene = SCENES[0].el, ticket = $("#ticket"), seal = $("#sealBtn"), hint = $("#sealHint");
    const perf = $("#perf"), stub = $("#stub"), main = $(".ticket-main", ticket);
    const op = { root: $("#opening"), presents: $("#opPresents"), subtitle: $("#opSubtitle"), lockup: $("#opLockup"), actions: $("#opActions"), skip: $("#opSkip") };
    const dotsWrap = document.createElement("div"); dotsWrap.className = "perf-dots";
    const DOTS = 13; for (let i = 0; i < DOTS; i++) dotsWrap.appendChild(document.createElement("i"));
    perf.appendChild(dotsWrap);
    const dots = [...dotsWrap.children];
    let p = 0, holding = false, raf = 0, last = 0, torn = false, revealed = false, keyActive = false, pressT = 0, pressP = 0;
    let skipNow = null, titlesRunning = false, beam = null;
    const HOLD = () => (RM() ? 500 : 1500);

    function render() {
      ticket.style.setProperty("--p", p.toFixed(3));
      const lit = Math.round(p * DOTS);
      dots.forEach((d, i) => d.classList.toggle("lit", i < lit));
      ticket.classList.toggle("is-shaking", holding && p > 0.55 && !RM());
    }
    function loop(t) {
      const dt = Math.min(50, t - (last || t)); last = t;
      if (holding) { p = Math.min(1, pressP + (t - pressT) / HOLD()); S.hold(p); } // real time, so it's 1.5 s on every device
      else p = Math.max(0, p - dt / 380);
      render();
      if (p >= 1 && !torn) { tear(); return; }
      raf = (holding || p > 0) ? requestAnimationFrame(loop) : 0;
      if (!raf) last = 0;
    }
    function press() { if (torn) return; holding = true; pressT = performance.now(); pressP = p; hint.classList.remove("nudge"); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
    function release() {
      if (!holding) return; holding = false;
      if (!torn && p > 0.02 && p < 1) { hint.lastChild.textContent = " Keep holding — almost…"; hint.classList.add("nudge"); }
    }
    seal.addEventListener("pointerdown", e => { e.preventDefault(); seal.setPointerCapture && seal.setPointerCapture(e.pointerId); press(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => seal.addEventListener(ev, release));
    seal.addEventListener("contextmenu", e => e.preventDefault());
    seal.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); keyActive = true; press(); } });
    seal.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { release(); setTimeout(() => (keyActive = false), 0); } });
    // assistive tech that sends a plain click (no key/pointer hold) opens it straight away
    seal.addEventListener("click", e => { if (e.detail === 0 && !keyActive && !torn) { p = 1; render(); tear(); } });

    // gentle 3D tilt that follows the mouse
    const wrap = $(".ticket-wrap");
    wrap.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" || RM() || torn) return;
      const r = wrap.getBoundingClientRect();
      ticket.style.setProperty("--tilt-x", (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2));
      ticket.style.setProperty("--tilt-y", (-((e.clientY - r.top) / r.height - 0.5) * 6).toFixed(2));
    });
    wrap.addEventListener("pointerleave", () => { ticket.style.setProperty("--tilt-x", 0); ticket.style.setProperty("--tilt-y", 0); });

    async function tear() {
      if (torn) return;
      torn = true; holding = false; cancelAnimationFrame(raf); raf = 0;
      p = 1; render(); ticket.classList.remove("is-shaking");
      S.tear();
      scene.classList.add("is-torn");
      const mobile = matchMedia("(max-width: 760px)").matches;
      if (!RM()) {
        stub.animate([
          { transform: "none", opacity: 1 },
          { transform: mobile ? "translate(4px, 16px) rotate(-3deg)" : "translate(16px, 6px) rotate(5deg)", opacity: 1, offset: 0.16 },
          { transform: mobile ? "translate(40px, 75vh) rotate(-26deg)" : "translate(110px, 85vh) rotate(34deg)", opacity: 0 },
        ], { duration: 1500, easing: "cubic-bezier(.45,0,.75,.1)", fill: "forwards" });
        perf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" });
        await wait(650);
        window.Sky && Sky.dust(main.getBoundingClientRect(), 170);
        main.animate([
          { opacity: 1, filter: "brightness(1) blur(0px)", transform: "none" },
          { opacity: 1, filter: "brightness(1.5) blur(0px)", transform: "scale(1.01)", offset: 0.3 },
          { opacity: 0, filter: "brightness(2) blur(16px)", transform: "translateY(-26px) scale(1.04)" },
        ], { duration: 1200, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
        await wait(1150);
      } else {
        ticket.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
        await wait(420);
      }
      scene.classList.add("is-titles");
      runTitles();
    }

    function sleep(ms) {
      return new Promise(res => {
        if (skipNow === true) return res();
        const t = setTimeout(res, ms);
        const prev = skipNow;
        skipNow = () => { clearTimeout(t); typeof prev === "function" && prev(); res(); };
      });
    }
    function finalTitles() {
      op.presents.classList.remove("show"); op.subtitle.classList.remove("show");
      op.lockup.classList.add("show"); op.actions.classList.add("show"); op.root.classList.add("done");
      body.classList.remove("chrome-hidden");
      revealed = true; updateReel();
      if (beam) { const b = beam; beam = null; b.animate([{ opacity: getComputedStyle(b).opacity }, { opacity: 0 }], { duration: 1800, fill: "forwards" }).onfinish = () => b.remove(); }
    }
    async function runTitles() {
      titlesRunning = true; skipNow = null;
      body.classList.add("lb-on", "chrome-hidden");
      if (!RM()) {
        beam = document.createElement("div"); beam.className = "beam"; body.appendChild(beam);
        beam.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.12 }, { opacity: 0.35, offset: 0.2 }, { opacity: 1, offset: 0.3 }, { opacity: 0.75, offset: 0.6 }, { opacity: 0.85 }], { duration: 2600, fill: "forwards" });
      }
      await sleep(RM() ? 200 : 900);
      op.presents.classList.add("show"); await sleep(RM() ? 1400 : 2400);
      op.presents.classList.remove("show"); await sleep(RM() ? 200 : 900);
      op.subtitle.classList.add("show"); await sleep(RM() ? 1400 : 2400);
      op.subtitle.classList.remove("show"); await sleep(RM() ? 200 : 900);
      op.lockup.classList.add("show"); await sleep(RM() ? 600 : 2800);
      titlesRunning = false;
      finalTitles();
    }
    op.skip.addEventListener("click", () => {
      if (!titlesRunning) return;
      const f = skipNow; skipNow = true; typeof f === "function" && f();
      titlesRunning = false; finalTitles();
    });

    function reset() {
      torn = false; revealed = false; p = 0; holding = false; titlesRunning = false; skipNow = null;
      [stub, perf, main, ticket].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      scene.classList.remove("is-torn", "is-titles");
      [op.presents, op.subtitle, op.lockup, op.actions].forEach(el => el.classList.remove("show"));
      op.root.classList.remove("done");
      hint.classList.remove("nudge"); hint.lastChild.textContent = " Press & hold the seal to tear your ticket";
      if (beam) { beam.remove(); beam = null; }
      render();
    }
    H.invitation = {
      enter() { if (revealed) { body.classList.add("lb-on"); finalTitles(); } },
      leave() { body.classList.remove("lb-on", "chrome-hidden"); },
    };
    return { reset, get revealed() { return revealed; } };
  })();

  /* ===============================================================
     02 · THE YEAR THAT WAS
     =============================================================== */
  const memories = Array.isArray(C.memories) ? C.memories : [];
  const strip = $("#strip");
  const TILT = [-3.4, 2.6, -1.8, 3.1, -2.6, 1.7, -3, 2.2];
  function photoInto(box, m, i, big) {
    box.innerHTML = ""; delete box.dataset.shape;
    if (big) $("#vcard").classList.remove("is-wide");
    const src = m && m.photo;
    const placeholder = () => {
      box.innerHTML = `<span class="ph-empty"><span class="ph-ico" aria-hidden="true">✎</span><b>Photo ${String(i + 1).padStart(2, "0")}</b><small>${src ? "Couldn’t load " + src : "assets/photos/memory-" + String(i + 1).padStart(2, "0") + ".jpg"}</small></span>`;
    };
    if (!src) return placeholder();
    const img = new Image();
    img.alt = clean(m.title) || `Photograph ${i + 1}`;
    img.decoding = "async";
    if (m.position) img.style.objectPosition = m.position;
    img.onerror = () => { console.warn(`[photos] Could not load "${src}" (memory ${i + 1}). Check the path in js/content.js.`); placeholder(); };
    img.onload = () => {
      // landscape photos get landscape prints instead of having faces cropped off
      const r = img.naturalWidth / img.naturalHeight, shape = r >= 1.6 ? "pano" : r >= 1.12 ? "wide" : "";
      if (shape) box.dataset.shape = shape; else delete box.dataset.shape;
      const host = big ? $("#vcard") : box.closest(".m-item");
      host && host.classList.toggle("is-wide", !!shape); if (!big) setTimeout(() => img.classList.add("developed"), 200 + i * 250); else img.classList.add("developed"); };
    img.src = src;
    box.appendChild(img);
  }
  memories.forEach((m, i) => {
    const li = document.createElement("li");
    li.className = "m-item";
    li.style.setProperty("--hang", (i % 2 ? 40 : 16) + "px");
    li.innerHTML = `<span class="m-string" aria-hidden="true"></span><div class="m-sway" style="--sd:${(-i * 1.7).toFixed(1)}s">
      <button class="print" type="button" style="--r:${TILT[i % TILT.length]}deg"><span class="clip" aria-hidden="true"></span><span class="print-photo"></span><span class="print-cap"></span></button>
      <span class="m-date"></span></div>`;
    setText($(".m-date", li), m.date);
    setText($(".print-cap", li), m.caption);
    photoInto($(".print-photo", li), m, i, false);
    const btn = $(".print", li);
    btn.setAttribute("aria-label", `Open photograph ${i + 1} of ${memories.length}: ${clean(m.title)}`);
    btn.addEventListener("click", () => Viewer.open(i, btn));
    strip.appendChild(li);
  });
  if (C.memoriesEnding) {
    const end = document.createElement("li"); end.className = "m-end";
    const p = document.createElement("p"); setText(p, C.memoriesEnding); end.appendChild(p); strip.appendChild(end);
  }
  // drag-to-scroll with a mouse, wheel → sideways
  (function () {
    let down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add("is-dragging"); }
      if (moved) strip.scrollLeft = sl - dx;
    });
    addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => strip.classList.remove("is-dragging"), 0); });
    strip.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    strip.addEventListener("wheel", e => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = strip.scrollWidth - strip.clientWidth;
      if ((e.deltaY > 0 && strip.scrollLeft >= max - 1) || (e.deltaY < 0 && strip.scrollLeft <= 0)) return;
      e.preventDefault(); strip.scrollLeft += e.deltaY;
    }, { passive: false });
    strip.addEventListener("keydown", e => {
      if (e.target !== strip) return;
      if (e.key === "ArrowRight") { strip.scrollBy({ left: 240, behavior: RM() ? "auto" : "smooth" }); e.preventDefault(); }
      if (e.key === "ArrowLeft") { strip.scrollBy({ left: -240, behavior: RM() ? "auto" : "smooth" }); e.preventDefault(); }
    });
  })();
  H.memories = {
    enter() {
      strip.scrollLeft = 0;
      $$(".print-photo img", strip).forEach((img, i) => { img.classList.remove("developed"); if (img.complete && img.naturalWidth) setTimeout(() => img.classList.add("developed"), 900 + i * 260); });
    },
  };

  /* ---- the photograph in your hands ---- */
  const Viewer = (() => {
    const v = $("#viewer"), card = $("#vcard"), inner = $("#vcardInner");
    const el = { photo: $("#vPhoto"), cap: $("#vCaption"), title: $("#vTitle"), date: $("#vDate"), place: $("#vPlace"), note: $("#vNote"), num: $("#vNum"), flip: $("#vFlip"), prev: $("#vPrev"), next: $("#vNext"), close: $("#vClose") };
    let idx = -1, open = false, anim = false;
    const prints = () => $$(".print", strip);
    function fill(i) {
      const m = memories[i] || {};
      photoInto(el.photo, m, i, true);
      setText(el.cap, m.caption); setText(el.title, m.title); setText(el.date, m.date); setText(el.place, m.place); setText(el.note, m.back);
      el.num.textContent = `${String(i + 1).padStart(2, "0")} / ${String(memories.length).padStart(2, "0")}`;
      inner.classList.remove("flipped"); el.flip.firstChild.textContent = "Turn it over ";
      const one = memories.length < 2; el.prev.hidden = one; el.next.hidden = one;
    }
    function flipTo(from) {
      const a = from.getBoundingClientRect(), b = card.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const rot = parseFloat(getComputedStyle(from).getPropertyValue("--r")) || 0;
      return `translate(${dx}px, ${dy}px) scale(${a.width / b.width}, ${a.height / b.height}) rotate(${rot}deg)`;
    }
    function openV(i, from) {
      if (open || anim) return;
      idx = i; open = true; fill(i);
      v.hidden = false; void v.offsetWidth; v.classList.add("open");
      S.flip();
      if (!RM() && from) {
        anim = true; from.style.visibility = "hidden";
        card.animate([{ transform: flipTo(from) }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => (anim = false);
      }
      setTimeout(() => el.flip.focus({ preventScroll: true }), RM() ? 0 : 500);
    }
    async function close(instant) {
      if (!open) return;
      const from = prints()[idx];
      if (!instant && !RM() && from) {
        anim = true;
        from.scrollIntoView({ block: "nearest", inline: "center" });
        inner.classList.remove("flipped");
        v.classList.remove("open");
        await card.animate([{ transform: "none" }, { transform: flipTo(from) }], { duration: 620, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" }).finished.catch(() => {});
        anim = false;
      }
      v.classList.remove("open"); v.hidden = true; open = false;
      card.getAnimations().forEach(a => a.cancel());
      prints().forEach(p => (p.style.visibility = ""));
      if (!instant && from) from.focus({ preventScroll: true });
    }
    function step(d) {
      if (anim || memories.length < 2) return;
      prints()[idx] && (prints()[idx].style.visibility = "");
      idx = (idx + d + memories.length) % memories.length;
      prints()[idx] && (prints()[idx].style.visibility = "hidden");
      if (RM()) return fill(idx);
      anim = true;
      card.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${-d * 40}px) rotate(${-d * 3}deg)`, opacity: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" }).onfinish = () => {
        fill(idx);
        card.animate([{ transform: `translateX(${d * 40}px) rotate(${d * 3}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => { card.getAnimations().forEach(a => a.cancel()); anim = false; };
      };
    }
    el.flip.addEventListener("click", () => {
      const f = inner.classList.toggle("flipped");
      el.flip.firstChild.textContent = f ? "Turn it back " : "Turn it over ";
      S.flip();
    });
    card.addEventListener("click", () => el.flip.click());
    el.prev.addEventListener("click", () => step(-1));
    el.next.addEventListener("click", () => step(1));
    $$("[data-close]", v).forEach(b => b.addEventListener("click", () => close()));
    v.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab") { // keep focus inside
        const f = [el.prev, el.flip, el.next, el.close].filter(x => !x.hidden);
        const k = f.indexOf(document.activeElement);
        if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    // swipe between photos on touch
    let tx = null;
    card.addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
    card.addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
    return { open: openV, close, isOpen: () => open };
  })();

  /* ===============================================================
     03 · OUR LITTLE UNIVERSE
     =============================================================== */
  const Universe = (() => {
    const scene = SCENES[2].el, note = $("#starNote"), done = $("#uniComplete"), btnNext = $("#uniNext");
    const stars = Array.isArray(C.stars) && C.stars.length ? C.stars : [];
    const dotsEl = $("#ucDots"), text = $("#ucText");
    dotsEl.innerHTML = stars.map(() => "<i></i>").join("");
    let found = 0, noteTimer = 0;
    function count(n) {
      found = n;
      $$("i", dotsEl).forEach((d, k) => d.classList.toggle("on", k < n));
      text.textContent = n === stars.length ? `All ${n} stars found` : `${n} of ${stars.length} stars`;
    }
    function hideNote() { clearTimeout(noteTimer); note.classList.remove("show"); scene.classList.remove("has-note"); }
    function showNote(i) {
      const s = stars[i]; if (!s) return;
      clearTimeout(noteTimer);
      $(".sn-num", note).textContent = `Star ${String(i + 1).padStart(2, "0")} of ${String(stars.length).padStart(2, "0")}`;
      setText($(".sn-title", note), s.title); setText($(".sn-msg", note), s.message);
      note.hidden = false; note.classList.remove("show"); scene.classList.add("has-note");
      if (scene.classList.contains("is-complete")) noteTimer = setTimeout(hideNote, 8000);
      const pos = Constellation.starPos(i);
      if (pos && pos.w >= 761) {
        const nw = note.offsetWidth, nh = note.offsetHeight;
        let x = pos.x + 40; if (x + nw > pos.w - 24) x = pos.x - 40 - nw;
        let y = pos.y - nh / 2; y = Math.max(80, Math.min(pos.h - nh - 140, y));
        note.style.left = x + "px"; note.style.top = y + "px";
      } else { note.style.left = ""; note.style.top = ""; }
      void note.offsetWidth; note.classList.add("show");
    }
    Constellation.init({
      host: $("#uniSky"), canvas: $("#uniCanvas"), buttons: $("#uniStars"), stars, lines: C.lines,
      onDiscover(i, s, n) { count(n); showNote(i); },
      onRevisit(i) { showNote(i); },
      onComplete() {
        hideNote();
        scene.classList.add("is-complete"); done.classList.add("show"); btnNext.classList.add("glow");
        announce(`Constellation complete. ${clean(get("constellation.name"))}. ${clean(get("constellation.line"))}`);
      },
    });
    count(0);
    function reset() { Constellation.reset(); count(0); hideNote(); scene.classList.remove("is-complete"); done.classList.remove("show"); btnNext.classList.remove("glow"); }
    H.universe = {
      enter() { Constellation.start(); },
      leave() { setTimeout(() => { if (SCENES[cur] && SCENES[cur].key !== "universe") Constellation.stop(); }, 800); },
    };
    return { reset };
  })();

  /* ===============================================================
     04 · BEFORE THE CLOCK TURNS
     =============================================================== */
  const Countdown = (() => {
    const scene = SCENES[3].el, clock = $("#clock"), numeral = $("#cdNumeral"), digital = $("#digital"), btn = $("#cdStart"), live = $("#cdLive");
    const arc = $("#clockArc"), year = $("#clockYear"), bloom = $(".clock-bloom", clock);
    const hands = { h: $("#hHour"), m: $("#hMin"), s: $("#hSec") };
    const ARC = 2 * Math.PI * 192;
    // 60 ticks
    const tg = $("#ticks"), NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 60; i++) {
      const a = (i * 6 - 90) * Math.PI / 180, major = i % 5 === 0, r1 = 182, r2 = major ? 168 : 175;
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 200 + Math.cos(a) * r1); l.setAttribute("y1", 200 + Math.sin(a) * r1);
      l.setAttribute("x2", 200 + Math.cos(a) * r2); l.setAttribute("y2", 200 + Math.sin(a) * r2);
      l.setAttribute("class", "tick" + (major ? " major" : ""));
      tg.appendChild(l);
    }
    const ticks = [...tg.children];
    let running = false, raf = 0;

    function setHands(sec) { // seconds after 23:59:00, never wrapped so the hands don't spin backwards
      const minF = 59 + sec / 60;
      hands.h.setAttribute("transform", `rotate(${(11 + minF / 60) * 30} 200 200)`);
      hands.m.setAttribute("transform", `rotate(${minF * 6} 200 200)`);
      hands.s.setAttribute("transform", `rotate(${sec * 6} 200 200)`);
    }
    const backOut = x => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const pad2 = n => String(n).padStart(2, "0");

    function reset() {
      running = false; cancelAnimationFrame(raf); lock = false;
      scene.classList.remove("is-running", "is-final");
      scene.style.setProperty("--t", 0);
      setHands(50); digital.textContent = "23:59:50"; numeral.textContent = "10"; numeral.classList.remove("pop");
      ticks.forEach(t => t.classList.remove("lit"));
      arc.style.strokeDashoffset = ARC; year.textContent = "2026";
      bloom.getAnimations().forEach(a => a.cancel());
      btn.disabled = false; btn.firstChild.textContent = "Start the countdown ";
      document.documentElement.style.removeProperty("--vig");
      updateReel();
    }
    function start() {
      if (running) return;
      running = true; lock = true; updateReel();
      btn.disabled = true; btn.firstChild.textContent = "Here we go… ";
      scene.classList.add("is-running");
      body.classList.add("lb-thin");
      S.musicLevel(0.25, 2);
      const t0 = performance.now(); let lastN = -1;
      const loop = now => {
        if (!running) return;
        const e = (now - t0) / 1000;
        if (e >= 10) return finish();
        const n = Math.floor(e), frac = e - n;
        let sec = 50 + n;
        if (n > 0 && frac < 0.2 && !RM()) sec = 50 + n - 1 + backOut(frac / 0.2);
        setHands(sec);
        arc.style.strokeDashoffset = ARC * (1 - e / 10);
        const tt = e / 10;
        scene.style.setProperty("--t", tt.toFixed(3));
        document.documentElement.style.setProperty("--vig", (1 + tt * 0.6).toFixed(2));
        window.Sky && Sky.setMood({ bright: 0.7 - tt * 0.45 });
        if (n !== lastN) {
          lastN = n;
          const left = 10 - n;
          numeral.textContent = left; numeral.classList.remove("pop"); void numeral.offsetWidth; numeral.classList.add("pop");
          digital.textContent = "23:59:" + pad2(50 + n);
          ticks[(50 + n) % 60].classList.add("lit");
          clock.classList.remove("beat"); void clock.offsetWidth; clock.classList.add("beat");
          scene.classList.toggle("is-final", left <= 3);
          S.tick(left <= 3);
          live.textContent = String(left);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    async function finish() {
      running = false;
      setHands(60); arc.style.strokeDashoffset = 0; ticks[0].classList.add("lit");
      digital.textContent = "00:00:00"; numeral.textContent = ""; year.textContent = "2027";
      live.textContent = "Midnight. Happy New Year.";
      S.tick(true); S.swell(); S.musicLevel(1, 3);
      const flash = $("#flash");
      if (!RM()) {
        bloom.animate([{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.5)" }], { duration: 700, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" });
        await flash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }).finished;
      } else {
        await flash.animate([{ opacity: 0 }, { opacity: 0.6 }], { duration: 300, fill: "forwards" }).finished;
      }
      lock = false;
      await go(4, { card: false, instant: true });
      document.documentElement.style.removeProperty("--vig");
      flash.animate([{ opacity: RM() ? 0.6 : 1 }, { opacity: 0 }], { duration: RM() ? 500 : 1800, easing: "cubic-bezier(.2,.6,.2,1)", fill: "forwards" });
    }
    btn.addEventListener("click", start);
    setHands(50); arc.style.strokeDashoffset = ARC;
    H.countdown = {
      enter() { if (!running) reset(); },
      leave() { if (!running) reset(); },
    };
    return { reset };
  })();

  /* ===============================================================
     05 · 00:00
     =============================================================== */
  const Midnight = (() => {
    const scene = SCENES[4].el, yearEl = $("#year"), msg = $("#midMsg"), tap = $("#midTap");
    const parts = { eyebrow: $("#midEyebrow"), year: yearEl, greet: $("#midGreet"), sub: $("#midSub"), msg, actions: $("#midActions") };
    // message, word by word
    const m = get("midnight.message") || "";
    msg.innerHTML = "";
    clean(m).split(/\s+/).filter(Boolean).forEach((w, i) => {
      const s = document.createElement("span"); s.className = "w"; s.textContent = w; s.style.transitionDelay = (i * 0.07) + "s";
      msg.appendChild(s); msg.appendChild(document.createTextNode(" "));
    });
    if (marks && isTodo(m)) { msg.classList.add("todo"); msg.title = "Placeholder — personalise this in js/content.js"; }
    let timers = [], lastTap = 0, active = false;
    const T = (ms, fn) => timers.push(setTimeout(fn, ms));
    const show = k => parts[k].classList.add("show");

    function run() {
      timers.forEach(clearTimeout); timers = [];
      Object.values(parts).forEach(p => p.classList.remove("show"));
      tap.classList.remove("show");
      scene.classList.remove("is-lit");
      Fireworks.clear(); Fireworks.keep(true);
      T(500, () => scene.classList.add("is-lit"));
      if (RM()) {
        show("eyebrow"); show("year");
        T(700, () => show("greet")); T(1300, () => show("sub")); T(2000, () => show("msg")); T(2600, () => show("actions"));
        return;
      }
      const { w, h } = Fireworks.size;
      T(250, () => Fireworks.rocket(w * 0.2, h * 0.24, { kind: "peony", size: 1.05 }));
      T(800, () => Fireworks.rocket(w * 0.8, h * 0.2, { kind: "ring" }));
      T(1450, () => {
        const r = yearEl.getBoundingClientRect();
        Fireworks.rocket(r.left + r.width / 2, r.top + r.height / 2, {
          kind: "peony", size: 0.55, dur: 1150,
          onBurst: (x, y) => {
            const n = Fireworks.gatherText(yearEl, x, y);
            T(n ? 2200 : 200, () => { show("year"); show("eyebrow"); });
            T(n ? 3200 : 400, () => Fireworks.releaseText());
          },
        });
      });
      T(4500, () => Fireworks.startShow(15000));
      T(5800, () => show("greet"));
      T(6900, () => show("sub"));
      T(8300, () => show("msg"));
      T(10200, () => { show("actions"); tap.classList.add("show"); });
      T(16000, () => tap.classList.remove("show"));
    }
    scene.addEventListener("pointerdown", e => {
      if (!active || RM() || e.target.closest("button, a")) return;
      const now = performance.now(); if (now - lastTap < 220) return; lastTap = now;
      Fireworks.rocket(e.clientX, Math.min(e.clientY, Fireworks.size.h * 0.8), { dur: 750 });
      tap.classList.remove("show");
    });
    $("#fwAgain").addEventListener("click", () => {
      if (RM()) { scene.classList.remove("is-lit"); void scene.offsetWidth; scene.classList.add("is-lit"); return; }
      const { w, h } = Fireworks.size;
      [0, 300, 650].forEach((d, i) => setTimeout(() => Fireworks.rocket(w * (0.25 + i * 0.25), h * (0.18 + (i % 2) * 0.1), { kind: ["peony", "willow", "ring"][i], size: 1 }), d));
      Fireworks.startShow(7000);
    });
    H.midnight = {
      enter() { active = true; run(); },
      leave() { active = false; timers.forEach(clearTimeout); timers = []; Fireworks.stopShow(); Fireworks.keep(false); scene.classList.remove("is-lit"); },
    };
  })();

  /* ===============================================================
     06 · FOR EVERY YEAR AFTER
     =============================================================== */
  const Letter = (() => {
    const scene = SCENES[5].el, stage = $("#letterStage"), paper = $("#paper"), hint = $("#unfoldHint"), foot = $("#letterFoot");
    const L = C.letter || {};
    const bodyEl = $("#paperBody");
    (L.paragraphs || []).forEach(t => { const p = document.createElement("p"); setText(p, t); bodyEl.appendChild(p); });
    const ps = $("#psList");
    (L.wishes || []).forEach(t => { const li = document.createElement("li"); setText(li, t); ps.appendChild(li); });
    if (!(L.wishes || []).length) $(".paper-ps", paper).remove();
    let folded = true, opening = false, fold = null;

    function clearFold() {
      if (fold) fold.remove(); fold = null;
      stage.style.marginTop = ""; stage.style.marginBottom = "";
      stage.classList.remove("is-closed"); stage.removeAttribute("role"); stage.removeAttribute("tabindex"); stage.removeAttribute("aria-label");
    }
    function buildFold() {
      clearFold();
      if (!folded) { paper.classList.remove("is-hidden"); return; }
      paper.classList.add("is-hidden");
      const Hh = paper.offsetHeight, h3 = Math.round(Hh / 3);
      if (!Hh) return;
      fold = document.createElement("div"); fold.className = "fold"; fold.style.height = Hh + "px"; fold.setAttribute("aria-hidden", "true");
      const heights = [h3, h3, Hh - 2 * h3];
      [0, 1, 2].forEach(k => {
        const sl = document.createElement("div"); sl.className = "fold-slice s" + k;
        sl.style.top = k * h3 + "px"; sl.style.height = heights[k] + "px";
        const front = document.createElement("div"); front.className = "fold-face fold-front";
        const clone = paper.cloneNode(true); clone.removeAttribute("id"); clone.classList.remove("is-hidden"); clone.classList.add("sign-pending");
        $$("[id]", clone).forEach(n => n.removeAttribute("id"));
        clone.style.top = -k * h3 + "px"; clone.style.height = Hh + "px";
        front.appendChild(clone); sl.appendChild(front);
        if (k !== 1) {
          const back = document.createElement("div"); back.className = "fold-face fold-back";
          if (k === 0) back.innerHTML = `<div class="fold-cover"><small>Open on 1 · 1 · 2027</small><b></b><small>✦</small></div><span class="fold-seal">27</span>`;
          sl.appendChild(back);
          if (k === 0) setText($("b", back), L.outside || "For " + (C.her || "you"));
        }
        if (k === 0) { sl.style.transformOrigin = "50% 100%"; sl.style.transform = "translateZ(2px) rotateX(-180deg)"; }
        if (k === 2) { sl.style.transformOrigin = "50% 0%"; sl.style.transform = "translateZ(1px) rotateX(180deg)"; }
        fold.appendChild(sl);
      });
      stage.appendChild(fold);
      stage.style.marginTop = -h3 + "px"; stage.style.marginBottom = -(Hh - 2 * h3) + "px";
      stage.classList.add("is-closed");
      stage.setAttribute("role", "button"); stage.setAttribute("tabindex", "0"); stage.setAttribute("aria-label", "Unfold the letter");
    }
    async function unfold() {
      if (!folded || opening || !fold) return;
      opening = true; folded = false;
      hint.classList.add("gone");
      stage.classList.remove("is-closed"); stage.removeAttribute("role"); stage.removeAttribute("tabindex");
      S.paper();
      const [s0, , s2] = fold.children;
      const Hh = parseFloat(fold.style.height), h3 = parseFloat(s0.style.height), hb = Hh - 2 * h3;
      if (!RM()) {
        const a1 = s0.animate([{ transform: "translateZ(2px) rotateX(-180deg)" }, { transform: "translateZ(2px) rotateX(0deg)" }], { duration: 1250, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
        stage.animate([{ marginTop: -h3 + "px" }, { marginTop: "0px" }], { duration: 1250, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
        await wait(650);
        const a2 = s2.animate([{ transform: "translateZ(1px) rotateX(180deg)" }, { transform: "translateZ(1px) rotateX(0deg)" }], { duration: 1150, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
        stage.animate([{ marginBottom: -hb + "px" }, { marginBottom: "0px" }], { duration: 1150, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
        await Promise.all([a1.finished, a2.finished]).catch(() => {});
      }
      stage.getAnimations().forEach(a => a.cancel());
      clearFold();
      paper.classList.add("sign-pending");
      paper.classList.remove("is-hidden");
      if (!RM()) {
        const top = stage.offsetTop - 90;
        if (top > 0 && scene.scrollTop < top - 40) scene.scrollTo({ top: Math.max(0, top - 60), behavior: "smooth" });
      }
      await wait(RM() ? 50 : 500);
      paper.classList.add("sign-draw");
      setTimeout(() => foot.classList.add("show"), RM() ? 200 : 1800);
      opening = false;
    }
    stage.addEventListener("click", () => unfold());
    stage.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && folded) { e.preventDefault(); unfold(); } });
    let rt = 0;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (folded && !opening && SCENES[cur] && SCENES[cur].key === "letter") buildFold(); }, 160); });
    function reset() { folded = true; opening = false; paper.classList.remove("sign-pending", "sign-draw"); foot.classList.remove("show"); hint.classList.remove("gone"); clearFold(); }
    H.letter = {
      enter() {
        if (folded) {
          buildFold();
          // measure again if the letter's fonts arrived late
          document.fonts && document.fonts.ready.then(() => { if (folded && !opening && SCENES[cur].key === "letter") buildFold(); });
        }
        else { foot.classList.add("show"); }
      },
    };
    return { reset };
  })();

  /* ===============================================================
     EPILOGUE · CREDITS & REPLAY
     =============================================================== */
  const Credits = (() => {
    const scene = SCENES[6].el, view = $("#creditsView"), roll = $("#creditsRoll"), list = $("#crList"), fin = $("#finale"), skip = $("#crSkip");
    (C.credits || []).forEach(([role, name]) => {
      const d = document.createElement("div");
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      setText(dt, role || ""); setText(dd, name || "");
      if (!role) dd.classList.add("small");
      d.appendChild(dt); d.appendChild(dd); list.appendChild(d);
    });
    let anim = null, tm = 0;
    function finish() {
      clearTimeout(tm);
      if (anim) { anim.cancel(); anim = null; }
      scene.classList.add("rolled"); fin.classList.add("show");
      setTimeout(() => $("#replayMidnight").focus({ preventScroll: true }), 600);
    }
    skip.addEventListener("click", finish);
    H.credits = {
      enter() {
        scene.classList.remove("rolled"); fin.classList.remove("show");
        body.classList.add("lb-on");
        const vh = view.clientHeight, rh = roll.offsetHeight;
        if (RM()) {
          roll.style.transform = `translateY(${-(vh + rh) / 2}px)`;
          tm = setTimeout(finish, 6000);
          return;
        }
        roll.style.transform = "";
        const dist = vh + rh, dur = Math.max(12000, (dist / 90) * 1000);
        anim = roll.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-dist}px)` }], { duration: dur, easing: "linear", fill: "forwards", delay: 600 });
        anim.onfinish = finish;
      },
      leave() { clearTimeout(tm); if (anim) { anim.cancel(); anim = null; } body.classList.remove("lb-on"); },
    };
  })();

  $("#replayMidnight").addEventListener("click", () => { Countdown.reset(); go(3); });
  $("#rereadLetter").addEventListener("click", () => go(5));
  $("#replayAll").addEventListener("click", async () => {
    Invitation.reset(); Universe.reset(); Countdown.reset(); Letter.reset();
    await go(0);
  });

  /* ===============================================================
     SOUND SWITCH
     =============================================================== */
  const soundBtn = $("#soundBtn");
  soundBtn.addEventListener("click", () => {
    const on = window.Sound ? Sound.toggle() : false;
    soundBtn.setAttribute("aria-pressed", String(!!on));
    $("b", soundBtn).textContent = on ? "on" : "off";
    if (on && SCENES[cur] && SCENES[cur].key === "countdown" && lock) Sound.musicLevel(0.25, 0.5);
  });

  /* ===============================================================
     DRAFT RIBBON (only while placeholders remain)
     =============================================================== */
  const todos = countPlaceholders();
  if (todos.length) {
    const d = $("#draft");
    d.innerHTML = `<b>Draft</b><span class="d-long">${todos.length} placeholder${todos.length === 1 ? "" : "s"} left to personalise in js/content.js · tap to hide</span><span class="d-short">✎ Draft · ${todos.length} left</span>`;
    d.hidden = false; body.classList.add("has-draft");
    d.setAttribute("aria-label", `Draft: ${todos.length} placeholders left to personalise. Hide this note.`);
    d.addEventListener("click", () => { d.hidden = true; body.classList.remove("has-draft"); });
    console.info(`%c[A Year Begins With You] ${todos.length} placeholders left:`, "color:#dcbb7c", "\n  " + todos.join("\n  "));
  }

  /* ===============================================================
     BOOT
     =============================================================== */
  async function boot() {
    try {
      await Promise.race([
        Promise.all([document.fonts.load('400 100px "Bodoni Moda"'), document.fonts.load('italic 400 100px "Bodoni Moda"'), document.fonts.load('400 40px "Pinyon Script"')]),
        wait(2000),
      ]);
    } catch (e) { /* fonts are a nice-to-have */ }
    window.Sky && Sky.start();
    // ?scene=3 jumps straight to a chapter while you're editing (1–6, or "credits")
    const q = new URLSearchParams(location.search).get("scene");
    let start = 0;
    if (q) start = q === "credits" ? 6 : Math.max(0, Math.min(5, (parseInt(q, 10) || 1) - 1));
    for (let i = 0; i < start; i++) seen.add(i);
    requestAnimationFrame(() => body.classList.remove("is-booting"));
    await go(start, { card: false });
  }
  boot();
})();
