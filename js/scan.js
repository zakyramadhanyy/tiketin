(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (id) => `<svg class="ic"><use href="#${id}"/></svg>`;
  const D = window.AG_DATA, ST = window.AG_STORE;
  const hm = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  const hhmm = (iso) => hm.format(new Date(iso)).replace(/\./g, ":");
  const q = new URLSearchParams(location.search);
  const ev = D.events.find((e) => e.id === q.get("event")) || D.events[0];
  const att = D.attendees.filter((a) => a.event === ev.id);
  const ck = (a) => window.AG_CHECKIN(a);
  const HKEY = "ag-scan-history-" + ev.id;
  const S = {
    gate: D.GATES.includes(q.get("gate")) ? q.get("gate") : D.GATES[0],
    mode: ["GUN", "CAMERA", "FACE"].includes(q.get("mode")) ? q.get("mode") : "CAMERA",
    sound: true, mirror: false, hist: (() => { try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch { return []; } })(),
    busy: false,
  };
  const tenant = () => ST.tenant(D.tenant);
  const canFace = () => { const t = tenant(); return t.ent.canFaceCheckin || t.addons.includes("FACE_RECOGNITION"); };
  const canScan = () => tenant().ent.canScanQR && tenant().on !== false;

  $("#evName").textContent = ev.name;
  $("#gate").innerHTML = D.GATES.map((g) => `<option${g === S.gate ? " selected" : ""}>${esc(g)}</option>`).join("");
  $("#gate").addEventListener("change", (e) => { S.gate = e.target.value; focusGun(); });
  const tickClock = () => { $("#clock").textContent = hhmm(new Date().toISOString()); };
  tickClock(); setInterval(tickClock, 15000);
  const net = () => { const on = navigator.onLine; $("#net").classList.toggle("is-off", !on); $("#net span").textContent = on ? "Online" : "Offline · antre lokal"; };
  addEventListener("online", net); addEventListener("offline", net); net();

  /* Umpan balik: bunyi + getar */
  let actx;
  const beep = (kind) => {
    if (navigator.vibrate) navigator.vibrate(kind === "ok" ? 60 : [80, 60, 80]);
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const tones = kind === "ok" ? [[880, 0], [1320, 0.09]] : kind === "dup" ? [[440, 0], [440, 0.16]] : [[220, 0], [180, 0.14]];
      tones.forEach(([f, t]) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; o.type = "sine"; g.gain.setValueAtTime(0.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.13); o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.15); });
    } catch { /* audio tidak tersedia */ }
  };
  $("#sound").addEventListener("click", () => { S.sound = !S.sound; $("#sound").setAttribute("aria-pressed", String(S.sound)); });
  $("#full").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); });

  /* Validasi tiket */
  function validate(raw, mode) {
    const code = String(raw).trim().toUpperCase();
    if (!code) return null;
    const a = att.find((x) => x.code === code);
    if (!a) return { k: "bad", title: "Tiket tidak valid", line: code, sub: `Bukan tiket ${ev.name}` };
    if (a.status === "MENUNGGU") return { k: "bad", title: "Belum disetujui", line: a.name, sub: "Arahkan ke meja registrasi" };
    if (a.status === "DIBATALKAN") return { k: "bad", title: "Tiket dibatalkan", line: a.name, sub: "Arahkan ke meja registrasi" };
    const c = ck(a);
    if (c) return { k: "dup", title: "Sudah dipakai", line: a.name, sub: `Masuk ${hhmm(c.at)} di ${c.gate}`, cat: a.cat };
    ST.setCheckin(a.code, { at: new Date().toISOString(), gate: S.gate, mode });
    return { k: "ok", title: "Silakan masuk", line: a.name, sub: a.code, cat: a.cat };
  }
  let resetT;
  function show(r) {
    if (!r) return;
    beep(r.k);
    S.hist.unshift({ k: r.k, name: r.line, sub: r.k === "ok" ? `${r.cat} · ${S.gate}` : r.title, at: new Date().toISOString() });
    S.hist = S.hist.slice(0, 200);
    try { localStorage.setItem(HKEY, JSON.stringify(S.hist)); } catch { /* penuh */ }
    paintHist();
    const st = $("#status");
    if (st) {
      st.className = `status is-${r.k}`;
      st.innerHTML = `<div class="status__in" role="alert"><span class="status__ic">${ic(r.k === "ok" ? "i-check" : r.k === "dup" ? "i-alert" : "i-x")}</span><h1>${esc(r.title)}</h1><p>${esc(r.line)}</p>${r.cat ? `<span class="tag"><span>${esc(r.cat)}</span><span>${esc(S.gate)}</span></span>` : ""}<small>${esc(r.sub)}</small></div><i class="timer"></i>`;
      clearTimeout(resetT); resetT = setTimeout(idle, 3500);
    } else {
      flash(r);
    }
  }
  // Mode kamera: hasil tampil sebagai lapisan di atas video.
  function flash(r) {
    const cam = $(".cam"); if (!cam) return;
    let o = $(".camres", cam);
    if (!o) { o = document.createElement("div"); o.className = "camres"; cam.appendChild(o); }
    o.className = `camres status is-${r.k}`; o.style.cssText = "position:absolute;inset:0;";
    o.innerHTML = `<div class="status__in" role="alert"><span class="status__ic">${ic(r.k === "ok" ? "i-check" : r.k === "dup" ? "i-alert" : "i-x")}</span><h1>${esc(r.title)}</h1><p>${esc(r.line)}</p><small>${esc(r.sub)}</small></div><i class="timer"></i>`;
    clearTimeout(resetT); resetT = setTimeout(() => { o.remove(); S.busy = false; }, 2600);
  }
  function idle() {
    const st = $("#status"); if (!st) return;
    st.className = "status";
    st.innerHTML = S.mode === "GUN"
      ? `<div class="status__in status__idle"><span class="status__ic">${ic("i-barcode")}</span><h1>Siap memindai</h1><small>Arahkan barcode gun ke QR di tiket peserta</small></div>`
      : `<div class="status__in status__idle"><span class="status__ic">${ic("i-scan")}</span><h1>Siap memindai</h1><small>Ketik kode tiket di bawah</small></div>`;
  }
  function paintHist() {
    const h = S.hist;
    $("#tOk").textContent = h.filter((x) => x.k === "ok").length;
    $("#tDup").textContent = h.filter((x) => x.k === "dup").length;
    $("#tBad").textContent = h.filter((x) => x.k === "bad").length;
    $("#hist").innerHTML = h.length ? h.slice(0, 60).map((x) => `<li class="${x.k}"><i></i><div><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></div><time>${hhmm(x.at)}</time></li>`).join("") : `<li class="hist__empty">Belum ada scan di perangkat ini.</li>`;
    const issued = att.filter((a) => a.status === "TERBIT");
    $("#cnt").textContent = `${issued.filter(ck).length}/${issued.length}`;
  }
  ST.on((k) => { if (k === "checkins") paintHist(); if (k === "tenant") render(); });

  const samples = () => {
    const issued = att.filter((a) => a.status === "TERBIT");
    const pick = [...issued.filter((a) => !ck(a)).slice(0, 2), issued.find(ck), att.find((a) => a.status === "MENUNGGU")].filter(Boolean);
    return `<div class="samples"><span>Tidak punya QR? Coba:</span>${pick.map((a) => `<button type="button" data-code="${a.code}">${a.code}</button>`).join("")}<button type="button" data-code="ABC-0000">ABC-0000</button></div>`;
  };
  const entry = (gun) => `<form class="entry${gun ? " is-gun" : ""}" id="entry" autocomplete="off"><label class="sr-only" for="code">Kode tiket</label><input id="code" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="${gun ? "Menunggu input dari barcode gun…" : "Ketik kode tiket"}" maxlength="32"><button class="btn" type="submit">${ic("i-check")}Cek tiket</button></form>`;

  /* ── Mode ── */
  let qr = null, faceStream = null;
  async function stopCams() {
    if (qr) { try { await qr.stop(); } catch { /* sudah berhenti */ } try { qr.clear(); } catch { /* */ } qr = null; }
    if (faceStream) { faceStream.getTracks().forEach((t) => t.stop()); faceStream = null; }
  }
  const focusGun = () => { if (S.mode === "GUN") { const i = $("#code"); if (i) i.focus(); } };
  async function render() {
    await stopCams();
    $$(".mode").forEach((b) => {
      const locked = b.dataset.mode === "FACE" && !canFace();
      b.classList.toggle("is-locked", locked);
      b.setAttribute("aria-selected", String(b.dataset.mode === S.mode));
      b.innerHTML = b.innerHTML.replace(/<small>.*<\/small>/, "") + (locked ? "<small>Terkunci</small>" : "");
    });
    const m = $("#main");
    if (!canScan()) { m.innerHTML = `<div class="lock">${ic("i-lock")}<h2>Scanner tidak aktif</h2><p>Paket tenant ini belum termasuk scanner gerbang, atau akunnya dinonaktifkan. Hubungi panitia penyelenggara.</p></div>`; return; }
    if (S.mode === "GUN") {
      m.innerHTML = `<div class="status" id="status"></div>${entry(true)}<p class="gunhint" id="gunHint"><i></i><span>Kolom input terkunci fokus. Scanner fisik mengetik kode lalu Enter.</span></p>${samples()}`;
      idle(); bindEntry("GUN"); focusGun();
    } else if (S.mode === "CAMERA") {
      m.innerHTML = `<div class="cam${S.mirror ? " is-mirror" : ""}" id="cam"><div id="reader"></div><div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div><span class="camhint">Arahkan QR ke dalam bingkai</span><div class="camtools"><button class="ibtn" type="button" id="mirror" aria-pressed="${S.mirror}" aria-label="Cerminkan kamera">${ic("i-flip")}</button></div></div>${entry(false)}${samples()}`;
      bindEntry("CAMERA"); startCamera();
      $("#mirror").addEventListener("click", () => { S.mirror = !S.mirror; $("#cam").classList.toggle("is-mirror", S.mirror); $("#mirror").setAttribute("aria-pressed", String(S.mirror)); });
    } else {
      if (!canFace()) { m.innerHTML = `<div class="lock">${ic("i-lock")}<h2>Face recognition terkunci</h2><p>Mode ini butuh add-on Face Recognition atau paket Enterprise. Pakai Kamera QR atau Barcode gun dulu.</p><button class="btn btn--line" type="button" data-go="CAMERA">${ic("i-camera")}Pakai Kamera QR</button></div>`; return; }
      m.innerHTML = `<div class="cam face" id="cam"><video id="fv" playsinline muted autoplay></video><div class="frame" aria-hidden="true"></div><span class="camhint" id="fHint">Posisikan wajah di dalam oval</span></div><div class="entry"><button class="btn" type="button" id="fGo" style="flex:1">${ic("i-face")}Pindai wajah</button></div><p class="gunhint">Simulasi: dataset wajah event belum terhubung di prototipe ini, hasil kecocokan dipilih dari peserta terdaftar.</p>`;
      startFace();
    }
  }
  function bindEntry(mode) {
    const f = $("#entry"), i = $("#code");
    f.addEventListener("submit", (e) => { e.preventDefault(); show(validate(i.value, mode)); i.value = ""; if (mode === "GUN") i.focus(); });
    if (mode === "GUN") {
      i.addEventListener("blur", () => { const h = $("#gunHint"); if (h) { h.classList.add("is-lost"); h.lastElementChild.textContent = "Fokus input lepas. Ketuk area mana saja untuk mengaktifkan lagi."; } setTimeout(() => { if (document.activeElement && document.activeElement.tagName === "SELECT") return; focusGun(); }, 400); });
      i.addEventListener("focus", () => { const h = $("#gunHint"); if (h) { h.classList.remove("is-lost"); h.lastElementChild.textContent = "Kolom input terkunci fokus. Scanner fisik mengetik kode lalu Enter."; } });
    }
  }
  async function startCamera() {
    const cam = $("#cam");
    const fail = (msg) => { if (!cam.isConnected) return; cam.insertAdjacentHTML("beforeend", `<div class="camerr">${ic("i-alert")}<b>Kamera tidak bisa dibuka</b><span>${msg}</span><span>Ketik kode tiket di bawah, atau pakai mode Barcode gun.</span></div>`); };
    if (!navigator.mediaDevices || !window.isSecureContext && location.hostname !== "localhost") { fail("Browser perlu HTTPS dan izin kamera."); return; }
    try {
      await new Promise((res, rej) => { if (window.Html5Qrcode) return res(); const s = document.createElement("script"); s.src = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      if (S.mode !== "CAMERA" || !$("#reader")) return;
      qr = new window.Html5Qrcode("reader", { verbose: false });
      await qr.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1.333 }, (text) => {
        if (S.busy) return; S.busy = true;
        const code = text.includes("/") ? text.split("/").pop() : text;
        const r = validate(code, "CAMERA");
        if (r) show(r); else S.busy = false;
      }, () => {});
    } catch (e) {
      fail(/Permission|NotAllowed/i.test(String(e)) ? "Izin kamera ditolak. Izinkan kamera di pengaturan browser." : "Kamera tidak tersedia di perangkat ini.");
    }
  }
  async function startFace() {
    const v = $("#fv"), cam = $("#cam");
    try {
      faceStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      v.srcObject = faceStream; v.style.transform = "scaleX(-1)";
    } catch { cam.insertAdjacentHTML("beforeend", `<div class="camerr">${ic("i-alert")}<b>Kamera depan tidak bisa dibuka</b><span>Izinkan kamera, atau tetap coba pemindaian simulasi.</span></div>`); }
    $("#fGo").addEventListener("click", async () => {
      if (S.busy) return; S.busy = true;
      cam.classList.add("is-matching"); $("#fHint").textContent = "Mencocokkan dengan dataset wajah…"; $("#fGo").disabled = true;
      await new Promise((r) => setTimeout(r, 1300));
      cam.classList.remove("is-matching"); $("#fHint").textContent = "Posisikan wajah di dalam oval"; $("#fGo").disabled = false;
      const pool = att.filter((a) => a.status === "TERBIT");
      const a = Math.random() < 0.15 ? null : pool[Math.floor(Math.random() * pool.length)];
      if (!a) { S.busy = false; show({ k: "bad", title: "Wajah tidak dikenali", line: "Tidak ada kecocokan", sub: "Minta peserta menunjukkan QR tiket" }); return; }
      show(validate(a.code, "FACE"));
    });
  }
  $$(".mode").forEach((b) => b.addEventListener("click", () => { S.mode = b.dataset.mode; S.busy = false; history.replaceState(null, "", `?event=${ev.id}&gate=${encodeURIComponent(S.gate)}&mode=${S.mode}`); render(); }));
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-code]"); if (s) { show(validate(s.dataset.code, S.mode === "FACE" ? "CAMERA" : S.mode)); focusGun(); return; }
    const g = e.target.closest("[data-go]"); if (g) { S.mode = g.dataset.go; render(); return; }
    if (S.mode === "GUN" && !e.target.closest("select, button, a")) focusGun();
  });
  render(); paintHist();
})();
