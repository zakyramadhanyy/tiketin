/* Tiketo scroll story: the landing hero on desktop. Vanilla JS, no dependencies.
   On load the stage opens and the headline lands line by line; then the scroll
   folds the hero into a header band and plays the check-in and modules demo.
   The 1440×1036 design scales to the space under the sticky site header with
   CSS `zoom`. Below 1024×620 story.css hides it and the regular hero shows; this
   script then stays idle. Ids and classes are prefixed `st-`. */
(() => {
  "use strict";

  const H = 1036, STORY = 2600; // STORY: scroll distance of the story, in design px
  const MINW = 1100; // narrowest stage width in design px; below this the whole story scales down
  const CRM = 1.4; // dashboard card scale
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const root = document.getElementById("story");
  const page = document.getElementById("story-page");
  if (!root || !page) return;
  const header = document.getElementById("nav"); // sticky site header; the stage pins below it
  const desktop = window.matchMedia("(min-width: 1024px) and (min-height: 620px)"); // keep in step with story.css
  const $ = (id) => document.getElementById("st-" + id);
  // WhatsApp links ([data-wa-register]) are filled in by app.js.

  /* ── Crowd silhouettes (replace the grass/rock photos) ──── */
  function rng(seed) {
    return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function crowd(svg, w, h, rows, seed) {
    const rand = rng(seed);
    let out = "";
    rows.forEach((row) => {
      let body = "", arms = "", glow = "";
      for (let x = -row.r * 2 + rand() * row.gap; x < w + row.r * 2; x += row.gap * (0.78 + rand() * 0.44)) {
        const r = row.r * (0.88 + rand() * 0.24);
        const cy = row.y + (rand() - 0.5) * r * 0.7;
        body += `M${(x - 1.55 * r).toFixed(1)} ${h + 4}V${(cy + 2.1 * r).toFixed(1)}q0 -${(1.2 * r).toFixed(1)} ${(1.2 * r).toFixed(1)} -${(1.2 * r).toFixed(1)}h${(0.7 * r).toFixed(1)}q${(1.2 * r).toFixed(1)} 0 ${(1.2 * r).toFixed(1)} ${(1.2 * r).toFixed(1)}V${h + 4}z`;
        body += `M${(x - r).toFixed(1)} ${cy.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 -${(2 * r).toFixed(1)} 0z`;
        if (rand() < row.arm) {
          const side = rand() < 0.5 ? -1 : 1;
          const sx = x + side * 1.1 * r, sy = cy + 1.6 * r;
          const hx = x + side * (1.5 + rand() * 0.8) * r, hy = cy - (1.4 + rand() * 0.9) * r;
          arms += `M${sx.toFixed(1)} ${sy.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}`;
          if (rand() < row.phone) {
            const pw = r * 0.62, ph = r * 1.05;
            glow += `<circle cx="${hx.toFixed(1)}" cy="${(hy - ph * 0.4).toFixed(1)}" r="${(r * 1.05).toFixed(1)}" fill="#70F9AB" opacity=".14"/>`;
            glow += `<rect x="${(hx - pw / 2).toFixed(1)}" y="${(hy - ph).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="${(pw * 0.22).toFixed(1)}" fill="#70F9AB"/>`;
          }
        }
      }
      out += `<path d="${arms}" stroke="${row.fill}" stroke-width="${(row.r * 0.72).toFixed(1)}" stroke-linecap="round" fill="none"/>${glow}<path d="${body}" fill="${row.fill}"/>`;
    });
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = out;
  }
  crowd($("crowd"), 3000, 401, [
    { y: 226, r: 11, gap: 25, fill: "#3A03AD", arm: 0.14, phone: 0.5 },
    { y: 262, r: 15, gap: 34, fill: "#2B0287", arm: 0.16, phone: 0.5 },
    { y: 310, r: 20, gap: 46, fill: "#1D0161", arm: 0.18, phone: 0.45 },
    { y: 370, r: 27, gap: 62, fill: "#08143E", arm: 0.12, phone: 0.15 },
  ], 7);
  crowd($("venuefg"), 1600, 301, [
    { y: 160, r: 9, gap: 21, fill: "#3A03AD", arm: 0.14, phone: 0.5 },
    { y: 192, r: 12, gap: 28, fill: "#2B0287", arm: 0.16, phone: 0.5 },
    { y: 230, r: 16, gap: 38, fill: "#1D0161", arm: 0.18, phone: 0.45 },
    { y: 276, r: 21, gap: 50, fill: "#08143E", arm: 0.12, phone: 0.15 },
  ], 21);

  /* ── Fit: scale the design to the space under the header ─ */
  const doc = document.documentElement;
  let z = 1, headH = 0;
  function fit() {
    headH = header ? header.offsetHeight : 0;
    const avail = window.innerHeight - headH;
    // Stage width = the content width of the sections below (.wrap), so left and right edges line up
    const wrap = header && header.querySelector(".wrap");
    const cw = wrap ? wrap.getBoundingClientRect().width : doc.clientWidth;
    z = Math.min(cw / MINW, avail / H) || 1;
    const vh = avail / z;
    page.style.zoom = String(z);
    page.style.setProperty("--z", z); // titles divide by this to render at the page heading size
    page.style.setProperty("--dw", cw / z + "px");
    page.style.height = STORY + Math.max(vh, H) + "px";
    // `top` inside the zoomed page is in design px, so the header offset is divided by z
    page.style.setProperty("--st", headH / z + Math.max(0, (vh - H) / 2) + "px");
  }
  // Scroll progress through the story: 0 when the story reaches the header, 1 after STORY design px
  function progress() {
    const start = root.getBoundingClientRect().top + window.scrollY - headH;
    return cl((window.scrollY - start) / (STORY * z));
  }

  /* ── The story ──────────────────────────────────────────── */
  const hero = $("hero"), scene = $("scene"), badge = $("badge"), h1s = [...$("h1").children], cta = $("cta"), hint = $("hint"),
    crm = $("crm"), cur = $("cur"), spin = $("spin"), fps = [...$("found").children], h2s = [...$("h2").children], h2 = $("h2"),
    panel = $("panel"), tabs = $("tabs"), tab0 = $("tab0"), tab1 = $("tab1"), bar0 = $("bar0").firstElementChild, bar1 = $("bar1").firstElementChild, copyA = $("copyA"), copyB = $("copyB"),
    pic = $("pic"), venue = $("venue"), venuefg = $("venuefg"), glass = $("glass"), gmsg = $("gmsg"), glook = $("glook"), spin2 = $("spin2"), gfound = $("gfound"), gfs = [...gfound.children],
    ints = [...root.querySelectorAll(".st-int")], wire = $("wire"), ai = $("ai");

  const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const p = (t, a, b) => cl((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - x, 3);
  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function blur(el, k, amt, dy, o) {
    el.style.opacity = (o == null ? k : k * o).toFixed(3);
    el.style.filter = "blur(" + ((1 - k) * (amt || 14)).toFixed(2) + "px)";
    el.style.transform = "translateY(" + ((1 - k) * 10 + (dy || 0)).toFixed(2) + "px)";
  }
  function reveal(el, k) {
    el.style.opacity = k.toFixed(3);
    el.style.maxHeight = (k * 40).toFixed(1) + "px";
    el.style.marginTop = el.previousElementSibling ? (k * 12).toFixed(1) + "px" : "0";
    el.style.filter = "blur(" + ((1 - k) * 4).toFixed(2) + "px)";
  }
  // Tabs and links inside parts of the story that are hidden must not take focus
  function inert(el, off) { el.inert = off; }

  const INTRO = 2.6, SPLIT = 0.74;
  // t: seconds since load (plays once); s: scroll progress 0..1 through the whole story
  function render(t, s) {
    /* load: the stage opens, badge, headline line by line, CTA, the card rises behind the crowd */
    const grow = eo(p(t, 0.1, 0.9)), collapse = eio(p(s, 0.2, 0.32));
    hero.style.height = (1000 * grow - 636 * collapse).toFixed(1) + "px";

    /* scroll 1: the copy lifts away, the card climbs out of the crowd while the scan resolves */
    const out = 1 - eio(p(s, 0.015, 0.1)), lift = -110 * eio(p(s, 0, 0.12));
    blur(badge, eo(p(t, 0.95, 1.3)), 14, lift * 1.2, out);
    blur(h1s[0], eo(p(t, 1.1, 1.65)), 14, lift, out);
    blur(h1s[1], eo(p(t, 1.32, 1.87)), 14, lift * 0.9, out);
    blur(h1s[2], eo(p(t, 1.55, 2.1)), 14, lift * 0.8, out);
    blur(cta, eo(p(t, 1.85, 2.25)), 14, lift * 0.7, out);
    inert(cta, out < 0.5);
    const up = eo(p(t, 1.3, 2.05)), climb = eio(p(s, 0.02, 0.13)), sink = eio(p(s, 0.17, 0.24));
    crm.style.transform = "translateY(" + (150 * (1 - up) - 400 * climb + 480 * sink).toFixed(1) + "px) scale(" + (CRM * (1 + climb * 0.04)).toFixed(4) + ")";
    crm.style.opacity = (up * (1 - p(s, 0.2, 0.25))).toFixed(3);
    scene.style.transform = "scale(" + (1 + 0.045 * climb * (1 - collapse)).toFixed(4) + ")";
    reveal(fps[1], eo(p(s, 0.07, 0.1)));
    reveal(fps[2], eo(p(s, 0.1, 0.13)));
    spin.style.transform = "rotate(" + (s * 2400).toFixed(0) + "deg)";
    const ck = eio(p(s, 0.05, 0.16));
    cur.style.opacity = (eo(p(s, 0.04, 0.07)) * (1 - p(s, 0.17, 0.2))).toFixed(3);
    cur.style.transform = "translate(" + (612 - 92 * ck).toFixed(1) + "px," + (40 + 266 * ck).toFixed(1) + "px)";
    hint.style.opacity = (p(t, 2.2, 2.6) * (1 - p(s, 0, 0.015))).toFixed(3);

    /* scroll 2: the hero folds into the header band, the second headline arrives */
    h2.style.opacity = s > 0.27 ? 1 : 0;
    blur(h2s[0], eo(p(s, 0.28, 0.33)));
    blur(h2s[1], eo(p(s, 0.3, 0.35)));
    const pk = eo(p(s, 0.32, 0.4));
    pic.style.opacity = pk.toFixed(3);
    pic.style.filter = "blur(" + ((1 - pk) * 10).toFixed(2) + "px) brightness(" + (1 + (1 - pk) * 0.25).toFixed(3) + ")";
    panel.style.opacity = eo(p(s, 0.34, 0.4)).toFixed(3);
    tabs.style.opacity = eo(p(s, 0.36, 0.42)).toFixed(3);
    inert(panel, s < 0.34);

    /* scroll 3: Check-in tab — the second scan, the history lookup, the rejection */
    const sw = eio(p(s, SPLIT - 0.035, SPLIT + 0.035));
    const ak = eo(p(s, 0.38, 0.44));
    copyA.style.opacity = (ak * (1 - sw)).toFixed(3);
    copyA.style.transform = "translateY(" + ((1 - ak) * 10 - sw * 14).toFixed(1) + "px)";
    copyA.style.filter = "blur(" + ((1 - ak) * 6 + sw * 8).toFixed(2) + "px)";
    copyB.style.opacity = sw.toFixed(3);
    copyB.style.transform = "translateY(" + ((1 - sw) * 14).toFixed(1) + "px)";
    copyB.style.filter = "blur(" + ((1 - sw) * 8).toFixed(2) + "px)";
    inert(copyA, sw > 0.5);
    inert(copyB, sw <= 0.5);
    tab0.classList.toggle("st-off", sw > 0.5);
    tab1.classList.toggle("st-off", sw <= 0.5);
    tab0.setAttribute("aria-current", sw <= 0.5 ? "true" : "false");
    tab1.setAttribute("aria-current", sw > 0.5 ? "true" : "false");
    const gk = eo(p(s, 0.4, 0.47)), go = 1 - sw;
    glass.style.opacity = (gk * go).toFixed(3);
    glass.style.transform = "translateY(" + ((1 - gk) * 16).toFixed(1) + "px) scale(" + (0.97 + gk * 0.03 - sw * 0.03).toFixed(4) + ")";
    glass.style.filter = "blur(" + ((1 - gk) * 8 + sw * 8).toFixed(2) + "px)";
    blur(gmsg, eo(p(s, 0.45, 0.49)), 6, -2);
    blur(glook, eo(p(s, 0.5, 0.53)), 6, -4);
    const fk = eo(p(s, 0.54, 0.58));
    gfound.style.opacity = fk.toFixed(3);
    gfound.style.transform = "translateY(" + ((1 - fk) * 8).toFixed(1) + "px)";
    reveal(gfs[1], eo(p(s, 0.59, 0.63)));
    reveal(gfs[2], eo(p(s, 0.64, 0.68)));
    spin2.style.transform = "rotate(" + (s * 2400).toFixed(0) + "deg)";

    /* scroll 4: Modules tab — the tiles stagger in, then the verified-attendee gate */
    ints.forEach((el, i) => {
      const k = eo(p(s, SPLIT + 0.02 + i * 0.022, SPLIT + 0.09 + i * 0.022));
      el.style.opacity = k.toFixed(3);
      el.style.transform = "translateY(" + ((1 - k) * 14).toFixed(1) + "px) scale(" + (0.96 + k * 0.04).toFixed(4) + ")";
      el.style.filter = "blur(" + ((1 - k) * 6).toFixed(2) + "px)";
    });
    const wk = eo(p(s, 0.9, 0.94));
    wire.style.opacity = wk.toFixed(3);
    wire.style.transform = "scaleY(" + wk.toFixed(3) + ")";
    const mk = eo(p(s, 0.92, 0.98));
    ai.style.opacity = mk.toFixed(3);
    ai.style.transform = "translateY(" + ((1 - mk) * 10).toFixed(1) + "px)";
    ai.style.filter = "blur(" + ((1 - mk) * 6).toFixed(2) + "px)";
    bar0.style.width = (p(s, 0.4, SPLIT) * 100).toFixed(2) + "%";
    bar0.style.background = sw > 0.5 ? "var(--violet-300)" : "var(--violet-500)";
    bar1.style.width = (p(s, SPLIT, 1) * 100).toFixed(2) + "%";
    const rz = "scale(" + (1 + 0.04 * p(s, 0.4, 1)).toFixed(4) + ")";
    venue.style.transform = rz;
    venuefg.style.transform = rz;
  }

  fit();

  // The tabs jump the scroll to their part of the story
  const go = (s) => {
    const start = root.getBoundingClientRect().top + window.scrollY - headH;
    window.scrollTo({ top: start + s * STORY * z, behavior: reduceMotion ? "auto" : "smooth" });
  };
  tab0.addEventListener("click", () => go(0.66));
  tab1.addEventListener("click", () => go(1));

  if (navigator.webdriver) { root.classList.add("st-still"); render(9, 0); window.addEventListener("resize", fit); return; }

  // Reduced motion: no load intro and no scroll easing; the story still follows the scrollbar.
  const t0 = performance.now() - (reduceMotion ? 9000 : 0);
  if (reduceMotion) root.classList.add("st-still");
  let sT = 0, sC = 0, raf = 0;
  function tick(now) {
    raf = 0;
    if (!desktop.matches) return; // the regular hero is showing
    const t = (now - t0) / 1000;
    sT = progress();
    sC = reduceMotion ? sT : sC + (sT - sC) * 0.12;
    if (Math.abs(sT - sC) < 0.0003) sC = sT;
    render(t, sC);
    raf = t < INTRO || sC !== sT ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", () => { fit(); wake(); });
  desktop.addEventListener("change", () => { fit(); wake(); });
  raf = requestAnimationFrame(tick);
})();
