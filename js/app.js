/* Tiketo landing — behaviour and motion. Vanilla JS, no dependencies. */
(() => {
  "use strict";

  /* ── Config ─────────────────────────────────────────────── */
  const WA_NUMBER = "6285819301116"; // +62 858-1930-1116
  const CMS_URL = "cms.html"; // CMS Organizer; swap for the hosted admin URL when it goes live
  const fmt = new Intl.NumberFormat("id-ID");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  if (!reduceMotion) root.classList.add("motion");

  const wa = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const icon = (id) => `<svg class="icon"><use href="#${id}"/></svg>`;

  /* ── Links ──────────────────────────────────────────────── */
  $$("[data-cms]").forEach((a) => (a.href = CMS_URL));
  $$("[data-wa-register]").forEach((a) => (a.href = wa("Halo Tiketo, saya ingin mendaftarkan acara kami di Tiketo.")));
  $$("[data-wa-general]").forEach((a) => (a.href = wa("Halo Tiketo, saya ingin berdiskusi tentang kebutuhan tiket untuk acara kami.")));
  $$("[data-wa-mod]").forEach((a) => (a.href = wa(`Halo Tiketo, saya tertarik dengan modul ${a.dataset.waMod}.`)));

  /* ── Toast ──────────────────────────────────────────────── */
  const toasts = $("#toasts");
  const toast = (text, kind = "ok") => {
    const el = document.createElement("div");
    el.className = `toast toast--${kind}`;
    el.innerHTML = `<span class="toast__ic">${icon(kind === "ok" ? "i-check" : "i-x")}</span><span></span>`;
    el.lastElementChild.textContent = text;
    toasts.append(el);
    while (toasts.children.length > 2) toasts.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 320);
    }, 3200);
  };

  /* ── Confetti (mint / violet / navy), skipped for reduced motion ── */
  const burst = (x, y, count = 90) => {
    if (reduceMotion) return;
    const c = document.createElement("canvas");
    c.className = "confetti";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
    document.body.append(c);
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    const colors = ["#2DE696", "#70F9AB", "#5405F3", "#8446FA", "#08143E", "#FFFFFF"];
    const parts = Array.from({ length: count }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const v = 6 + Math.random() * 9;
      return {
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
        c: colors[(Math.random() * colors.length) | 0], round: Math.random() < 0.3,
      };
    });
    let t = 0;
    const step = () => {
      t++;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((p) => {
        p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t / 110);
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.c === "#FFFFFF") { ctx.strokeStyle = "#5405F3"; ctx.lineWidth = 1; }
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h / 1.4, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); if (p.c === "#FFFFFF") ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore();
      });
      if (t < 110) requestAnimationFrame(step);
      else c.remove();
    };
    requestAnimationFrame(step);
  };
  const burstFrom = (el, count) => {
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 3, count);
  };

  /* ── Header: scrolled state, full-screen menu, current section ── */
  const nav = $("#nav");
  const toggle = $(".nav__toggle");
  const closeBtn = $(".menu__close");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenu = (open) => {
    nav.toggleAttribute("data-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) closeBtn.focus();
  };
  toggle.addEventListener("click", () => setMenu(true));
  closeBtn.addEventListener("click", () => { setMenu(false); toggle.focus(); });
  $$("#nav-panel a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.hasAttribute("data-open")) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (m) => m.matches && setMenu(false));

  const links = $$(".nav__links a");
  const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${en.target.id}`));
        links.forEach((a) => a.hasAttribute("aria-current") && a.setAttribute("aria-current", "true"));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
  }

  /* ── Demo QR (decorative, not scannable) ────────────────── */
  const hash = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const N = 25;
  const drawQR = (svg, text) => {
    const rand = rng(hash(text));
    const cells = Array.from({ length: N }, () => Array(N).fill(false));
    const reserved = Array.from({ length: N }, () => Array(N).fill(false));
    const finder = (ox, oy) => {
      for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
        const px = ox + x, py = oy + y;
        if (px < 0 || py < 0 || px >= N || py >= N) continue;
        reserved[py][px] = true;
        const ring = x >= 0 && x <= 6 && y >= 0 && y <= 6;
        const outer = ring && (x === 0 || x === 6 || y === 0 || y === 6);
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[py][px] = outer || inner;
      }
    };
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!reserved[y][x]) cells[y][x] = rand() > 0.52;
    let d = "";
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (cells[y][x]) d += `M${x} ${y}h1v1h-1z`;
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.innerHTML = `<path d="${d}" fill="currentColor"/>`;
  };
  $$("[data-qr]").forEach((svg) => drawQR(svg, svg.dataset.qr));

  /* ── Stepper ────────────────────────────────────────────── */
  const steps = $$("#stepper li");
  const setStep = (done) => {
    steps.forEach((li, i) => {
      li.classList.toggle("is-done", i < done);
      li.classList.toggle("is-active", i === done);
    });
  };

  /* ── Step 1: registration → ticket ──────────────────────── */
  const form = $("#reg-form");
  const nameInput = $("#reg-name");
  const nameErr = $("#reg-name-err");
  const mini = { box: $("#mini-ticket"), name: $("#mt-name"), cat: $("#mt-cat"), code: $("#mt-code"), status: $("#mt-status"), qr: $("#mt-qr") };
  const catLabel = { REG: "Regular", VIP: "VIP", VVIP: "VVIP" };

  let current = { name: "Budi Hartanto", cat: "VIP", code: "TCK-VIP-BUD-2026", used: false };
  const queue = [];
  const usedTickets = [];

  const makeCode = (name, cat) => {
    const letters = name.normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase();
    return `TCK-${cat}-${(letters.slice(0, 3) || "XXX").padEnd(3, "X")}-2026`;
  };
  const setStatus = (used) => {
    mini.status.textContent = used ? "SUDAH CHECK-IN" : "TERDAFTAR";
    mini.status.className = used ? "badge badge--ok" : "badge";
  };
  const showTicket = (t) => {
    mini.name.textContent = t.name;
    mini.cat.textContent = catLabel[t.cat];
    mini.code.textContent = t.code;
    drawQR(mini.qr, t.code);
    setStatus(t.used);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim().replace(/\s+/g, " ");
    if (name.length < 3) {
      nameInput.setAttribute("aria-invalid", "true");
      nameErr.textContent = "Isi nama lengkap peserta (minimal 3 huruf).";
      nameInput.focus();
      return;
    }
    nameInput.removeAttribute("aria-invalid");
    nameErr.textContent = "";
    const cat = form.elements.cat.value;
    current = { name, cat, code: makeCode(name, cat), used: false };
    queue.push(current);
    showTicket(current);
    mini.box.classList.remove("is-new");
    void mini.box.offsetWidth;
    mini.box.classList.add("is-new");
    burstFrom(mini.box, 80);
    toast(`E-tiket ${current.code} terbit dan terkirim ke email peserta.`);
    setStep(2);
    form.reset();
    form.elements.cat.value = cat;
    nameInput.focus({ preventScroll: true });
    setVf("idle", `Tiket ${current.code} siap dipindai di Pintu 01`);
  });
  nameInput.addEventListener("input", () => {
    if (nameInput.hasAttribute("aria-invalid") && nameInput.value.trim().length >= 3) {
      nameInput.removeAttribute("aria-invalid");
      nameErr.textContent = "";
    }
  });

  /* ── Step 2: gate scanner ───────────────────────────────── */
  const vf = $("#viewfinder");
  const vfMsg = $("#vf-msg");
  const gateState = $("#gate-state");
  const historyEl = $("#history");
  const pool = [["Maya Kusuma", "REG"], ["Rizky Pratama", "VIP"], ["Dewi Lestari", "REG"], ["Fajar Nugroho", "VVIP"], ["Nadia Putri", "REG"], ["Bagas Wibowo", "VIP"]];
  let poolIdx = 0;
  let resetTimer;
  const lastUsed = { name: "Siti Rahmawati", cat: "REG", code: "TCK-REG-SIT-2026", at: "09:41" };
  const hhmm = () => new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).replace(".", ":");

  function setVf(state, text, title) {
    clearTimeout(resetTimer);
    if (state === "idle") vf.classList.remove("has-qr");
    vf.classList.remove("is-scanning", "is-ok", "is-dup");
    void vf.offsetWidth;
    if (state === "ok") vf.classList.add("is-ok");
    if (state === "dup") vf.classList.add("is-dup");
    const ic = state === "ok" ? "i-check" : state === "dup" ? "i-x" : "i-camera";
    vfMsg.innerHTML = `${icon(ic)}${title ? "<strong></strong>" : ""}<span></span>`;
    if (title) $("strong", vfMsg).textContent = title;
    $("span", vfMsg).textContent = text;
    gateState.innerHTML = `<i class="dot"></i>${state === "ok" ? "Masuk berhasil" : state === "dup" ? "Tiket ditolak" : "Siap memindai"}`;
    gateState.className = state === "dup" ? "badge badge--bad" : "badge badge--ok";
    if (state !== "idle") resetTimer = setTimeout(() => setVf("idle", "Arahkan kamera ke QR tiket"), reduceMotion ? 6000 : 4200);
  }

  const initials = (n) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const addHistory = (name, ok, extra) => {
    const li = document.createElement("li");
    li.className = "is-new";
    li.innerHTML = `<span class="avatar"></span><div class="who"><b></b><span></span></div><span class="badge ${ok ? "badge--ok" : "badge--bad"}">${ok ? "Masuk" : "Ditolak"}</span>`;
    $(".avatar", li).textContent = initials(name);
    $(".who b", li).textContent = name;
    $(".who span", li).textContent = `Pintu 01 · ${hhmm()}${extra ? ` · ${extra}` : ""}`;
    historyEl.prepend(li);
    while (historyEl.children.length > 4) historyEl.lastElementChild.remove();
  };

  let scanning = false;
  function scanThen(code, apply) {
    if (scanning) return;
    scanning = true;
    clearTimeout(resetTimer);
    vf.classList.remove("is-ok", "is-dup");
    drawQR($("#vf-qr"), code);
    vf.classList.add("has-qr", "is-scanning");
    vfMsg.innerHTML = `${icon("i-camera")}<span>Memindai ${code}…</span>`;
    setTimeout(() => { scanning = false; apply(); }, reduceMotion ? 150 : 1200);
  }

  $("#scan-valid").addEventListener("click", () => {
    let t = queue.find((q) => !q.used);
    if (!t) {
      const [name, cat] = pool[poolIdx++ % pool.length];
      t = { name, cat, code: makeCode(name, cat), used: false };
      queue.push(t);
    }
    scanThen(t.code, () => {
      t.used = true;
      t.at = hhmm();
      usedTickets.push(t);
      Object.assign(lastUsed, t);
      if (t.code === current.code) { current.used = true; setStatus(true); }
      setVf("ok", `${t.name} · ${catLabel[t.cat]}`, "Masuk berhasil");
      addHistory(t.name, true);
      setStep(3);
      burstFrom($(".vf"), 60);
    });
  });

  $("#scan-dup").addEventListener("click", () => {
    const t = usedTickets[usedTickets.length - 1] || lastUsed;
    scanThen(t.code, () => {
      setVf("dup", `${t.name} sudah dipindai pukul ${t.at || hhmm()}`, "Tiket sudah digunakan");
      addHistory(t.name, false, "tiket ganda");
      toast(`Ditolak: ${t.code} sudah dipakai.`, "err");
    });
  });

  /* ── Pricing: capacity → recommended plan ───────────────── */
  const cap = $("#cap");
  const capOut = $("#cap-out");
  const capRec = $("#cap-rec");
  const plans = $$(".plan");
  const planFor = (n) => (n <= 500 ? "starter" : n <= 2500 ? "professional" : "enterprise");
  const planName = { starter: "Starter", professional: "Professional", enterprise: "Enterprise" };

  const updateCap = () => {
    const n = Number(cap.value);
    const label = n >= Number(cap.max) ? "10.000+" : fmt.format(n);
    capOut.innerHTML = `${label} <small>peserta</small>`;
    cap.style.setProperty("--pct", `${((n - cap.min) / (cap.max - cap.min)) * 100}%`);
    const key = planFor(n);
    capRec.textContent = `Rekomendasi: Paket ${planName[key]}`;
    plans.forEach((p) => {
      const on = p.dataset.plan === key;
      p.classList.toggle("is-rec", on);
      const chip = $("[data-rec]", p);
      if (chip) chip.hidden = !on;
    });
    $$("[data-wa-plan]").forEach((a) => {
      a.href = wa(`Halo Tiketo, saya ingin mengajukan pendaftaran Paket ${a.dataset.waPlan} untuk sekitar ${label} peserta.`);
    });
    cap.setAttribute("aria-valuetext", `${label} peserta, rekomendasi Paket ${planName[key]}`);
    return key;
  };
  let lastKey = updateCap();
  cap.addEventListener("input", () => {
    const key = updateCap();
    if (key !== lastKey) { lastKey = key; centerPlan(key, true); }
  });

  // Mobile carousel: Professional centred on load, dots follow the swipe.
  const track = $("#plans");
  const dots = $$("#plan-dots i");
  const isCarousel = () => track.scrollWidth > track.clientWidth + 4;
  function centerPlan(key, smooth) {
    if (!isCarousel()) return;
    const el = $(`[data-plan="${key}"]`, track);
    const left = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
    track.scrollTo({ left, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
  }
  const syncDots = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, dist = Infinity;
    plans.forEach((p, i) => {
      const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    dots.forEach((d, i) => d.classList.toggle("is-on", i === best));
  };
  track.addEventListener("scroll", syncDots, { passive: true });
  window.addEventListener("load", () => { centerPlan("professional"); syncDots(); });
  centerPlan("professional");
  syncDots();

  /* ── Wheels ─────────────────────────────────────────────── */
  const polar = (a, r) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
  const darkFills = ["#5405F3", "#8446FA"];
  const buildWheel = (rotor, seg, colors, opts = {}) => {
    let paths = "";
    let labels = "";
    for (let i = 0; i < seg; i++) {
      const a0 = ((i - 0.5) / seg) * Math.PI * 2;
      const a1 = ((i + 0.5) / seg) * Math.PI * 2;
      const [x0, y0] = polar(a0, 94);
      const [x1, y1] = polar(a1, 94);
      const fill = colors[i % colors.length];
      paths += `<path data-seg="${i}" d="M100 100L${x0.toFixed(2)} ${y0.toFixed(2)}A94 94 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${fill}" style="transition:fill .4s"/>`;
      if (opts.labels) {
        const ink = darkFills.includes(fill) ? "#FFFFFF" : "#08143E";
        labels += `<text data-lbl="${i}" data-ink="${ink}" x="100" y="24" transform="rotate(${(i * 360) / seg} 100 100)" text-anchor="start" font-size="8" font-weight="800" fill="${ink}" writing-mode="tb" style="font-family:inherit;letter-spacing:.04em">${opts.labels[i]}</text>`;
      }
    }
    rotor.innerHTML =
      `<circle cx="100" cy="100" r="99" fill="#fff"/>${paths}${labels}` +
      `<circle cx="100" cy="100" r="94" fill="none" stroke="#fff" stroke-width="${opts.ring || 3}"/>` +
      `<circle cx="100" cy="100" r="${opts.hub || 15}" fill="#fff" stroke="#5405F3" stroke-width="5"/>`;
  };
  const wheelColors = ["#5405F3", "#FFFFFF", "#8446FA", "#E9E0FF"];

  // Hero mini wheel: spins in on load, pointer lands on segment 0 which lights up mint.
  const heroRotor = $("#hero-rotor");
  buildWheel(heroRotor, 12, wheelColors, { hub: 16, ring: 3 });
  const heroSeg = $('[data-seg="0"]', heroRotor);
  setTimeout(() => heroSeg.setAttribute("fill", "#70F9AB"), reduceMotion ? 0 : 3200);

  // Lucky draw: 12 verified (sample) attendees, one per segment.
  const winners = [
    "Maya Kusuma · TCK-REG-MAY-2026", "Rizky Pratama · TCK-VIP-RIZ-2026",
    "Dewi Lestari · TCK-REG-DEW-2026", "Fajar Nugroho · TCK-VVIP-FAJ-2026",
    "Nadia Putri · TCK-REG-NAD-2026", "Bagas Wibowo · TCK-VIP-BAG-2026",
    "Citra Maharani · TCK-REG-CIT-2026", "Hendra Gunawan · TCK-VIP-HEN-2026",
    "Intan Permata · TCK-VVIP-INT-2026", "Arif Setiawan · TCK-REG-ARI-2026",
    "Putri Ayu · TCK-VIP-PUT-2026", "Yoga Saputra · TCK-REG-YOG-2026",
  ];
  const rotor = $("#wheel-rotor");
  const SEG = winners.length;
  const segColors = wheelColors;
  buildWheel(rotor, SEG, segColors, { labels: winners.map((w) => w.split(" ")[0].toUpperCase()), hub: 16 });
  const spinBtn = $("#spin");
  const winnerEl = $("#winner");
  const wheel = $(".wheel");
  let rot = 0;
  let spinning = false;
  spinBtn.addEventListener("click", () => {
    if (spinning) return;
    spinning = true;
    spinBtn.disabled = true;
    wheel.classList.remove("is-landed");
    $$("[data-seg]", rotor).forEach((p) => p.setAttribute("fill", segColors[p.dataset.seg % segColors.length]));
    $$("[data-lbl]", rotor).forEach((t) => t.setAttribute("fill", t.dataset.ink));
    winnerEl.classList.remove("is-set");
    winnerEl.textContent = "Mengundi…";
    const idx = Math.floor(Math.random() * SEG);
    const target = 360 - idx * (360 / SEG); // segment idx is centred at idx*45°
    const jitter = (Math.random() - 0.5) * (360 / SEG) * 0.55;
    const base = rot - (rot % 360);
    rot = base + 360 * 6 + target + jitter;
    rotor.style.transform = `rotate(${rot}deg)`;
    let fired = false;
    const done = () => {
      if (fired) return;
      fired = true;
      spinning = false;
      spinBtn.disabled = false;
      wheel.classList.add("is-landed");
      $(`[data-seg="${idx}"]`, rotor).setAttribute("fill", "#70F9AB");
      $(`[data-lbl="${idx}"]`, rotor).setAttribute("fill", "#08143E");
      const [nm, code] = winners[idx].split(" · ");
      winnerEl.classList.add("is-set");
      winnerEl.innerHTML = "Pemenang (peserta terverifikasi, contoh)<b></b>";
      $("b", winnerEl).textContent = `${nm} · ${code}`;
      burstFrom(wheel, 110);
    };
    rotor.addEventListener("transitionend", done, { once: true });
    setTimeout(done, reduceMotion ? 700 : 4600);
  });

  /* ── Photo wall: pending photos get approved in turn ────── */
  const tiles = $$(".wall div");
  if (tiles.length && !reduceMotion) {
    let n = 0;
    setInterval(() => {
      if (document.hidden) return;
      const r = tiles[0].parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const tile = tiles[n++ % tiles.length];
      const chip = $(".badge", tile);
      const ok = chip.classList.contains("badge--ok");
      chip.className = `badge ${ok ? "badge--wait" : "badge--ok"}`;
      chip.textContent = ok ? "Menunggu" : "Tampil";
      tile.classList.add("pop");
      setTimeout(() => tile.classList.remove("pop"), 900);
    }, 2600);
  }

  /* ── Footer: subscribe (opens the visitor's email client) ─ */
  const subForm = $("#subscribe");
  const subEmail = $("#sub-email");
  const subMsg = $("#sub-msg");
  subForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = subEmail.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      subMsg.textContent = "Masukkan alamat email yang valid, contoh: nama@perusahaan.id.";
      subMsg.className = "sub-msg is-err";
      subEmail.setAttribute("aria-invalid", "true");
      subEmail.focus();
      return;
    }
    subEmail.removeAttribute("aria-invalid");
    subMsg.textContent = "Aplikasi email Anda akan terbuka untuk mengirim permintaan ini.";
    subMsg.className = "sub-msg is-ok";
    const subject = encodeURIComponent("Berlangganan pembaruan fitur & layanan Tiketo");
    const body = encodeURIComponent(`Mohon tambahkan email ${email} ke daftar pembaruan fitur dan layanan.`);
    window.location.href = `mailto:support@platform.id?subject=${subject}&body=${body}`;
    subForm.reset();
  });

  // Scroll reveals and the rest of the scroll motion live in gsap-motion.js (GSAP + ScrollTrigger).
})();
