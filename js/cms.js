(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = new Intl.NumberFormat("id-ID");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (id, cls = "ic ic--sm") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const rp = (n) => (n == null ? "Belum diatur" : "Rp " + fmt.format(n));
  const shortRp = (n) => (n >= 1e6 ? String(Math.round(n / 1e5) / 10) + " Jt" : fmt.format(Math.round(n / 1e3)) + " Rb");
  const tFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  const when = (iso) => tFmt.format(new Date(iso)).replace(/\./g, ":");
  const rel = (iso) => {
    const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
    if (s < 45) return "baru saja";
    const m = Math.round(s / 60); if (m < 60) return `${m} mnt lalu`;
    const h = Math.round(m / 60); if (h < 24) return `${h} jam lalu`;
    const d = Math.round(h / 24); if (d < 31) return `${d} hari lalu`;
    return when(iso);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const D = window.AG_DATA, ST = window.AG_STORE;

  /* ═══════════════ DATA ═══════════════
     Disalin dari tampilan CMS asli (admin-ticketing-system.chameleon.co.id) pada 12 Nov 2026.
     Tambahan untuk fitur yang belum ada di CMS asli diberi keterangan di komentar.
     Ganti blok ini dengan respons API CMS untuk data langsung. */
  const ENT = (f, s, fc, x) => ({ canCustomForm: f, canScanQR: s, canFaceCheckin: fc, canExportExcel: x });
  const S = {
    plans: [
      { id: "starter", tier: "STARTER", name: "Paket Starter", price: 550000, cap: 250, events: 1, on: true, ent: ENT(true, true, false, true),
        desc: "Solusi registrasi dan tiket digital esensial untuk seminar, workshop, dan kegiatan komunitas.",
        feats: ["Formulir Pendaftaran Kustom", "E-Ticket QR Anti-Pemalsuan", "Aplikasi Scanner Smartphone Petugas", "Ekspor Data Peserta ke Excel (.xlsx)", "Dukungan Layanan Standar"] },
      { id: "pro", tier: "PRO", name: "Paket Professional", price: 1500000, cap: 1500, events: 5, on: true, ent: ENT(true, true, false, true),
        desc: "Solusi komprehensif untuk konferensi bisnis, festival tahunan, dan expo dengan dukungan multi-petugas gerbang.",
        feats: ["Seluruh Fitur Paket Starter", "Kustomisasi Tautan & Identitas Acara", "Multi-Petugas Check-In Pintu Masuk", "Prioritas Verifikasi Pembayaran", "Pilihan Modul Hiburan Audiens", "Ekspor Laporan Kehadiran Real-Time"] },
      { id: "enterprise", tier: "ENTERPRISE", name: "Paket Enterprise", price: 3500000, cap: 10000, events: 999, on: true, ent: ENT(true, true, true, true),
        desc: "Infrastruktur terdedikasi untuk festival massal, konser musik, dan stadium summit dengan pendampingan langsung.",
        feats: ["Kapasitas Hingga 10.000+ Pengunjung", "Jumlah Event Tidak Terbatas", "Pendampingan Teknis Langsung di Lokasi Acara", "Paket Lengkap 4 Modul Interaktif", "Kustomisasi Domain & Branding Penuh", "Perjanjian Tingkat Layanan (SLA Resmi)"] },
    ],
    modules: [
      { id: "SPIN_WHEEL", game: true, cat: "LUCKY DRAW & DOORPRIZE", name: "Spin Wheel Lucky Draw", short: "Spin Wheel", sub: "Lucky Draw Doorprize", price: 1000000, events: 22, on: true,
        desc: "Roda putar animasi fisik untuk pengundian doorprize panggung dengan filter kehadiran terverifikasi." },
      { id: "PHOTO_BINGO", game: true, cat: "INTERACTIVE QUEST", name: "Photo Bingo PWA", short: "Photo Bingo", sub: "PWA Quest Challenge", price: 2500000, events: 14, on: true,
        desc: "Game mini web responsif untuk pengunjung mengunggah foto di booth sponsor demi menyelesaikan kartu bingo." },
      { id: "PHOTO_WALL", game: true, cat: "VISUAL DISPLAY", name: "Interactive Photo Wall Live", short: "Photo Wall", sub: "Live Mosaic Screen", price: 1500000, events: 19, on: true,
        desc: "Live mosaic foto pameran yang diperbarui instan saat pengunjung memotret dan tag akun Instagram event." },
      { id: "SPEED_QUIZ", game: true, cat: "STAGE GAMIFICATION", name: "Speed Quiz Multi-player", short: "Speed Quiz", sub: "Kahoot-style Trivia", price: 3000000, events: 8, on: true,
        desc: "Kahoot-style live quiz di layar utama panggung berkapasitas 2.000+ peserta serentak via WebSockets." },
      // Dua add-on di bawah tercantum di daftar fitur CMS, tapi tarifnya belum ada di CMS asli: price null = "Belum diatur".
      { id: "PHOTO_HUNT", game: true, cat: "INTERACTIVE QUEST", name: "Photo Hunt", short: "Photo Hunt", sub: "Moderated Photo Challenge", price: null, events: 0, on: true,
        desc: "Peserta mengirim foto sesuai tema; panitia memoderasi kiriman sebelum tampil di layar panggung." },
      { id: "FACE_RECOGNITION", game: false, cat: "CHECK-IN BIOMETRIK", name: "Face Recognition Check-In", short: "Face Check-In", sub: "Biometric Gate", price: null, events: 0, on: true,
        desc: "Check-in tanpa QR: wajah peserta dicocokkan dengan dataset wajah event di scanner gerbang." },
    ],
    tenants: [
      { name: "Nusantara Tech Community", slug: "nusantara-tech-fest", email: "rian@techfest2026.id", plan: "PRO", cap: 1500, events: 5, ent: { ...D.tenant.ent }, addons: [...D.tenant.addons], ev: "Belum buat event", on: true },
      { name: "Java Developers Indonesia", slug: "java-dev-jakarta", email: "hendra@javadev.id", plan: "STARTER", cap: 500, events: 3, ent: ENT(true, true, false, true), addons: [], on: true,
        seedEvents: [{ id: "jv1", name: "Java Developer Day Jakarta", slug: "java-developer-day-jakarta", desc: "", start: "2026-12-20T09:00", end: "2026-12-20T16:00", cap: 250, published: true, face: false, venue: "", address: "", lat: null, lng: null, layout: "split", banner: null }] },
      { name: "Apex Global Summit Management", slug: "apex-global-summit", email: "sarah@apexevents.id", plan: "STARTER", cap: 500, events: 3, ent: ENT(true, true, false, true), addons: [], on: true },
    ],
    tx: [
      { id: "TRX-2026-9821", org: "Nusantara Tech Community", email: "rian@techfest2026.id", type: "LANGGANAN", plan: "PRO", item: "Paket PRO", amount: 1850000, status: "PENDING", at: "2026-11-12T15:10:00+07:00" },
      { id: "TRX-2026-4102", org: "Java Developers Indonesia", email: "hendra@javadev.id", type: "LANGGANAN", plan: "STARTER", item: "Paket STARTER", amount: 500000, status: "VERIFIED", at: "2026-11-10T10:22:00+07:00" },
      { id: "TRX-2026-1092", org: "Apex Global Summit Management", email: "sarah@apexevents.id", type: "LANGGANAN", plan: "ENTERPRISE", item: "Paket ENTERPRISE", amount: 3500000, status: "VERIFIED", at: "2026-11-08T13:40:00+07:00" },
    ],
    audit: [
      { t: "2026-11-12T16:30:48+07:00", actor: "admin@platform.id", role: "SUPERADMIN", action: "VERIFIKASI_MUTASI", target: "TRX-TECHFEST-PRO-01", detail: "Verifikasi manual bukti transfer Bank Mandiri Rp 4.000.000 (Paket Pro + Spin Wheel)", status: "SUCCESS", ip: "127.0.0.1" },
      { t: "2026-11-12T16:17:48+07:00", actor: "rian@techfest2026.id", role: "ORGANIZER", action: "CHECKIN_TIKET_GERBANG", target: "TK-2026-0001", detail: "Check-in tiket delegasi Budi Santoso di Gerbang Utama Pintu 1", status: "SUCCESS", ip: "192.168.1.42" },
      { t: "2026-11-12T15:53:48+07:00", actor: "admin@platform.id", role: "SUPERADMIN", action: "UPDATE_TENANT_ACCESS", target: "Tenant: TechFest Indonesia", detail: "Aktivasi modul gamifikasi Photo Bingo & ekspor Excel kuota peserta", status: "SUCCESS", ip: "127.0.0.1" },
      { t: "2026-11-12T14:35:48+07:00", actor: "admin@platform.id", role: "SUPERADMIN", action: "UPDATE_PRICING_CATALOG", target: "Plan: pro", detail: "Penyesuaian batas kapasitas maksimum paket Pro menjadi 1.000 peserta", status: "SUCCESS", ip: "127.0.0.1" },
      { t: "2026-11-12T12:35:48+07:00", actor: "budi@cloudsummit.id", role: "ORGANIZER", action: "REGISTRASI_TENANT_BARU", target: "Tenant: PT Cloud Inovasi", detail: "Pendaftaran tenant baru & unggah bukti bayar Paket Starter Rp 1.500.000", status: "SUCCESS", ip: "103.22.45.12" },
    ],
    comps: [
      { ic: "i-server", t: "Core API Gateway & Webhook Engine", d: "Gin HTTP multiplexer dengan JWT HMAC authenticator & CORS filter aktif.", lat: 12, load: "460 req/s", err: "0.01%" },
      { ic: "i-shield", t: "Enkripsi Kriptografis & HMAC Signer", d: "Mesin penandatangan barcode tiket HMAC-SHA256 & sanitasi Bluemonday XSS.", lat: 1.4, load: "1200 signs/s", err: "0.00%" },
      { ic: "i-radio", t: "Sinkronisasi Gerbang Masuk (Multi-Gate)", d: "Protokol pencegahan tiket ganda atomik & transmisi telemetri gerbang multi-petugas.", lat: 18, load: "98.4% sukses", err: "0.00%" },
      { ic: "i-db", t: "Penyimpanan Basis Data & Pool ACID", d: "GORM connection pool terisolasi multi-tenant dengan kepatuhan transaksi ACID.", lat: 2.8, load: "14/100 pool", err: "0.00%" },
    ],
    incidents: [
      { id: "INC-2026-003", sev: "INFO", st: "RESOLVED", t: "Optimasi Kuota Koneksi Pool Database", at: "2026-11-09T14:15:00Z", d: "Kapasitas pool ditingkatkan ke 100 koneksi untuk antisipasi lonjakan pendaftaran." },
      { id: "INC-2026-002", sev: "INFO", st: "RESOLVED", t: "Penyelarasan Cache Kamera Pemindai PWA", at: "2026-11-09T11:30:00Z", d: "Penyelarasan frame buffer kamera HTML5 scanner untuk perangkat iOS Safari." },
      { id: "INC-2026-001", sev: "INFO", st: "RESOLVED", t: "Rotasi Kunci Rahasia Signing Barcode Tiket", at: "2026-11-08T09:00:00Z", d: "Rotasi kunci salt HMAC dilakukan secara mulus tanpa mengganggu tiket aktif." },
    ],
    // Hanya TK-2026-0001 yang tercatat di CMS asli; dua lainnya adalah contoh agar angka 2 dari 3 hadir konsisten.
    tickets: [
      { code: "TK-2026-0001", name: "Budi Santoso", in: true, gate: "Gerbang Utama Pintu 1" },
      { code: "TK-2026-0002", name: "Delegasi 2 (contoh)", in: true, gate: "Gerbang Utama Pintu 1" },
      { code: "TK-2026-0003", name: "Delegasi 3 (contoh)", in: false, gate: "" },
    ],
    // Konfigurasi SMTP belum diisi di prototipe; superadmin mengisinya sendiri.
    smtp: { mode: "smtp", host: "", port: 587, sec: "TLS", user: "", pass: "", apiKey: "", fromName: "Tiketo Ticketing", fromEmail: "", replyTo: "", active: false, testedAt: null },
    // Halaman yang mengikuti admin live (admin.tiketo.id): pengumuman, tim internal, pengaturan platform.
    ann: [],
    staff: [{ name: "Super Administrator", email: "admin@platform.id", role: "SUPERADMIN", on: true }],
    platform: {
      name: "Tiketo Ticketing", wa: "6285819301116", logo: null, favicon: null, qris: null,
      banks: [{ bank: "Bank BCA", no: "8810-2026-8899", holder: "PT Antigravity Digital Indonesia" }, { bank: "Bank Mandiri", no: "130-00-2026889-1", holder: "PT Antigravity Digital Indonesia" }],
      instr: "Mohon transfer sesuai nominal total tagihan dan unggah bukti transfer agar tim Finance dapat segera memverifikasi akun Anda.",
    },
    psEdit: null,
    f: { audit: "all", tx: "all", inc: "all", ev: "all" },
    q: { audit: "", tenants: "", tx: "", ev: "" },
    running: false,
    session: null,
    lang: "id",
    dirty: null,
  };
  /* ═══════════════ Akhir data ═══════════════ */

  /* Akun demo. Status akun ikut data tenant: tenant yang diblokir superadmin tidak bisa masuk. */
  const ACCOUNTS = [
    { email: "admin@platform.id", role: "SUPERADMIN", name: "Super Administrator", ip: "127.0.0.1", label: "Superadmin", note: "Pengelola platform" },
    { email: "rian@techfest2026.id", role: "ORGANIZER", name: "Rian Pratama", ip: "192.168.1.42", tenant: "nusantara-tech-fest", label: "Organizer", note: "Nusantara Tech Community" },
    { email: "sarah@apexevents.id", role: "ORGANIZER", name: "Sarah", ip: "10.0.0.8", tenant: "apex-global-summit", label: "Organizer baru", note: "Belum punya event (state kosong)" },
    { email: "budi@cloudsummit.id", role: "ORGANIZER", pending: true, name: "Budi", label: "Belum diverifikasi", note: "Contoh state error login" },
  ];

  /* ── i18n: navigasi, header, dan halaman masuk. Isi halaman tetap Bahasa Indonesia di prototipe. ── */
  const EN = {
    "Masuk ke CMS": "Sign in to the CMS", "Satu pintu untuk Superadmin dan Organizer. Menu menyesuaikan peran akun Anda.": "One door for Superadmins and Organizers. The menu follows your account role.",
    "Email": "Email", "Kata sandi": "Password", "Masuk": "Sign in", "Akun demo prototipe": "Prototype demo accounts",
    "Kata sandi apa pun (min. 6 karakter) diterima di prototipe ini.": "Any password (6+ characters) works in this prototype.",
    "PLATFORM": "PLATFORM", "ORGANIZER & TRANSAKSI": "ORGANIZERS & TRANSACTIONS", "AUDIT & KEAMANAN": "AUDIT & SECURITY",
    "KELOLA EVENT": "EVENT MANAGEMENT", "OPERASIONAL LAPANGAN": "FIELD OPERATIONS", "LAYAR PANGGUNG (TV)": "STAGE DISPLAYS (TV)",
    "Overview & KPI": "Overview & KPIs", "Kelola Harga & Paket": "Pricing Catalog", "Modul & Add-on": "Add-ons Catalog", "SMTP & Email": "SMTP & Email",
    "Direktori Tenant": "Tenants", "Antrean Mutasi": "Billing Verification", "Log Audit Platform": "Audit Logs", "Status & Kendala Sistem": "System Health",
    "Event Saya": "My Events", "Form Builder": "Form Builder", "Peserta": "Attendees", "Scanner": "Scanner", "Games & Interaksi": "Games & Interaction",
    "Radar Gerbang": "Gate Radar", "Scan QR": "Scan QR", "Layar Kuis": "Quiz Screen", "Layar Bingo / Photo Wall": "Bingo / Photo Wall Screen", "Layar Undian": "Lucky Draw Screen", "Layar Photo Hunt": "Photo Hunt Screen",
    "MENU": "MENU", "ORGANIZER": "ORGANIZERS", "TRANSACTION": "TRANSACTIONS", "KEAMANAN & AUDIT": "SECURITY & AUDIT", "PENGATURAN": "SETTINGS",
    "Menu": "Menu", "Organizer": "Organizers", "Transaction": "Transactions", "Keamanan & Audit": "Security & Audit", "Pengaturan": "Settings",
    "Pengumuman Platform": "Announcements", "Direktori Event": "Events", "Tim & Akses Internal": "Team & Access", "Platform & Pembayaran": "Platform & Payments", "Pengaturan SMTP": "SMTP Settings",
    "Mode dukungan": "Support mode", "Kembali ke Superadmin": "Back to Superadmin",
    "Platform aktif": "Platform Active", "Sesi organizer": "Organizer Session", "Terkunci": "Locked",
  };
  const t = (s) => (S.lang === "en" && EN[s]) || s;

  /* ── Toast: success · error · warning · info ── */
  let toastT;
  const TOAST_IC = { success: "i-check", error: "i-x", warning: "i-alert", info: "i-info" };
  const toast = (msg, kind = "success") => {
    const el = $("#toast");
    el.className = `toast toast--${kind}`;
    el.setAttribute("aria-live", kind === "error" ? "assertive" : "polite");
    el.innerHTML = `<span class="toast__ic">${icon(TOAST_IC[kind] || "i-info")}</span><span>${esc(msg)}</span>`;
    void el.offsetWidth; el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("is-on"), kind === "error" ? 4200 : 2800);
  };
  const moveThumb = (seg) => {
    const a = $('[aria-checked="true"]', seg), th = $(".seg__thumb", seg);
    if (!a || !th) return;
    th.style.width = `${a.offsetWidth}px`;
    th.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const syncSegs = (root = document) => $$(".seg", root).forEach(moveThumb);
  const segHtml = (id, label, items, active, cls = "") =>
    `<div class="seg ${cls}" id="${id}" role="radiogroup" aria-label="${label}"><span class="seg__thumb" aria-hidden="true"></span>${items.map(([k, tx]) => `<button type="button" role="radio" aria-checked="${k === active}" data-k="${k}">${tx}</button>`).join("")}</div>`;
  const searchHtml = (id, ph) => `<label class="search"><svg class="ic"><use href="#i-search"/></svg><span class="sr-only">${ph}</span><input id="${id}" type="search" placeholder="${ph}" autocomplete="off"></label>`;
  const head = (h, p, right = "") => `<div class="ctx"><div><h2>${h}</h2><p><span>${p}</span></p></div><div class="ctx__r">${right}</div></div>`;
  const planChip = (p) => `<span class="chip chip--mute">${esc(p)}</span>`;
  const txChip = (s) => `<span class="chip ${{ PENDING: "chip--warn", VERIFIED: "chip--ok", REJECTED: "chip--bad" }[s]}">${s}</span>`;
  const roleChip = (r) => `<span class="chip ${r === "SUPERADMIN" ? "" : "chip--mute"}">${r}</span>`;
  const pendingN = () => S.tx.filter((x) => x.status === "PENDING").length;
  const gmv = () => S.tx.filter((x) => x.status === "VERIFIED").reduce((a, x) => a + x.amount, 0);
  const actorOf = () => ({ actor: S.session.email, role: S.session.role, ip: S.session.ip });

  const addAudit = (action, target, detail, who = actorOf()) => {
    S.audit.unshift({ t: new Date().toISOString(), actor: who.actor, role: who.role, action, target, detail, status: "SUCCESS", ip: who.ip, isNew: true });
  };

  /* Muat skrip CDN hanya saat dibutuhkan (peta, QR, Excel). */
  const loaded = {};
  const loadScript = (src) => loaded[src] || (loaded[src] = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error("Gagal memuat " + src)); };
    document.head.appendChild(s);
  }));
  const loadCss = (href) => { if (!$(`link[href="${href}"]`)) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); } };

  /* ── Modal & konfirmasi ── */
  const dlg = $("#dlg");
  let onDlgClose = null;
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { const f = onDlgClose; onDlgClose = null; if (f) f(); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) dlg.close(); });
  const swHtml = (name, on, label, sub = "", locked = false) => `<div class="swrow${locked ? " is-locked" : ""}"><div><b>${label}${locked ? ` <span class="chip chip--lock">${icon("i-lock")}Terkunci</span>` : ""}</b>${sub ? `<span class="s">${sub}</span>` : ""}</div><button class="sw" type="button" role="switch" data-sw="${name}" aria-checked="${on}" aria-label="${esc(label)}"${locked ? " disabled" : ""}></button></div>`;
  const swVal = (form, name) => $(`[data-sw="${name}"]`, form).getAttribute("aria-checked") === "true";
  function modal({ title, body, submit = "Simpan", tone = "primary", cancel = "Batal", onSubmit, wide = false, extra = null, onOpen = null, onClose = null, noFooter = false }) {
    if (dlg.open) { onDlgClose = null; dlg.close(); }
    dlg.className = `modal${wide ? " modal--wide" : ""}`;
    const tones = { danger: "btn--danger", ok: "btn--ok", primary: "btn--primary" };
    dlg.innerHTML = `<form id="dlgForm" novalidate><div class="dlg__h"><h3>${esc(title)}</h3><button class="icon-btn" type="button" data-close aria-label="Tutup">${icon("i-x", "ic")}</button></div>` +
      `<div class="dlg__b">${body}<p class="err" id="dlgErr" role="alert"></p></div>` +
      (noFooter ? "" : `<div class="dlg__f">${extra ? `<button class="btn btn--line dlg__x" type="button" data-extra>${extra.label}</button>` : ""}${cancel ? `<button class="btn btn--line" type="button" data-close>${cancel}</button>` : ""}<button class="btn ${tones[tone] || tones.primary}" type="submit">${submit}</button></div>`) + `</form>`;
    const form = $("#dlgForm", dlg);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const btn = $("button[type=submit]", form);
      const r = onSubmit ? await onSubmit(new FormData(form), form, btn) : true;
      if (typeof r === "string") { $("#dlgErr", dlg).textContent = r; return; }
      if (r !== false) dlg.close();
    });
    if (extra) $("[data-extra]", form).addEventListener("click", () => { const r = extra.onClick(form); if (r !== false) dlg.close(); });
    $$(".sw", form).forEach((sw) => sw.addEventListener("click", () => { if (!sw.disabled) sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true")); }));
    onDlgClose = onClose;
    dlg.showModal();
    syncSegs(dlg);
    if (onOpen) onOpen(form);
    const f = $("input:not([type=file]):not([type=hidden]), textarea, select", form);
    (f || $("button[type=submit]", form) || $("[data-close]", form)).focus();
    return form;
  }
  const confirmDlg = ({ title, body, submit = "Ya, lanjutkan", tone = "danger", onOk }) =>
    modal({ title, submit, tone, body: `<div class="confirm">${icon(tone === "danger" ? "i-alert" : "i-info", "ic")}<div>${body}</div></div>`, onSubmit: () => { onOk(); } });
  const btnBusy = async (btn, label, ms) => {
    const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = `${icon("i-refresh", "ic ic--sm spin")}${label}`;
    await sleep(reduce ? 60 : ms); btn.disabled = false; btn.innerHTML = old;
  };

  /* ── Navigasi per peran ── */
  const orgState = {};               // state workspace organizer per slug tenant
  const tenantOf = () => S.session && S.tenants.find((x) => x.slug === S.session.tenant);
  const planOf = (tn) => S.plans.find((p) => p.tier === tn.plan) || S.plans[0];
  const orgFor = (slug) => {
    if (!orgState[slug]) {
      const mine = slug === D.tenant.slug;
      const tn = S.tenants.find((x) => x.slug === slug);
      const g = {};
      if (mine) Object.keys(D.games).forEach((k) => (g[k] = ST.games(k, JSON.parse(JSON.stringify(D.games[k])))));
      orgState[slug] = mine
        ? { events: D.events.map((e) => ({ ...e })), attendees: D.attendees.map((a) => ({ ...a })), forms: JSON.parse(JSON.stringify(D.forms)), games: g }
        : { events: ((tn && tn.seedEvents) || []).map((e) => ({ ...e })), attendees: [], forms: {}, games: {} };
    }
    return orgState[slug];
  };
  const org = () => orgFor(S.session.tenant);
  const hasAddon = (id) => { const tn = tenantOf(); return !!tn && tn.addons.includes(id); };
  const gameAddons = () => S.modules.filter((m) => m.game && hasAddon(m.id));
  const syncTenantStore = () => { const tn = S.tenants.find((x) => x.slug === D.tenant.slug); if (tn) ST.setTenant({ ...D.tenant, plan: tn.plan, on: tn.on, ent: tn.ent, addons: tn.addons }); };

  const NAV = {
    SUPERADMIN: () => [
      { g: "MENU", items: [
        { id: "overview", ic: "i-chart", label: "Overview & KPI" },
        { id: "pricing", ic: "i-tag", label: "Kelola Harga & Paket", chip: "LANDING" },
        { id: "addons", ic: "i-game", label: "Modul & Add-on" },
        { id: "announcements", ic: "i-flag", label: "Pengumuman Platform", badge: "ann", n: S.ann.filter((a) => a.on).length, hideZero: true },
      ] },
      { g: "ORGANIZER", items: [
        { id: "tenants", ic: "i-building", label: "Direktori Tenant", badge: "tenants", n: S.tenants.length },
        { id: "all-events", ic: "i-cal", label: "Direktori Event" },
      ] },
      { g: "TRANSACTION", items: [
        { id: "transactions", ic: "i-shield", label: "Antrean Mutasi", badge: "tx", n: pendingN(), warn: true },
      ] },
      { g: "KEAMANAN & AUDIT", items: [
        { id: "staff", ic: "i-users", label: "Tim & Akses Internal" },
        { id: "audit", ic: "i-doc", label: "Log Audit Platform", badge: "audit", n: S.audit.length },
        { id: "system-health", ic: "i-server", label: "Status & Kendala Sistem", chip: "SLA 99.9%", chipOk: true },
      ] },
      { g: "PENGATURAN", items: [
        { id: "platform-settings", ic: "i-layout", label: "Platform & Pembayaran" },
        { id: "smtp", ic: "i-mail", label: "Pengaturan SMTP", dot: S.smtp.active ? "ok" : "off", dotLabel: S.smtp.active ? "SMTP aktif" : "SMTP belum aktif" },
      ] },
    ],
    ORGANIZER: () => {
      const tn = tenantOf(), o = org(), ev = curEvent();
      const screens = [["SPEED_QUIZ", "quiz", "Layar Kuis"], ["PHOTO_BINGO", "bingo", "Layar Bingo / Photo Wall"], ["SPIN_WHEEL", "luckydraw", "Layar Undian"], ["PHOTO_HUNT", "photohunt", "Layar Photo Hunt"]]
        .filter(([id]) => hasAddon(id) || (id === "PHOTO_BINGO" && hasAddon("PHOTO_WALL")));
      return [
        { g: "KELOLA EVENT", items: [
          { id: "events", ic: "i-cal", label: "Event Saya", badge: "events", n: o.events.length },
          { id: "form-builder", ic: "i-form", label: "Form Builder", lock: !tn.ent.canCustomForm },
          { id: "attendees", ic: "i-users", label: "Peserta", badge: "att", n: ev ? o.attendees.filter((a) => a.event === ev.id).length : 0 },
          { id: "scanner", ic: "i-camera", label: "Scanner", chip: "PWA", chipOk: true, lock: !tn.ent.canScanQR },
          { id: "games", ic: "i-game", label: "Games & Interaksi", lock: !gameAddons().length },
        ] },
        { g: "OPERASIONAL LAPANGAN", live: true, items: [
          { id: "radar", ic: "i-radio", label: "Radar Gerbang", dot: "live", dotLabel: "Live" },
          { id: "scan", ic: "i-scan", label: "Scan QR", ext: ev ? `scan.html?event=${ev.id}` : "scan.html", lock: !tn.ent.canScanQR, lockTo: "scanner" },
        ] },
        ...(screens.length ? [{ g: "LAYAR PANGGUNG (TV)", fold: true, items: screens.map(([id, k, label]) => ({ id: "screen-" + k, ic: "i-tv", label, ext: `screen.html?event=${ev ? ev.id : "ev1"}#${k}` })) }] : []),
      ];
    },
  };
  let navSig = "";
  function renderNav(force) {
    const groups = NAV[S.session.role]();
    const sig = JSON.stringify([S.lang, groups.map((g) => [g.g, g.items.map((i) => [i.id, i.lock, i.dot, i.ext])])]);
    if (!force && sig === navSig) { updateBadges(groups); return; }
    navSig = sig;
    const fold = sessionStorage.getItem("ag-fold") !== "open";
    $("#nav").innerHTML = groups.map((g, gi) => {
      const items = g.items.map((i) => {
        const tail = i.lock ? `<b class="chip chip--lock fade" title="${t("Terkunci")}">${icon("i-lock")}<span class="sr-only">${t("Terkunci")}</span></b>`
          : i.badge !== undefined ? `<b class="badge${i.warn ? "" : " badge--n"} fade" data-badge="${i.badge}"${(i.warn || i.hideZero) && !i.n ? " hidden" : ""}>${i.n}</b>`
          : i.chip ? `<b class="chip ${i.chipOk ? "chip--ok" : ""} fade">${i.chip}</b>`
          : i.dot ? `<i class="ndot ndot--${i.dot}" title="${esc(i.dotLabel)}"><span class="sr-only">${esc(i.dotLabel)}</span></i>`
          : i.ext ? `<span class="fade ext">${icon("i-ext")}</span>` : "";
        const href = i.ext && !i.lock ? i.ext : `#${i.lockTo || i.id}`;
        const ext = i.ext && !i.lock ? ` target="_blank" rel="noopener"` : "";
        return `<a class="nav-i${i.lock ? " is-locked" : ""}" href="${href}"${ext} data-page="${i.ext ? "" : i.id}" title="${esc(t(i.label))}">${icon(i.ic, "ic")}<span class="fade">${esc(t(i.label))}</span>${tail}</a>`;
      }).join("");
      const lab = `<span>${esc(t(g.g))}</span>${g.live ? '<i class="live" aria-hidden="true"></i>' : ""}`;
      if (g.fold) return `<details class="navgrp" ${fold ? "" : "open"}><summary class="side__label fade">${lab}${icon("i-down")}</summary><div class="nav" style="margin-top:0">${items}</div></details>`;
      return `<div class="side__label fade${gi === 0 ? " first" : ""}">${lab}</div><div class="nav" style="margin-top:0">${items}</div>`;
    }).join("");
    const det = $("#nav details");
    if (det) det.addEventListener("toggle", () => sessionStorage.setItem("ag-fold", det.open ? "open" : "closed"));
    markActive();
  }
  function updateBadges(groups) {
    groups.forEach((g) => g.items.forEach((i) => {
      if (i.badge === undefined) return;
      const b = $(`[data-badge="${i.badge}"]`);
      if (b) { b.textContent = i.n; b.hidden = !!(i.warn || i.hideZero) && !i.n; }
    }));
  }
  const markActive = () => $$("#nav [data-page]").forEach((a) => {
    const on = a.dataset.page && a.dataset.page === current;
    a.classList.toggle("is-active", !!on);
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });

  /* ── Pemilih event (organizer) ── */
  const curEvent = () => { const o = org(); return o.events.find((e) => e.id === S.ev) || o.events[0] || null; };
  const setEv = (id) => { if (S.dirty) { unsavedPrompt(() => setEv(id)); return; } S.ev = id; sessionStorage.setItem("ag-ev", id); renderWs(); refresh(true); };
  const evStatus = (e) => {
    const now = Date.now(), s = Date.parse(e.start + ":00+07:00"), en = Date.parse(e.end + ":00+07:00");
    if (e.suspended) return ["Ditangguhkan", "chip--bad"];
    if (!e.published) return ["Draf", "chip--mute"];
    if (now >= s && now <= en) return ["Berlangsung", "chip--ok"];
    if (now > en) return ["Selesai", "chip--mute"];
    return ["Terbit", ""];
  };
  const dFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const evDate = (e) => dFmt.format(new Date(e.start + ":00+07:00"));
  function renderWs() {
    const slot = $("#wsSlot");
    if (S.session.role !== "ORGANIZER") { slot.innerHTML = ""; return; }
    const ev = curEvent();
    slot.innerHTML = `<button class="ws fade" id="wsBtn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="evPop">` +
      `<span class="ws__tile">${icon("i-cal", "ic")}</span><span class="ws__text"><b>${ev ? esc(ev.name) : "Belum ada event"}</b><span>${ev ? `<i class="dot ${evStatus(ev)[0] === "Berlangsung" ? "dot--ok" : evStatus(ev)[0] === "Draf" ? "dot--warn" : ""}" style="margin:0"></i>${evStatus(ev)[0]} · ${evDate(ev)}` : "Buat event pertama Anda"}</span></span>${icon("i-down", "ic")}</button>`;
    $("#wsBtn").addEventListener("click", (e) => { e.stopPropagation(); togglePop($("#evPop"), $("#wsBtn"), evPopHtml()); });
  }
  const evPopHtml = () => {
    const o = org(), cur = curEvent();
    return `<h5>Event aktif</h5>` + (o.events.length ? o.events.map((e) => `<button class="opt" type="button" role="menuitemradio" aria-checked="${cur && e.id === cur.id}" data-ev="${e.id}"><span class="tile">${icon("i-cal")}</span><span>${esc(e.name)}<small>${evStatus(e)[0]} · ${evDate(e)}</small></span>${icon("i-check", "ic ck")}</button>`).join("") : `<p class="hint" style="padding:6px 10px">Belum ada event.</p>`) +
      `<div class="sep"></div><button class="opt" type="button" data-new-ev><span class="tile">${icon("i-plus")}</span><span>Buat event baru</span></button>`;
  };
  let openPop = null;
  function togglePop(pop, anchor, html) {
    if (openPop === pop) { closePop(); return; }
    closePop();
    pop.innerHTML = html;
    const r = anchor.getBoundingClientRect();
    pop.style.left = `${Math.min(r.left, innerWidth - 300)}px`;
    pop.style.top = `${r.bottom + 8}px`;
    pop.style.minWidth = `${Math.max(260, r.width)}px`;
    pop.classList.add("is-open");
    anchor.setAttribute("aria-expanded", "true");
    openPop = pop; pop._anchor = anchor;
    const first = $("button, a", pop); if (first) first.focus();
  }
  function closePop() {
    if (!openPop) return;
    openPop.classList.remove("is-open");
    if (openPop._anchor) openPop._anchor.setAttribute("aria-expanded", "false");
    openPop = null;
  }
  document.addEventListener("click", (e) => {
    if (openPop && !openPop.contains(e.target)) closePop();
  });
  $("#evPop").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    closePop();
    if (b.dataset.ev) { setEv(b.dataset.ev); toast(`Event aktif: ${curEvent().name}`, "info"); }
    else if (b.hasAttribute("data-new-ev")) go("events/new");
  });

  /* ── Router ── */
  const ROUTES = {
    SUPERADMIN: {
      overview: ["Menu", "Overview & KPI"], pricing: ["Menu", "Kelola Harga & Paket"], addons: ["Menu", "Modul & Add-on"], announcements: ["Menu", "Pengumuman Platform"],
      tenants: ["Organizer", "Direktori Tenant"], "all-events": ["Organizer", "Direktori Event"], transactions: ["Transaction", "Antrean Mutasi"],
      staff: ["Keamanan & Audit", "Tim & Akses Internal"], audit: ["Keamanan & Audit", "Log Audit Platform"], "system-health": ["Keamanan & Audit", "Status & Kendala Sistem"],
      "platform-settings": ["Pengaturan", "Platform & Pembayaran"], smtp: ["Pengaturan", "Pengaturan SMTP"],
    },
    ORGANIZER: {
      events: ["Kelola Event", "Event Saya"], "form-builder": ["Kelola Event", "Form Builder"], attendees: ["Kelola Event", "Peserta"],
      scanner: ["Kelola Event", "Scanner"], games: ["Kelola Event", "Games & Interaksi"], radar: ["Operasional Lapangan", "Radar Gerbang"],
    },
  };
  const HOME = { SUPERADMIN: "overview", ORGANIZER: "events" };
  const views = {};
  let current = null, lastRaw = null;
  const visited = new Set();
  const app = $("#app");
  const isMobile = () => matchMedia("(max-width: 960px)").matches;
  const setDrawer = (open) => { app.toggleAttribute("data-drawer", open); $("#menuBtn").setAttribute("aria-expanded", String(open)); };
  const go = (raw) => { if (location.hash.slice(1) === raw) { lastRaw = null; route(); } else location.hash = raw; };
  const crumb = (g, title) => { $("#crGroup").textContent = t(g); $("#crTitle").textContent = title; document.title = `${title} — Tiketo CMS`; };
  const viewEl = (slug) => {
    let el = $("#v-" + slug);
    if (!el) { el = document.createElement("div"); el.className = "view"; el.id = "v-" + slug; el.hidden = true; $("#scroll").appendChild(el); }
    return el;
  };
  const skeleton = () => `<div class="skel" aria-hidden="true"><i style="width:38%;height:26px"></i><i style="width:56%;height:14px;margin-top:10px"></i><div class="skel__card"><i></i><i></i><i></i><i style="width:70%"></i></div><div class="skel__card"><i></i><i style="width:84%"></i><i style="width:60%"></i></div></div><span class="sr-only" role="status">Memuat halaman…</span>`;

  const refresh = (structural) => {
    if (!S.session) return;
    renderNav(structural === true);
    if (S.session.role === "ORGANIZER") syncTenantStore();
    renderAnnBar();
    const v = views[current];
    if (!v) return;
    const el = viewEl(current);
    v.update ? v.update(el, false, S.params) : v.draw(el, false, S.params);
    syncSegs(el);
  };
  const setDirty = (d) => { S.dirty = d; };
  function unsavedPrompt(proceed) {
    const d = S.dirty;
    modal({
      title: "Ada perubahan yang belum disimpan", submit: "Simpan & lanjutkan", cancel: "Tetap di sini",
      body: `<div class="confirm">${icon("i-alert", "ic")}<div><p>${esc(d.msg || "Perubahan di halaman ini akan hilang kalau Anda pindah sekarang.")}</p></div></div>`,
      extra: { label: "Buang perubahan", onClick: () => { if (d.discard) d.discard(); S.dirty = null; setTimeout(proceed, 0); } },
      onSubmit() { const r = d.save ? d.save() : true; if (typeof r === "string") return r; S.dirty = null; setTimeout(proceed, 0); },
    });
  }
  addEventListener("beforeunload", (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });

  function route() {
    if (!S.session) return;
    const raw = location.hash.slice(1);
    const [slug, ...params] = raw.split("/");
    const R = ROUTES[S.session.role];
    if (!R[slug] || !views[slug]) { if (slug === HOME[S.session.role]) { $("#scroll").innerHTML = `<div class="emptyst emptyst--lg">${icon("i-alert", "ic")}<b>Halaman gagal dimuat</b><span>File cms-organizer.js tidak ditemukan. Pastikan file itu ada di folder yang sama.</span></div>`; return; } history.replaceState(null, "", "#" + HOME[S.session.role]); lastRaw = null; route(); return; }
    if (raw === lastRaw) return;
    if (S.dirty && lastRaw !== null) { const target = raw; history.replaceState(null, "", "#" + lastRaw); unsavedPrompt(() => go(target)); return; }
    lastRaw = raw; current = slug; S.params = params;
    closePop();
    $$(".view").forEach((v) => { v.hidden = v.id !== "v-" + slug; });
    const el = viewEl(slug);
    el.hidden = false;
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
    crumb(R[slug][0], t(R[slug][1]));
    markActive();
    $("#scroll").scrollTo({ top: 0, behavior: "instant" });
    if (isMobile()) setDrawer(false);
    const v = views[slug];
    const paint = () => { if (current !== slug) return; if (v.mount) { v.mount(el, params); v.update(el, true, params); } else v.draw(el, true, params); syncSegs(el); };
    if (!visited.has(slug) && !reduce) { visited.add(slug); el.innerHTML = skeleton(); setTimeout(paint, 260); }
    else { visited.add(slug); paint(); }
  }

  /* ── Hitung naik angka ── */
  const countUp = (root) => {
    $$("[data-to]", root).forEach((n) => {
      const to = Number(n.dataset.to), f = n.dataset.f;
      const show = (v) => { n.textContent = f === "rp" ? rp(v) : f === "pct" ? v + "%" : fmt.format(v); };
      if (reduce) return show(to);
      const t0 = performance.now();
      const step = (tt) => { const k = Math.min(1, (tt - t0) / 1000); show(Math.round(to * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };

  /* ═════════ OVERVIEW ═════════ */
  views.overview = {
    draw(el, anim) {
      el.classList.toggle("no-anim", !anim);
      const nOn = S.tenants.filter((x) => x.on).length;
      const inn = S.tickets.filter((x) => x.in).length;
      const rate = Math.round((inn / S.tickets.length) * 100);
      const pend = pendingN();
      const kpi = (ic, l, val, chip, note, cls = "") => `<div class="kpi"><div class="kpi__l">${icon(ic)}${l}</div><div class="kpi__v num">${val}</div><div class="kpi__d"><span class="chip ${cls}">${chip}</span><span>${note}</span></div></div>`;
      const num = (n, f = "int") => `<span data-to="${n}" data-f="${f}">${f === "rp" ? rp(n) : f === "pct" ? n + "%" : fmt.format(n)}</span>`;
      const tierCol = { starter: "#7c83a6", pro: "#5405f3", enterprise: "#08143e" };
      const tierNm = { starter: "STARTER TIER", pro: "PRO ORGANIZER", enterprise: "ENTERPRISE CUSTOM" };
      const total = S.tenants.length;
      const tiers = S.plans.map((p) => {
        const n = S.tenants.filter((x) => x.plan === p.tier).length;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return `<div class="tierrow"><div class="tierrow__h" style="--c:${tierCol[p.id] || "#5405f3"}"><i></i>${esc(tierNm[p.id] || p.name.toUpperCase())} (${shortRp(p.price)}${p.id === "enterprise" ? "+" : ""})<span>${n ? `${n} Tenant (${pct}%)` : "Dalam Penjajakan (0)"}</span></div>` +
          `<div class="meter" style="--c:${tierCol[p.id] || "#5405f3"}"><i style="--w:${pct}%"></i></div><p>Kuota maks ${fmt.format(p.cap)} peserta/event · ${p.events >= 999 ? "event tidak terbatas" : p.events + " event"}. ${esc(p.feats[0])}.</p></div>`;
      }).join("");
      const mods = S.modules.filter((m) => m.game).map((m) => `<article><div class="mini__h"><b>${esc(m.short)}</b><span class="chip ${m.price == null ? "chip--warn" : m.on ? "chip--ok" : "chip--mute"}">${m.price == null ? "Belum dibuka" : m.on ? "Aktif" : "Nonaktif"}</span></div><small>${esc(m.sub)} · ${m.events} event</small><div class="mini__p"><span>Tarif sewa</span><b class="${m.price == null ? "muted" : "mono"}">${rp(m.price)}</b></div></article>`).join("");
      const acts = S.audit.slice(0, 4).map((a, i) => `<li class="${a.role === "ORGANIZER" ? "org" : ""}" style="animation-delay:${i * 50}ms"><span class="pt"><i></i></span><div><div class="row"><span class="act-name">${esc(a.action)}</span>${roleChip(a.role)}</div><p>${esc(a.detail)}</p></div><time datetime="${a.t}" title="${when(a.t)} WIB">${rel(a.t)}</time></li>`).join("");
      const q = (r, tt, s, c = "") => `<a class="card qlink" href="#${r}"><div><b>${tt}</b><span class="s ${c}">${s}</span></div>${icon("i-arrow", "ic")}</a>`;
      el.innerHTML = `<div class="stack">` +
        `<section class="card kpis rise" style="--n:0" aria-label="Ringkasan KPI">` +
        kpi("i-trend", "Gross Platform GMV", num(gmv(), "rp"), "+24.8% MoM", `${S.tx.length} mutasi terdaftar`, "chip--ok") +
        kpi("i-building", "Penyelenggara / Tenant", `${num(total)} <small>Organisasi</small>`, `${Math.round((nOn / total) * 100)}% Aktif`, "Enterprise nodes") +
        kpi("i-users", "Delegasi &amp; Peserta", `${num(S.tickets.length)} <small>Tiket Terbit</small>`, "HMAC-SHA256", "Signed barcode") +
        kpi("i-pulse", "Tingkat Check-in Peserta", num(rate, "pct"), `${inn} dari ${S.tickets.length} Hadir`, "Gerbang Aktif", "chip--ok") +
        `</section>` +
        `<div class="qlinks rise" style="--n:1">` +
        q("transactions", "Antrean Mutasi", pend ? `${pend} Menunggu` : "Tidak ada antrean", pend ? "warn" : "ok") +
        q("tenants", "Direktori Tenant", `${total} Penyelenggara / Tenant`) +
        q("smtp", "Pengaturan SMTP", S.smtp.active ? "Pengiriman aktif" : "Belum dikonfigurasi", S.smtp.active ? "ok" : "warn") +
        q("system-health", "Status &amp; Kendala Sistem", "99.98% SLA Active", "ok") + `</div>` +
        `<div class="cols rise" style="--n:2">` +
        `<section class="card pad"><div class="pad__h"><div><h3>Distribusi paket berlangganan</h3><p>Komposisi tier tenant aktif di platform</p></div><span class="chip">${total} TENANT TERDAFTAR</span></div><div class="tiers">${tiers}</div></section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Adopsi modul gamifikasi panggung</h3><p>Statistik modul interaktif yang disewa tenant</p></div><a class="linkbtn" href="#addons">Modul &amp; Add-on ${icon("i-arrow", "ic")}</a></div><div class="mini">${mods}</div></section></div>` +
        `<section class="card pad rise" style="--n:3"><div class="pad__h"><div><h3>Aktivitas terkini platform</h3><p>Aksi administratif dan check-in terbaru</p></div><a class="linkbtn" href="#audit">Buka log audit lengkap ${icon("i-arrow", "ic")}</a></div><ul class="tl">${acts}</ul></section>` +
        `</div>`;
      if (anim) countUp(el);
    },
  };

  /* ═════════ HARGA & PAKET ═════════ */
  const ENT_LABEL = [
    ["canCustomForm", "Form Builder kustom", "Organizer bisa menyusun formulir pendaftaran sendiri"],
    ["canScanQR", "Scanner QR gerbang", "Aplikasi scanner PWA untuk petugas"],
    ["canFaceCheckin", "Face Check-In", "Check-in dengan pengenalan wajah"],
    ["canExportExcel", "Ekspor Excel", "Unduh data peserta ke .xlsx"],
  ];
  const entTags = (ent) => ENT_LABEL.map(([k, l]) => `<span class="tag${ent[k] ? "" : " off"}">${ent[k] ? icon("i-check") : icon("i-x")}${l.split(" ")[0] === "Form" ? "FORM" : l.split(" ")[0] === "Scanner" ? "SCAN QR" : l.split(" ")[0] === "Face" ? "FACE" : "EXCEL"}</span>`).join("");
  function planModal(p) {
    const isNew = !p;
    const e = isNew ? ENT(true, true, false, true) : p.ent;
    modal({
      title: isNew ? "Tambah paket baru" : `Edit ${p.name}`,
      submit: isNew ? "Buat paket" : "Simpan perubahan", wide: true,
      body: `<div class="split2"><div class="stack-s">` + (isNew ? `<div class="field"><label for="f-tier">Kode tier</label><input class="in" id="f-tier" name="tier" required maxlength="20" placeholder="Contoh: ENTERPRISE PLUS" style="text-transform:uppercase"></div>` : "") +
        `<div class="field"><label for="f-name">Nama paket</label><input class="in" id="f-name" name="name" required maxlength="40" value="${isNew ? "" : esc(p.name)}" placeholder="Contoh: Paket Business"></div>` +
        `<div class="two"><div class="field"><label for="f-price">Harga (Rp)</label><input class="in" id="f-price" name="price" type="number" min="0" step="1000" required value="${isNew ? "" : p.price}"></div>` +
        `<div class="field"><label for="f-cap">Maks. peserta / event</label><input class="in" id="f-cap" name="cap" type="number" min="1" required value="${isNew ? "" : p.cap}"></div></div>` +
        `<div class="field"><label for="f-ev">Maks. jumlah event</label><input class="in" id="f-ev" name="events" type="number" min="1" required value="${isNew ? "" : p.events}"><span class="hint">Isi 999 untuk event tidak terbatas.</span></div>` +
        `<div class="field"><label for="f-desc">Deskripsi</label><textarea class="in" id="f-desc" name="desc" required maxlength="200">${isNew ? "" : esc(p.desc)}</textarea></div></div>` +
        `<div class="stack-s"><div class="sec">Hak akses fitur (entitlement)</div><div>${ENT_LABEL.map(([k, l, s]) => swHtml(k, e[k], l, s)).join("")}</div>` +
        `<div class="field"><label for="f-feats">Fitur yang tampil di landing (satu per baris)</label><textarea class="in" id="f-feats" name="feats" required>${isNew ? "" : esc(p.feats.join("\n"))}</textarea></div>` +
        swHtml("on", isNew ? true : p.on, "Paket aktif", "Paket nonaktif tidak tampil di landing page") + `</div></div>`,
      onSubmit(fd, form) {
        const price = Number(fd.get("price")), cap = Number(fd.get("cap")), events = Number(fd.get("events"));
        const feats = String(fd.get("feats")).split("\n").map((s) => s.trim()).filter(Boolean);
        if (!(price >= 0) || cap < 1 || events < 1) return "Periksa angka harga, kapasitas, dan jumlah event.";
        if (!feats.length) return "Isi minimal satu fitur.";
        const ent = Object.fromEntries(ENT_LABEL.map(([k]) => [k, swVal(form, k)]));
        if (isNew) {
          const tier = String(fd.get("tier")).trim().toUpperCase();
          const id = tier.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          if (S.plans.some((x) => x.id === id)) return "Kode tier itu sudah dipakai. Pakai kode lain.";
          S.plans.push({ id, tier, name: String(fd.get("name")).trim(), price, cap, events, desc: String(fd.get("desc")).trim(), feats, ent, on: swVal(form, "on") });
          addAudit("UPDATE_PRICING_CATALOG", `Plan: ${id}`, `Paket baru ${tier} ditambahkan dengan harga ${rp(price)}`);
          toast(`Paket ${tier} dibuat`);
        } else {
          const old = { price: p.price, cap: p.cap };
          Object.assign(p, { name: String(fd.get("name")).trim(), price, cap, events, desc: String(fd.get("desc")).trim(), feats, ent, on: swVal(form, "on") });
          addAudit("UPDATE_PRICING_CATALOG", `Plan: ${p.id}`, `Pembaruan paket ${p.tier}: harga ${rp(old.price)} menjadi ${rp(price)}, kapasitas ${fmt.format(old.cap)} menjadi ${fmt.format(cap)} peserta`);
          toast(`${p.name} diperbarui`);
        }
        refresh();
      },
    });
  }
  function rateModal(m) {
    modal({
      title: `${m.price == null ? "Atur" : "Ubah"} tarif ${m.name}`, submit: "Simpan tarif",
      body: `<div class="field"><label for="f-rate">Tarif sewa / event (Rp)</label><input class="in" id="f-rate" name="rate" type="number" min="0" step="10000" required value="${m.price ?? ""}" placeholder="Contoh: 1500000"></div><p class="hint">Tarif baru berlaku untuk pembelian add-on setelah perubahan. Organizer baru bisa membeli add-on setelah tarifnya diatur.</p>`,
      onSubmit(fd) {
        const v = Number(fd.get("rate"));
        if (!(v >= 0)) return "Masukkan tarif yang valid.";
        addAudit("UPDATE_PRICING_CATALOG", `Addon: ${m.id}`, `Tarif sewa ${m.name} diubah dari ${rp(m.price)} menjadi ${rp(v)}`);
        m.price = v; toast(`Tarif ${m.short} diperbarui`); refresh();
      },
    });
  }
  views.pricing = {
    draw(el) {
      const tiers = S.plans.map((p) => {
        const used = S.tenants.filter((x) => x.plan === p.tier).length;
        return `<article class="card tier${p.on ? "" : " is-off"}"><div class="tier__top"><span class="chip chip--mute mono">TIER: ${esc(p.tier)}</span><span class="chip ${p.on ? "chip--ok" : "chip--mute"}">${p.on ? "AKTIF" : "NONAKTIF"}</span></div>` +
        `<div><h3>${esc(p.name)}</h3><div class="price">${rp(p.price)}</div></div><p>${esc(p.desc)}</p>` +
        `<dl class="kv"><div><dt>Maks. kapasitas</dt><dd>${fmt.format(p.cap)} peserta / event</dd></div><div><dt>Maks. jumlah event</dt><dd>${p.events >= 999 ? "Tidak terbatas" : p.events + " event"}</dd></div><div><dt>Dipakai</dt><dd>${used} tenant</dd></div></dl>` +
        `<div class="sec">Hak akses fitur</div><div class="tags tags--row">${entTags(p.ent)}</div>` +
        `<div class="sec">Fitur di landing</div><ul class="ticks2">${p.feats.map((f) => `<li>${icon("i-check", "ic")}<span>${esc(f)}</span></li>`).join("")}</ul>` +
        `<div class="tier__f"><button class="btn btn--line" type="button" data-edit="${p.id}">${icon("i-sliders")}Edit paket</button><button class="icon-btn" type="button" data-del="${p.id}" aria-label="Hapus atau nonaktifkan ${esc(p.name)}" title="Hapus / nonaktifkan">${icon("i-trash", "ic")}</button></div></article>`;
      }).join("");
      const mods = S.modules.map((m) => `<article class="card mcard${m.on ? "" : " is-off"}"><div class="mcard__h"><span class="chip chip--mute mono">${m.id}</span><span class="chip ${m.price == null ? "chip--warn" : m.on ? "chip--ok" : "chip--mute"}">${m.price == null ? "Tarif belum diatur" : m.on ? "Tersedia" : "Nonaktif"}</span></div>` +
        `<h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p><div class="mcard__f"><div><span class="lbl">Tarif sewa / event</span><span class="val ${m.price == null ? "is-empty" : "mono"}">${rp(m.price)}</span></div><button class="btn ${m.price == null ? "btn--primary" : "btn--line"} btn--sm" style="margin-left:auto" type="button" data-rate="${m.id}">${m.price == null ? "Atur tarif" : "Ubah tarif"}</button></div></article>`).join("");
      el.innerHTML = head("Katalog tarif paket berlangganan", "Konfigurasi harga paket tier, batas kuota peserta, dan hak akses fitur publik.",
        `<span class="chip chip--ok">${icon("i-check")}Tersinkron dengan landing</span><button class="icon-btn" type="button" id="pxRefresh" aria-label="Segarkan">${icon("i-refresh", "ic")}</button><button class="btn btn--primary" type="button" id="pxNew">${icon("i-plus")}Tambah paket baru</button>`) +
        `<div class="stack"><div class="sech"><h3>Paket langganan tenant</h3><span>Total ${S.plans.length} paket terdaftar</span></div><div class="tiergrid">${tiers}</div>` +
        `<div class="sech" style="margin-top:14px"><h3>Tarif sewa modul &amp; add-on</h3><span>Total ${S.modules.length} add-on</span></div><div class="modgrid">${mods}</div></div>`;
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.id === "pxNew") planModal(null);
        else if (b.id === "pxRefresh") toast("Katalog diperbarui dari server", "info");
        else if (b.dataset.edit) planModal(S.plans.find((p) => p.id === b.dataset.edit));
        else if (b.dataset.rate) rateModal(S.modules.find((m) => m.id === b.dataset.rate));
        else if (b.dataset.del) {
          const p = S.plans.find((x) => x.id === b.dataset.del);
          const used = S.tenants.filter((x) => x.plan === p.tier).length;
          if (used) {
            if (!p.on) { toast(`${p.name} sudah nonaktif dan masih dipakai ${used} tenant.`, "warning"); return; }
            confirmDlg({ title: "Paket masih dipakai", submit: "Nonaktifkan paket", tone: "danger",
              body: `<p><b>${esc(p.name)}</b> dipakai ${used} tenant, jadi tidak bisa dihapus. Nonaktifkan saja: paket hilang dari landing page, tenant yang sudah berlangganan tidak terpengaruh.</p>`,
              onOk() { p.on = false; addAudit("UPDATE_PRICING_CATALOG", `Plan: ${p.id}`, `Paket ${p.tier} dinonaktifkan (masih dipakai ${used} tenant)`); toast(`${p.name} dinonaktifkan`); refresh(); } });
            return;
          }
          confirmDlg({ title: "Hapus paket?", submit: "Hapus paket", body: `<p>Paket <b>${esc(p.name)}</b> akan dihapus dari katalog dan landing page. Tindakan ini tidak bisa dibatalkan.</p>`,
            onOk() { S.plans = S.plans.filter((x) => x !== p); addAudit("UPDATE_PRICING_CATALOG", `Plan: ${p.id}`, `Paket ${p.tier} dihapus dari katalog`); toast(`${p.name} dihapus`); refresh(); } });
        }
      };
    },
  };

  /* ═════════ MODUL & ADD-ON ═════════ */
  views.addons = {
    draw(el) {
      el.innerHTML = head("Katalog modul gamifikasi &amp; add-on", "Atur tarif dan ketersediaan add-on yang bisa dibeli organizer dari CMS mereka.") +
        `<div class="modgrid">` + S.modules.map((m) => `<article class="card mcard${m.on ? "" : " is-off"}"><div class="mcard__h"><span class="chip chip--mute">${esc(m.cat)}</span><span class="chip chip--mute mono">${m.id}</span><span class="chip ${m.on ? "chip--ok" : "chip--mute"}" style="margin-left:auto">${m.on ? "AKTIF" : "NONAKTIF"}</span></div>` +
          `<h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p><div class="mcard__f"><div><span class="lbl">Biaya lisensi / event</span><span class="val ${m.price == null ? "is-empty" : "mono"}">${rp(m.price)}</span></div><span class="ev">${m.on ? m.events : 0} Event Aktif</span>` +
          `<button class="btn btn--line btn--sm" type="button" data-rate="${m.id}">${m.price == null ? "Atur tarif" : "Ubah tarif"}</button>` +
          `<button class="btn ${m.on ? "btn--line" : "btn--primary"} btn--sm" type="button" data-tg="${m.id}">${m.on ? "Nonaktifkan" : "Aktifkan"}</button></div></article>`).join("") + `</div>`;
      el.onclick = (e) => {
        const r = e.target.closest("[data-rate]");
        if (r) { rateModal(S.modules.find((m) => m.id === r.dataset.rate)); return; }
        const b = e.target.closest("[data-tg]");
        if (!b) return;
        const m = S.modules.find((x) => x.id === b.dataset.tg);
        const flip = () => { m.on = !m.on; addAudit("UPDATE_PRICING_CATALOG", `Addon: ${m.id}`, `${m.name} ${m.on ? "diaktifkan" : "dinonaktifkan"} untuk seluruh tenant`); toast(`${m.name} ${m.on ? "diaktifkan" : "dinonaktifkan"}`); refresh(); };
        if (m.on) confirmDlg({ title: `Nonaktifkan ${m.name}?`, submit: "Nonaktifkan", body: `<p>${m.events} event aktif akan kehilangan akses ke modul ini sampai Anda mengaktifkannya lagi.</p>`, onOk: flip });
        else flip();
      };
    },
  };

  /* ═════════ SMTP & EMAIL ═════════ */
  views.smtp = {
    draw(el) {
      const c = S.smtp;
      const st = c.active ? `<span class="chip chip--ok">${icon("i-check")}AKTIF</span>` : `<span class="chip chip--warn">BELUM AKTIF</span>`;
      el.innerHTML = head("Konfigurasi SMTP &amp; email", "Server pengirim untuk e-tiket, email verifikasi akun, dan notifikasi sistem.", st) +
        `<div class="smtpgrid"><form class="card pad stack-s" id="smForm" novalidate>` +
        `<div class="pad__h" style="margin-bottom:4px"><div><h3>Metode pengiriman</h3><p>Pilih SMTP biasa atau relay lewat API key penyedia email.</p></div></div>` +
        segHtml("smMode", "Metode pengiriman", [["smtp", "Server SMTP"], ["api", "API key relay"]], c.mode) +
        `<div class="smtp-smtp" ${c.mode === "api" ? "hidden" : ""}><div class="two3"><div class="field"><label for="smHost">Host SMTP</label><input class="in" id="smHost" name="host" value="${esc(c.host)}" placeholder="smtp.mailgun.org" autocomplete="off"></div>` +
        `<div class="field"><label for="smPort">Port</label><input class="in" id="smPort" name="port" type="number" min="1" max="65535" value="${c.port}"></div>` +
        `<div class="field"><label for="smSec">Enkripsi</label><select class="in" id="smSec" name="sec">${["TLS", "SSL", "Tanpa enkripsi"].map((x) => `<option${x === c.sec ? " selected" : ""}>${x}</option>`).join("")}</select></div></div>` +
        `<div class="two"><div class="field"><label for="smUser">Username</label><input class="in" id="smUser" name="user" value="${esc(c.user)}" autocomplete="off"></div>` +
        `<div class="field"><label for="smPass">Password SMTP</label><div class="pw"><input class="in" id="smPass" name="pass" type="password" value="${esc(c.pass)}" autocomplete="new-password"><button class="icon-btn" type="button" data-eye="smPass" aria-label="Tampilkan password" aria-pressed="false">${icon("i-eye", "ic")}</button></div></div></div></div>` +
        `<div class="smtp-api" ${c.mode === "api" ? "" : "hidden"}><div class="field"><label for="smKey">API key relay</label><div class="pw"><input class="in" id="smKey" name="apiKey" type="password" value="${esc(c.apiKey)}" placeholder="Tempel API key dari penyedia email" autocomplete="off"><button class="icon-btn" type="button" data-eye="smKey" aria-label="Tampilkan API key" aria-pressed="false">${icon("i-eye", "ic")}</button></div><span class="hint">Disimpan terenkripsi di server; hanya 4 karakter terakhir yang ditampilkan setelah disimpan.</span></div></div>` +
        `<div class="sec" style="margin-top:6px">Identitas pengirim</div>` +
        `<div class="two"><div class="field"><label for="smFromN">Nama pengirim</label><input class="in" id="smFromN" name="fromName" value="${esc(c.fromName)}" required></div>` +
        `<div class="field"><label for="smFrom">Email pengirim</label><input class="in" id="smFrom" name="fromEmail" type="email" value="${esc(c.fromEmail)}" placeholder="tiket@domain-anda.id" required></div></div>` +
        `<div class="field"><label for="smReply">Reply-to (opsional)</label><input class="in" id="smReply" name="replyTo" type="email" value="${esc(c.replyTo)}" placeholder="support@platform.id"></div>` +
        `<p class="err" id="smErr" role="alert"></p><div class="formbar"><button class="btn btn--primary" type="submit">${icon("i-check")}Simpan konfigurasi</button></div></form>` +
        `<aside class="stack-s"><section class="card pad"><div class="pad__h"><div><h3>Status pengiriman</h3><p>${c.active ? `Aktif sejak uji kirim ${when(c.testedAt)} WIB.` : "Simpan konfigurasi, lalu kirim email uji untuk mengaktifkan."}</p></div>${st}</div>` +
        `<ol class="steps"><li class="${c.host || c.apiKey ? "done" : ""}">${icon("i-check")}<span>Isi kredensial server</span></li><li class="${c.saved ? "done" : ""}">${icon("i-check")}<span>Simpan konfigurasi</span></li><li class="${c.active ? "done" : ""}">${icon("i-check")}<span>Kirim email uji</span></li></ol>` +
        `<form class="testrow" id="smTest" novalidate><label class="sr-only" for="smTo">Kirim email uji ke</label><input class="in" id="smTo" type="email" placeholder="email.anda@domain.id" required><button class="btn btn--line" type="submit"${c.saved ? "" : " disabled"}>${icon("i-mail")}Kirim uji</button></form>${c.saved ? "" : `<p class="hint">Tombol uji aktif setelah konfigurasi disimpan.</p>`}</section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Email yang memakai server ini</h3></div></div><ul class="ticks2"><li>${icon("i-check", "ic")}<span>E-tiket QR setelah pendaftaran disetujui</span></li><li>${icon("i-check", "ic")}<span>Verifikasi akun &amp; reset kata sandi organizer</span></li><li>${icon("i-check", "ic")}<span>Notifikasi status transaksi ke tenant</span></li></ul></section></aside></div>`;
      const form = $("#smForm", el);
      $("#smMode", el).addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        c.mode = b.dataset.k;
        $$("#smMode button", el).forEach((x) => x.setAttribute("aria-checked", String(x === b))); moveThumb($("#smMode", el));
        $(".smtp-smtp", el).hidden = c.mode === "api"; $(".smtp-api", el).hidden = c.mode !== "api";
      });
      $$("[data-eye]", el).forEach((b) => b.addEventListener("click", () => { const i = $("#" + b.dataset.eye, el); const on = i.type === "password"; i.type = on ? "text" : "password"; b.setAttribute("aria-pressed", String(on)); b.innerHTML = icon(on ? "i-eye-off" : "i-eye", "ic"); }));
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form), err = $("#smErr", el);
        const need = c.mode === "smtp" ? ["host", "user", "pass"] : ["apiKey"];
        const miss = need.filter((k) => !String(fd.get(k) || "").trim());
        if (miss.length) { err.textContent = c.mode === "smtp" ? "Lengkapi host, username, dan password SMTP." : "Isi API key relay."; $(`[name="${miss[0]}"]`, form).focus(); return; }
        if (!form.checkValidity()) { form.reportValidity(); return; }
        err.textContent = "";
        await btnBusy($("button[type=submit]", form), "Menyimpan…", 500);
        Object.assign(c, Object.fromEntries([...fd.entries()]), { port: Number(fd.get("port") || c.port), saved: true, active: false });
        addAudit("UPDATE_SMTP_CONFIG", "SMTP", `Konfigurasi ${c.mode === "smtp" ? `server ${c.host}:${c.port}` : "API relay"} disimpan, menunggu uji kirim`);
        toast("Konfigurasi tersimpan. Kirim email uji untuk mengaktifkan.", "info"); refresh();
      });
      $("#smTest", el).addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
        await btnBusy($("button", f), "Mengirim…", 900);
        c.active = true; c.testedAt = new Date().toISOString();
        addAudit("UPDATE_SMTP_CONFIG", "SMTP", `Email uji terkirim ke ${$("#smTo", el).value}; pengiriman diaktifkan`);
        toast(`Email uji terkirim ke ${$("#smTo", el).value} (simulasi)`); refresh(true);
      });
    },
  };

  /* ═════════ STATUS & KENDALA SISTEM ═════════ */
  async function runDiag() {
    if (S.running) return;
    S.running = true; S.comps.forEach((c) => (c.checking = false)); redrawHealth();
    for (const c of S.comps) {
      c.checking = true; redrawHealth();
      await sleep(reduce ? 80 : 650);
      c.checking = false;
      c.lat = Math.round(c.lat * (0.88 + Math.random() * 0.26) * 10) / 10;
      redrawHealth();
    }
    S.running = false; S.lastDiag = new Date().toISOString();
    addAudit("JALANKAN_DIAGNOSTIK", "System Health", "Diagnostik sistem dijalankan: 4 dari 4 komponen sehat");
    redrawHealth(); renderNav();
    toast("Diagnostik selesai: 4 dari 4 komponen sehat.");
  }
  const redrawHealth = () => { if (current === "system-health") views["system-health"].draw(viewEl("system-health"), false); };
  views["system-health"] = {
    draw(el, anim) {
      el.classList.toggle("no-anim", !anim);
      const ms = (c) => `${c.lat < 10 ? c.lat.toFixed(1) : Math.round(c.lat)}ms`;
      const comps = S.comps.map((c) => `<article class="card comp"><div class="comp__h"><span class="chip ${c.checking ? "chip--warn" : "chip--ok"}">${c.checking ? "MEMERIKSA…" : "HEALTHY"}</span><span class="tile">${icon(c.ic, "ic")}</span></div><h4>${esc(c.t)}</h4><p>${esc(c.d)}</p>` +
        `<dl><div><dt>Latensi respons</dt><dd class="ok">${ms(c)}</dd></div><div><dt>Kapasitas beban</dt><dd>${esc(c.load)}</dd></div><div><dt>Tingkat error</dt><dd class="mono">${esc(c.err)}</dd></div></dl></article>`).join("");
      const incs = S.incidents.filter((i) => S.f.inc === "all" || i.st === S.f.inc);
      el.innerHTML = head("Status layanan, infrastruktur &amp; kendala sistem", "Seluruh 4 komponen inti (API Gateway, Enkripsi Kriptografis, Radar Gerbang, dan Basis Data) siap melayani transaksi dan check-in serentak.",
        `<button class="btn btn--primary" type="button" id="hxRun"${S.running ? " disabled" : ""}>${icon("i-cpu", S.running ? "ic ic--sm spin" : "ic ic--sm")}${S.running ? "Menjalankan…" : "Jalankan diagnostik"}</button><button class="btn btn--line" type="button" id="hxRefresh">${icon("i-refresh")}Segarkan</button>`) +
        `<div class="stack"><section class="card hero-st"><div><span class="chip chip--ok">TINGKAT KETERSEDIAAN: 99.98% SLA</span><h3>Semua subsistem beroperasi optimal &amp; stabil</h3><p>Seluruh 4 komponen inti siap melayani transaksi dan check-in serentak.${S.lastDiag ? ` Diagnostik terakhir ${when(S.lastDiag)} WIB.` : ""}</p></div><div class="hero-st__r"><span class="muted mono">0 Kendala Aktif</span><b>OPERATIONAL</b></div></section>` +
        `<div class="comps">${comps}</div>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Pelacakan kendala &amp; riwayat pemeliharaan sistem</h3><p>Transparansi pemeliharaan server, mitigasi lonjakan trafik, dan catatan resolusi teknis.</p></div>${segHtml("incSeg", "Filter insiden", [["all", "Semua"], ["RESOLVED", "Terselesaikan"], ["MONITORING", "Pemantauan"], ["INVESTIGATING", "Investigasi"]], S.f.inc)}</div>` +
        (incs.length ? incs.map((i) => `<div class="inc"><div class="row"><span class="chip chip--mute mono">${i.id}</span><span class="chip">${i.sev}</span><span class="chip chip--ok">${i.st}</span></div><h4>${esc(i.t)}</h4><time>${when(i.at)}</time><p>${esc(i.d)}</p></div>`).join("") : `<div class="emptyst">${icon("i-check", "ic")}<b>Tidak ada insiden pada status ini</b><span>Coba filter lain untuk melihat riwayat.</span></div>`) + `</section></div>`;
      syncSegs(el);
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.id === "hxRun") runDiag();
        else if (b.id === "hxRefresh") toast("Status sistem diperbarui", "info");
        else if (b.dataset.k && b.closest("#incSeg")) { S.f.inc = b.dataset.k; views["system-health"].draw(el); }
      };
    },
  };

  /* ═════════ LOG AUDIT ═════════ */
  views.audit = {
    mount(el) {
      el.innerHTML = head("Log audit &amp; aktivitas administratif platform", "Jejak rekam transparan seluruh aksi administratif, verifikasi mutasi bayar, pembaharuan hak akses, dan check-in gerbang.", `<button class="btn btn--line" type="button" id="auRefresh">${icon("i-refresh")}Segarkan log audit</button>`) +
        `<div class="toolbar" id="auBar"></div><div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>Waktu</th><th>Aktor &amp; peran</th><th>Aksi</th><th>Target entitas</th><th>Rincian &amp; keterangan</th><th>Status &amp; IP</th></tr></thead><tbody id="auBody"></tbody></table></div><div class="foot-note"><span id="auCount"></span><span>Waktu relatif · absolut dalam WIB</span></div></div>`;
      $("#auBar", el).innerHTML = segHtml("auSeg", "Filter aktor", [["all", "Semua aktor"], ["SUPERADMIN", "Superadmin"], ["ORGANIZER", "Organizer"]], S.f.audit) + searchHtml("auQ", "Cari aktor, aksi, atau target…");
      $("#auQ", el).value = S.q.audit;
      $("#auQ", el).addEventListener("input", (e) => { S.q.audit = e.target.value; views.audit.update(el, false); });
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.id === "auRefresh") { toast("Log audit diperbarui", "info"); views.audit.update(el); return; }
        if (b.dataset.k && b.closest("#auSeg")) {
          S.f.audit = b.dataset.k;
          $$("#auSeg button", el).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
          moveThumb($("#auSeg", el));
          views.audit.update(el, false);
        }
      };
    },
    update(el) {
      const q = S.q.audit.trim().toLowerCase();
      const rows = S.audit.filter((a) => (S.f.audit === "all" || a.role === S.f.audit) && (!q || [a.actor, a.action, a.target, a.detail].some((s) => s.toLowerCase().includes(q))));
      $("#auBody", el).innerHTML = rows.length ? rows.map((a) => `<tr${a.isNew ? ' class="is-new"' : ""}><td style="white-space:nowrap"><div class="cell2"><b>${rel(a.t)}</b><small class="mono" title="${a.t}">${when(a.t)} WIB</small></div></td>` +
        `<td><div class="cell2"><b>${esc(a.actor)}</b><span>${roleChip(a.role)}</span></div></td><td><span class="act-name">${esc(a.action)}</span></td><td class="mono" style="font-size:0.8125rem">${esc(a.target)}</td>` +
        `<td style="min-width:240px;color:var(--ink-2)">${esc(a.detail)}</td><td><div class="cell2"><span class="chip chip--ok" style="justify-self:start">${a.status}</span><small class="mono">${esc(a.ip)}</small></div></td></tr>`).join("") : `<tr class="empty-row"><td colspan="6">Tidak ada log yang cocok. Ubah filter aktor atau kata kunci.</td></tr>`;
      S.audit.forEach((a) => (a.isNew = false));
      $("#auCount", el).textContent = `${rows.length} dari ${S.audit.length} entri`;
    },
  };

  /* ═════════ DIREKTORI TENANT ═════════ */
  function accessModal(tn) {
    modal({
      title: `Hak akses: ${tn.name}`, submit: "Simpan hak akses", wide: true,
      body: `<p class="hint">Override manual untuk tenant ini. Perubahan langsung berlaku di CMS organizer dan dicatat di log audit.</p><div class="split2"><div class="stack-s">` +
        `<div class="field"><label for="f-plan">Paket aktif</label><select class="in" id="f-plan" name="plan">${S.plans.map((p) => `<option value="${p.tier}"${p.tier === tn.plan ? " selected" : ""}>${esc(p.name)} · ${fmt.format(p.cap)} peserta</option>`).join("")}</select><span class="hint">Mengganti paket juga menyetel ulang kuota event &amp; peserta.</span></div>` +
        `<div class="sec">Hak akses fitur</div><div>${ENT_LABEL.map(([k, l, s]) => swHtml(k, tn.ent[k], l, s)).join("")}</div></div>` +
        `<div class="stack-s"><div class="sec">Add-on aktif</div><div class="checks">${S.modules.map((m) => `<label class="check"><input type="checkbox" name="addon" value="${m.id}"${tn.addons.includes(m.id) ? " checked" : ""}><span><b>${esc(m.short)}</b><small class="mono">${m.id}</small></span></label>`).join("")}</div>` +
        swHtml("on", tn.on, "Akun aktif", "Akun nonaktif tidak bisa masuk dan sesi aktifnya diputus") + `</div></div>`,
      onSubmit(fd, form) {
        const before = tn.on;
        const pl = S.plans.find((p) => p.tier === fd.get("plan"));
        Object.assign(tn, { plan: pl.tier, cap: pl.cap, events: pl.events, ent: Object.fromEntries(ENT_LABEL.map(([k]) => [k, swVal(form, k)])), addons: fd.getAll("addon"), on: swVal(form, "on") });
        addAudit("UPDATE_TENANT_ACCESS", `Tenant: ${tn.name}`, `Paket ${tn.plan}; ${ENT_LABEL.map(([k, l]) => `${l} ${tn.ent[k] ? "aktif" : "nonaktif"}`).join(", ")}; add-on: ${tn.addons.join(", ") || "tidak ada"}${before !== tn.on ? `; akun ${tn.on ? "diaktifkan" : "diblokir"}` : ""}`);
        toast(`Hak akses ${tn.name} diperbarui`); refresh();
      },
    });
  }
  const setTenantOn = (tn, on) => {
    tn.on = on;
    addAudit("UPDATE_TENANT_ACCESS", `Tenant: ${tn.name}`, on ? "Akun tenant diaktifkan kembali" : "Akun tenant diblokir; sesi aktif diputus");
    toast(on ? `${tn.name} diaktifkan` : `${tn.name} diblokir`, on ? "success" : "warning"); refresh();
  };
  const evLabel = (tn) => {
    const evs = orgFor(tn.slug).events;
    const pub = evs.filter((e) => e.published).length;
    return pub ? `${pub} Event Terbit` : evs.length ? `${evs.length} Draf` : "Belum buat event";
  };
  function tenantNewModal() {
    modal({
      title: "Tambah organizer", submit: "Buat akun organizer", wide: true,
      body: `<p class="hint">Untuk organizer yang membayar di luar aplikasi (invoice B2B). Akun langsung aktif tanpa antrean mutasi, dan tercatat di log audit.</p><div class="split2"><div class="stack-s">` +
        `<div class="field"><label for="f-on">Nama organisasi</label><input class="in" id="f-on" name="name" required maxlength="80" placeholder="Contoh: Komunitas Startup Bandung"></div>` +
        `<div class="field"><label for="f-os">Slug halaman publik</label><input class="in mono" id="f-os" name="slug" required maxlength="50" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="komunitas-startup-bandung"><span class="hint">Huruf kecil, angka, dan tanda hubung. Dipakai di /e/slug.</span></div>` +
        `<div class="field"><label for="f-oe">Email admin organizer</label><input class="in" id="f-oe" name="email" type="email" required placeholder="admin@organisasi.id"></div></div>` +
        `<div class="stack-s"><div class="field"><label for="f-op">Paket</label><select class="in" id="f-op" name="plan">${S.plans.filter((p) => p.on).map((p) => `<option value="${p.tier}">${esc(p.name)} · ${rp(p.price)}</option>`).join("")}</select><span class="hint">Kuota dan hak akses fitur mengikuti paket. Bisa diubah lewat Atur akses.</span></div></div></div>`,
      onOpen(form) { const n = $("#f-on", form), sl = $("#f-os", form); n.addEventListener("input", () => { if (!sl.dataset.touched) sl.value = n.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }); sl.addEventListener("input", () => (sl.dataset.touched = "1")); },
      onSubmit(fd) {
        const slug = String(fd.get("slug")).trim(), email = String(fd.get("email")).trim().toLowerCase();
        if (S.tenants.some((x) => x.slug === slug)) return "Slug itu sudah dipakai tenant lain.";
        if (S.tenants.some((x) => x.email === email)) return "Email itu sudah terdaftar sebagai organizer.";
        const pl = S.plans.find((p) => p.tier === fd.get("plan"));
        const tn = { name: String(fd.get("name")).trim(), slug, email, plan: pl.tier, cap: pl.cap, events: pl.events, ent: { ...pl.ent }, addons: [], on: true };
        S.tenants.unshift(tn);
        addAudit("CREATE_TENANT", `Tenant: ${tn.name}`, `Membuat organizer baru ${tn.name} (${email}) dengan paket ${pl.tier}`);
        toast(`${tn.name} dibuat dengan paket ${pl.tier}`); refresh(true);
      },
    });
  }
  function tenantDetail(tn) {
    const evs = orgFor(tn.slug).events, txs = S.tx.filter((x) => x.org === tn.name);
    modal({
      title: tn.name, wide: true, cancel: "", submit: "Tutup",
      extra: { label: "Masuk mode dukungan", onClick: () => { setTimeout(() => startSupport(tn), 0); } },
      body: `<div class="split2"><dl class="kv kv--plain"><div><dt>Slug</dt><dd class="mono">/e/${esc(tn.slug)}</dd></div><div><dt>Email admin</dt><dd>${esc(tn.email)}</dd></div><div><dt>Paket</dt><dd>${planChip(tn.plan)}</dd></div>` +
        `<div><dt>Kuota</dt><dd>${fmt.format(tn.cap)} peserta · ${tn.events >= 999 ? "event tak terbatas" : tn.events + " event"}</dd></div><div><dt>Hak akses</dt><dd><span class="tags">${entTags(tn.ent)}</span></dd></div>` +
        `<div><dt>Add-on</dt><dd>${tn.addons.length ? tn.addons.map((a) => esc((S.modules.find((m) => m.id === a) || { short: a }).short)).join(", ") : "Belum ada"}</dd></div><div><dt>Status akun</dt><dd><span class="chip ${tn.on ? "chip--ok" : "chip--bad"}">${tn.on ? "ACTIVE" : "INACTIVE"}</span></dd></div></dl>` +
        `<div class="stack-s"><div class="sec">Event (${evs.length})</div>${evs.length ? `<ul class="minilist">${evs.map((e) => `<li><span class="cell2"><b>${esc(e.name)}</b><small>${evDate(e)} · ${fmt.format(regOf(tn, e))} / ${fmt.format(e.cap)} peserta</small></span><span class="chip ${EV_CHIP[evState(e)][0]}">${EV_CHIP[evState(e)][1]}</span></li>`).join("")}</ul>` : `<p class="hint">Belum membuat event.</p>`}` +
        `<div class="sec">Transaksi (${txs.length})</div>${txs.length ? `<ul class="minilist">${txs.map((x) => `<li><span class="cell2"><b class="mono">${x.id}</b><small>${esc(x.item)} · ${rp(x.amount)}</small></span>${txChip(x.status)}</li>`).join("")}</ul>` : `<p class="hint">Belum ada transaksi.</p>`}</div></div>`,
    });
  }
  views.tenants = {
    mount(el) {
      el.innerHTML = head("Direktori tenant &amp; penyelenggara acara", "Pantau instansi penyelenggara, atur hak akses fitur, dan blokir akun bila perlu.", searchHtml("teQ", "Cari nama tenant, slug, atau email…") + `<button class="btn btn--primary" type="button" id="teNew">${icon("i-plus")}Tambah organizer</button>`) +
        `<div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>Organisasi &amp; slug</th><th>Paket &amp; kuota</th><th>Hak akses</th><th>Add-on</th><th>Event</th><th>Status akun</th><th class="act">Aksi</th></tr></thead><tbody id="teBody"></tbody></table></div><div class="foot-note"><span id="teCount"></span><span>Status akun: aktifkan / blokir lewat sakelar</span></div></div>`;
      $("#teQ", el).value = S.q.tenants;
      $("#teQ", el).addEventListener("input", (e) => { S.q.tenants = e.target.value; views.tenants.update(el, false); });
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.id === "teNew") { tenantNewModal(); return; }
        const tn = S.tenants.find((x) => x.slug === (b.dataset.acc || b.dataset.pub || b.dataset.on || b.dataset.det));
        if (!tn) return;
        if (b.dataset.det) tenantDetail(tn);
        else if (b.dataset.acc) accessModal(tn);
        else if (b.dataset.pub) toast(`Halaman publik: /e/${tn.slug}`, "info");
        else if (b.dataset.on) {
          if (tn.on) confirmDlg({ title: `Blokir ${tn.name}?`, submit: "Blokir akun", body: `<p>Organizer <b>${esc(tn.email)}</b> langsung keluar dari sesi aktif dan tidak bisa masuk lagi sampai akunnya Anda aktifkan. Event yang sudah terbit tetap bisa diakses peserta.</p>`, onOk: () => setTenantOn(tn, false) });
          else setTenantOn(tn, true);
        }
      };
    },
    update(el) {
      const q = S.q.tenants.trim().toLowerCase();
      const rows = S.tenants.filter((x) => !q || [x.name, x.slug, x.email].some((s) => s.toLowerCase().includes(q)));
      $("#teBody", el).innerHTML = rows.length ? rows.map((x) => `<tr><td><div class="cell2"><b>${esc(x.name)}</b><small class="mono">/e/${esc(x.slug)}</small><small>${esc(x.email)}</small></div></td>` +
        `<td><div class="cell2"><span>${planChip(x.plan)}</span><small>Maks: ${fmt.format(x.cap)} delegasi • ${x.events >= 999 ? "∞" : x.events} event</small></div></td>` +
        `<td><div class="tags">${entTags(x.ent)}</div></td>` +
        `<td>${x.addons.length ? `<div class="tags">${x.addons.map((a) => `<span class="tag tag--b">${esc((S.modules.find((m) => m.id === a) || { short: a }).short)}</span>`).join("")}</div>` : `<span class="muted">Belum ada</span>`}</td>` +
        `<td>${/terbit/i.test(evLabel(x)) ? `<span class="chip chip--ok">${esc(evLabel(x))}</span>` : `<span class="muted">${esc(evLabel(x))}</span>`}</td>` +
        `<td><div class="swcell"><button class="sw" type="button" role="switch" aria-checked="${x.on}" data-on="${x.slug}" aria-label="Status akun ${esc(x.name)}"></button><span class="chip ${x.on ? "chip--ok" : "chip--bad"}">${x.on ? "ACTIVE" : "INACTIVE"}</span></div></td>` +
        `<td class="act"><div class="acts"><button class="btn btn--line btn--sm" type="button" data-det="${x.slug}">Detail</button><button class="btn btn--line btn--sm" type="button" data-acc="${x.slug}">${icon("i-sliders")}Atur akses</button><button class="icon-btn" type="button" data-pub="${x.slug}" aria-label="Halaman publik ${esc(x.name)}" title="Halaman publik">${icon("i-ext", "ic")}</button></div></td></tr>`).join("") : `<tr class="empty-row"><td colspan="7">Tidak ada tenant yang cocok dengan “${esc(S.q.tenants)}”.</td></tr>`;
      $("#teCount", el).textContent = `${rows.length} dari ${S.tenants.length} tenant`;
    },
  };

  /* ═════════ ANTREAN MUTASI ═════════ */
  const applyTx = (tx) => {
    const tn = S.tenants.find((x) => x.name === tx.org);
    if (!tn) return;
    if (tx.type === "ADD-ON") tx.addons.forEach((a) => { if (!tn.addons.includes(a)) tn.addons.push(a); });
    else { const pl = S.plans.find((x) => x.tier === tx.plan); if (pl) Object.assign(tn, { plan: pl.tier, cap: pl.cap, events: pl.events, ent: { ...pl.ent }, on: true }); }
  };
  const verifyTx = (tx) => {
    tx.status = "VERIFIED"; applyTx(tx);
    addAudit("VERIFIKASI_MUTASI", tx.id, `Verifikasi manual bukti transfer ${tx.org} ${rp(tx.amount)} (${tx.item})`);
    toast(`${tx.id} terverifikasi, ${tx.type === "ADD-ON" ? "add-on" : "paket"} tenant aktif`); refresh(true);
  };
  const rejectTx = (tx, why) => {
    tx.status = "REJECTED"; tx.why = why;
    addAudit("TOLAK_MUTASI", tx.id, `Mutasi ${tx.org} ${rp(tx.amount)} ditolak${why ? `: ${why}` : ""}`);
    toast(`${tx.id} ditolak`, "warning"); refresh();
  };
  function proofModal(tx) {
    const pend = tx.status === "PENDING";
    const receipt = tx.proof
      ? `<img class="proof__img" src="${tx.proof}" alt="Bukti transfer yang diunggah ${esc(tx.org)}">`
      : `<div class="slip" aria-label="Pratinjau bukti transfer contoh"><div class="slip__h"><b>Bukti Transfer</b><span class="chip chip--mute">Pratinjau contoh</span></div><dl><div><dt>Tanggal</dt><dd>${when(tx.at)} WIB</dd></div><div><dt>Dari</dt><dd>${esc(tx.org)}</dd></div><div><dt>Ke rekening</dt><dd>${esc(S.platform.banks[0] ? S.platform.banks[0].holder : "-")}</dd></div><div><dt>Berita</dt><dd class="mono">${tx.id}</dd></div></dl><div class="slip__amt">${rp(tx.amount)}</div><p class="hint">Berkas asli dimuat dari server pada CMS produksi.</p></div>`;
    modal({
      title: `Bukti pembayaran ${tx.id}`, wide: true, cancel: pend ? "Tutup" : "", submit: pend ? "Verifikasi & aktifkan" : "Tutup", tone: pend ? "ok" : "primary",
      extra: pend ? { label: "Tolak", onClick: () => { setTimeout(() => rejectModal(tx), 0); } } : null,
      body: `<div class="proof">${receipt}<div class="stack-s"><dl class="kv kv--plain"><div><dt>Organisasi</dt><dd>${esc(tx.org)}</dd></div><div><dt>Email</dt><dd>${esc(tx.email)}</dd></div><div><dt>Jenis</dt><dd>${tx.type}</dd></div><div><dt>Item</dt><dd>${esc(tx.item)}</dd></div><div><dt>Diajukan</dt><dd>${rel(tx.at)}</dd></div><div><dt>Status</dt><dd>${txChip(tx.status)}</dd></div></dl>` +
        `<div class="amt"><span>Total yang harus cocok dengan mutasi bank</span><b>${rp(tx.amount)}</b></div>${tx.note ? `<p class="hint">Catatan tenant: “${esc(tx.note)}”</p>` : ""}${tx.why ? `<p class="hint">Alasan penolakan: ${esc(tx.why)}</p>` : ""}` +
        (pend ? `<p class="hint">Verifikasi akan ${tx.type === "ADD-ON" ? "mengaktifkan add-on" : "mengaktifkan paket dan kredensial"} tenant, lalu tercatat di log audit.</p>` : "") + `</div></div>`,
      onSubmit() { if (pend) verifyTx(tx); },
    });
  }
  const rejectModal = (tx) => modal({ title: "Tolak mutasi?", submit: "Tolak mutasi", tone: "danger", body: `<p class="hint">${esc(tx.org)} · ${rp(tx.amount)}</p><div class="field"><label for="f-why">Alasan penolakan</label><textarea class="in" id="f-why" name="why" maxlength="160" placeholder="Contoh: nominal transfer tidak sesuai" required></textarea><span class="hint">Alasan dikirim ke email tenant supaya mereka bisa mengunggah ulang.</span></div>`,
    onSubmit(fd) { rejectTx(tx, String(fd.get("why")).trim()); } });
  views.transactions = {
    mount(el) {
      el.innerHTML = head("Antrean verifikasi mutasi pembayaran", "Tinjau bukti transfer langganan &amp; add-on, lalu aktifkan hak akses tenant.", `<button class="btn btn--line" type="button" id="txCsv">${icon("i-download")}Ekspor CSV</button><button class="btn btn--line" type="button" id="txRefresh">${icon("i-refresh")}Segarkan data</button>`) +
        `<div class="toolbar" id="txBar"></div><div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>ID transaksi</th><th>Organisasi</th><th>Jenis &amp; item</th><th>Total biaya</th><th>Bukti transfer</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody id="txBody"></tbody></table></div><div class="foot-note"><span id="txCount"></span><span>GMV terverifikasi: <b id="txGmv"></b></span></div></div>`;
      $("#txBar", el).innerHTML = segHtml("txSeg", "Filter status", [["all", "Semua"], ["PENDING", "Menunggu verifikasi"], ["VERIFIED", "Terverifikasi"], ["REJECTED", "Ditolak"]], S.f.tx) + searchHtml("txQ", "Cari transaksi / organisasi…");
      $("#txQ", el).value = S.q.tx;
      $("#txQ", el).addEventListener("input", (e) => { S.q.tx = e.target.value; views.transactions.update(el, false); });
      el.onclick = async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.id === "txCsv") {
          const q = S.q.tx.trim().toLowerCase();
          const rows = S.tx.filter((x) => (S.f.tx === "all" || x.status === S.f.tx) && (!q || [x.id, x.org, x.email].some((s) => s.toLowerCase().includes(q))));
          const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
          const csv = [["ID transaksi", "Organisasi", "Email", "Jenis", "Item", "Total (Rp)", "Status", "Diajukan"], ...rows.map((x) => [x.id, x.org, x.email, x.type, x.item, x.amount, x.status, x.at])].map((r) => r.map(cell).join(",")).join("\r\n");
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
          a.download = `antrean-mutasi-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          addAudit("EXPORT_MUTASI", "Antrean Mutasi", `Ekspor ${rows.length} transaksi ke CSV`);
          toast(`${rows.length} transaksi diekspor ke CSV`); return;
        }
        if (b.id === "txRefresh") { await btnBusy(b, "Memuat…", 450); views.transactions.update(el); toast("Antrean mutasi diperbarui", "info"); return; }
        if (b.dataset.k && b.closest("#txSeg")) { S.f.tx = b.dataset.k; views.transactions.update(el, false); return; }
        const tx = S.tx.find((x) => x.id === (b.dataset.proof || b.dataset.ok || b.dataset.no));
        if (b.dataset.proof) proofModal(tx);
        else if (b.dataset.ok) confirmDlg({ title: "Verifikasi & aktifkan?", submit: "Verifikasi & aktifkan", tone: "ok", body: `<p>Pembayaran <b>${rp(tx.amount)}</b> dari <b>${esc(tx.org)}</b> untuk <b>${esc(tx.item)}</b> akan ditandai terverifikasi dan tercatat di log audit. Sudah cocokkan dengan mutasi bank?</p>`, onOk: () => verifyTx(tx) });
        else if (b.dataset.no) rejectModal(tx);
      };
    },
    update(el) {
      const c = (s) => S.tx.filter((x) => x.status === s).length;
      const labels = { all: `Semua (${S.tx.length})`, PENDING: `Menunggu verifikasi (${c("PENDING")})`, VERIFIED: `Terverifikasi (${c("VERIFIED")})`, REJECTED: `Ditolak (${c("REJECTED")})` };
      $$("#txSeg button", el).forEach((x) => { x.textContent = labels[x.dataset.k]; x.setAttribute("aria-checked", String(x.dataset.k === S.f.tx)); });
      moveThumb($("#txSeg", el));
      const q = S.q.tx.trim().toLowerCase();
      const rows = S.tx.filter((x) => (S.f.tx === "all" || x.status === S.f.tx) && (!q || [x.id, x.org, x.email].some((s) => s.toLowerCase().includes(q))));
      $("#txBody", el).innerHTML = rows.length ? rows.map((x) => `<tr${x.isNew ? ' class="is-new"' : ""}><td><div class="cell2"><b class="mono">${x.id}</b><small>${rel(x.at)}</small></div></td><td><div class="cell2"><b>${esc(x.org)}</b><small>${esc(x.email)}</small></div></td><td><div class="cell2"><span>${planChip(x.type)}</span><small>${esc(x.item)}</small></div></td><td class="mono money">${rp(x.amount)}</td>` +
        `<td><button class="btn btn--line btn--sm" type="button" data-proof="${x.id}">${icon("i-eye")}Lihat bukti</button></td><td>${txChip(x.status)}</td>` +
        `<td class="act">${x.status === "PENDING" ? `<div class="acts"><button class="btn btn--ok" type="button" data-ok="${x.id}">Verifikasi &amp; aktifkan</button><button class="btn btn--bad" type="button" data-no="${x.id}">Tolak</button></div>` : `<span class="muted">Selesai</span>`}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="7">${S.f.tx === "PENDING" && !q ? "Antrean kosong. Semua mutasi sudah diproses." : "Tidak ada transaksi pada filter ini."}</td></tr>`;
      S.tx.forEach((x) => (x.isNew = false));
      $("#txCount", el).textContent = `${rows.length} dari ${S.tx.length} transaksi`;
      $("#txGmv", el).textContent = rp(gmv());
    },
  };

  /* ═════════ PENGUMUMAN PLATFORM ═════════ */
  const ANN_CAT = {
    INFO: ["chip", "Kabar umum untuk semua organizer"],
    WARNING: ["chip--warn", "Perlu perhatian atau tindakan"],
    MAINTENANCE: ["chip--bad", "Jadwal pemeliharaan atau gangguan"],
  };
  views.announcements = {
    draw(el) {
      const list = S.ann, smtpOn = S.smtp.active, live = list.filter((a) => a.on).length;
      el.innerHTML = head("Pengumuman &amp; broadcast platform", "Banner yang tampil di atas CMS setiap organizer, dengan opsi dikirim juga lewat email.", `<button class="btn btn--line" type="button" id="anRefresh">${icon("i-refresh")}Muat ulang</button>`) +
        `<div class="anngrid"><form class="card pad stack-s" id="anForm" novalidate><div class="pad__h" style="margin-bottom:0"><div><h3>Buat pengumuman baru</h3><p>Tayang langsung di dasbor organizer setelah diterbitkan.</p></div></div>` +
        `<div class="field"><label for="anT">Judul</label><input class="in" id="anT" name="title" required maxlength="80" placeholder="Contoh: Pemeliharaan server Sabtu malam"></div>` +
        `<fieldset class="field"><legend class="lab">Kategori banner</legend><div class="cats">${Object.entries(ANN_CAT).map(([k, [, d]], i) => `<label class="cat cat--${k.toLowerCase()}"><input type="radio" name="cat" value="${k}"${i === 0 ? " checked" : ""}><i aria-hidden="true"></i><span><b>${k}</b><small>${d}</small></span></label>`).join("")}</div></fieldset>` +
        `<div class="field"><label for="anB">Isi pesan</label><textarea class="in" id="anB" name="body" required maxlength="400" placeholder="Tulis apa yang berubah, kapan, dan apa yang perlu dilakukan organizer."></textarea></div>` +
        `<label class="check${smtpOn ? "" : " is-off"}"><input type="checkbox" name="email"${smtpOn ? "" : " disabled"}><span><b>Kirim juga sebagai email broadcast</b><small>${smtpOn ? `Ke ${S.tenants.filter((x) => x.on).length} organizer aktif lewat SMTP.` : "Butuh SMTP aktif. Atur dulu di Pengaturan SMTP."}</small></span></label>` +
        `<div class="formbar"><button class="btn btn--primary" type="submit">${icon("i-flag")}Terbitkan pengumuman</button></div></form>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Riwayat pengumuman</h3><p>${list.length ? `${live} tayang · ${list.length} total` : "Belum ada yang diterbitkan"}</p></div></div>` +
        (list.length ? `<ul class="annlist">${list.map((a) => `<li class="ann${a.on ? "" : " is-off"}"><div class="row"><span class="chip ${ANN_CAT[a.cat][0]}">${a.cat}</span>${a.on ? `<span class="chip chip--ok">Tayang</span>` : `<span class="chip chip--mute">Diarsipkan</span>`}${a.email ? `<span class="chip chip--mute">${icon("i-mail")}Email terkirim</span>` : ""}<time datetime="${a.at}" title="${when(a.at)} WIB">${rel(a.at)}</time></div><h4>${esc(a.title)}</h4><p>${esc(a.body)}</p><div class="acts">${a.on ? `<button class="btn btn--line btn--sm" type="button" data-arch="${a.id}">Arsipkan</button>` : `<button class="btn btn--line btn--sm" type="button" data-show="${a.id}">Tayangkan lagi</button>`}<button class="icon-btn" type="button" data-del="${a.id}" aria-label="Hapus pengumuman ${esc(a.title)}" title="Hapus">${icon("i-trash", "ic")}</button></div></li>`).join("")}</ul>`
          : `<div class="emptyst">${icon("i-flag", "ic")}<b>Belum ada pengumuman platform</b><span>Pengumuman yang Anda terbitkan muncul di sini dan di dasbor setiap organizer.</span></div>`) + `</section></div>`;
      const form = $("#anForm", el);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        const fd = new FormData(form);
        const a = { id: "an" + Date.now(), title: String(fd.get("title")).trim(), body: String(fd.get("body")).trim(), cat: fd.get("cat"), email: !!fd.get("email"), on: true, at: new Date().toISOString() };
        S.ann.unshift(a);
        addAudit("BUAT_PENGUMUMAN", `Pengumuman: ${a.cat}`, `Pengumuman "${a.title}" diterbitkan${a.email ? " dan dikirim lewat email" : ""}`);
        toast(a.email ? "Pengumuman tayang dan email broadcast dikirim (simulasi)" : "Pengumuman tayang di dasbor organizer");
        refresh();
      });
      el.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.id === "anRefresh") { toast("Daftar pengumuman diperbarui", "info"); return; }
        const a = S.ann.find((x) => x.id === (b.dataset.arch || b.dataset.show || b.dataset.del)); if (!a) return;
        if (b.dataset.arch || b.dataset.show) { a.on = !!b.dataset.show; addAudit("UPDATE_PENGUMUMAN", `Pengumuman: ${a.cat}`, `"${a.title}" ${a.on ? "ditayangkan lagi" : "diarsipkan"}`); toast(a.on ? "Pengumuman tayang lagi" : "Pengumuman diarsipkan"); refresh(); }
        else confirmDlg({ title: "Hapus pengumuman?", submit: "Hapus", body: `<p><b>${esc(a.title)}</b> hilang dari dasbor organizer dan dari riwayat ini. Email yang sudah terkirim tidak bisa ditarik.</p>`,
          onOk() { S.ann = S.ann.filter((x) => x !== a); addAudit("HAPUS_PENGUMUMAN", `Pengumuman: ${a.cat}`, `"${a.title}" dihapus`); toast("Pengumuman dihapus"); refresh(); } });
      };
    },
  };

  /* ═════════ DIREKTORI EVENT ═════════ */
  const evState = (e) => (e.suspended ? "SUSPENDED" : e.published ? "PUBLISHED" : "DRAFT");
  const EV_CHIP = { PUBLISHED: ["chip--ok", "PUBLISHED"], DRAFT: ["chip--mute", "DRAFT"], SUSPENDED: ["chip--bad", "SUSPENDED"] };
  const allEvents = () => S.tenants.flatMap((tn) => orgFor(tn.slug).events.map((e) => ({ e, tn })));
  const regOf = (tn, e) => orgFor(tn.slug).attendees.filter((a) => a.event === e.id).length;
  const tFmtH = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  function platformEventModal() {
    const act = S.tenants.filter((x) => x.on);
    const day = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    modal({
      title: "Buat event untuk tenant", submit: "Buat event",
      body: `<p class="hint">Event dibuat di workspace tenant yang dipilih sebagai draf. Organizer bisa melengkapi form dan menerbitkannya.</p>` +
        `<div class="field"><label for="f-tn">Tenant pemilik</label><select class="in" id="f-tn" name="tenant" required>${act.map((x) => `<option value="${x.slug}">${esc(x.name)} · ${x.plan}</option>`).join("")}</select></div>` +
        `<div class="field"><label for="f-evn">Nama event</label><input class="in" id="f-evn" name="name" required maxlength="80" placeholder="Contoh: Jakarta Developer Day 2027"></div>` +
        `<div class="two"><div class="field"><label for="f-evs">Mulai</label><input class="in" id="f-evs" name="start" type="datetime-local" required value="${day}T09:00"></div><div class="field"><label for="f-eve">Selesai</label><input class="in" id="f-eve" name="end" type="datetime-local" required value="${day}T17:00"></div></div>` +
        `<div class="field"><label for="f-evc">Kapasitas peserta</label><input class="in" id="f-evc" name="cap" type="number" min="1" required value="100"><span class="hint" id="f-evh"></span></div>`,
      onOpen(form) {
        const hint = () => { const tn = S.tenants.find((x) => x.slug === $("#f-tn", form).value); $("#f-evh", form).textContent = `Maks. ${fmt.format(tn.cap)} peserta per event untuk paket ${tn.plan}.`; };
        $("#f-tn", form).addEventListener("change", hint); hint();
      },
      onSubmit(fd) {
        const tn = S.tenants.find((x) => x.slug === fd.get("tenant"));
        const o = orgFor(tn.slug), cap = Number(fd.get("cap"));
        if (tn.events < 999 && o.events.length >= tn.events) return `Kuota event ${tn.name} penuh (${tn.events} event). Naikkan paketnya lewat Atur akses di Direktori Tenant.`;
        if (cap > tn.cap) return `Kapasitas melebihi batas paket ${tn.plan} (${fmt.format(tn.cap)} peserta).`;
        if (fd.get("end") <= fd.get("start")) return "Waktu selesai harus setelah waktu mulai.";
        const name = String(fd.get("name")).trim();
        let slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (allEvents().some(({ e }) => e.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
        o.events.push({ id: "ev" + Date.now().toString(36), name, slug, desc: "", start: fd.get("start"), end: fd.get("end"), cap, published: false, face: false, venue: "", address: "", lat: null, lng: null, layout: "split", banner: null });
        addAudit("BUAT_EVENT", `Event: ${slug}`, `Event ${name} dibuat oleh Superadmin untuk ${tn.name} (draf)`);
        toast(`Event dibuat di workspace ${tn.name}`); refresh();
      },
    });
  }
  views["all-events"] = {
    mount(el) {
      el.innerHTML = head("Direktori &amp; moderasi event", "Seluruh event dari semua tenant. Tangguhkan event bermasalah, atau masuk ke dasbor organizer untuk membantu.",
        `<button class="btn btn--line" type="button" id="evRefresh">${icon("i-refresh")}Muat ulang</button><button class="btn btn--primary" type="button" id="evNew">${icon("i-plus")}Buat event platform</button>`) +
        `<div class="toolbar" id="evBar"></div><div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>Event &amp; slug</th><th>Organizer</th><th>Jadwal</th><th>Peserta</th><th>Status</th><th class="act">Aksi moderasi</th></tr></thead><tbody id="evBody"></tbody></table></div><div class="foot-note"><span id="evCount"></span><span>Event yang ditangguhkan tidak bisa dibuka publik</span></div></div>`;
      $("#evBar", el).innerHTML = segHtml("evSeg", "Filter status", [["all", "Semua"], ["PUBLISHED", "Terbit"], ["DRAFT", "Draf"], ["SUSPENDED", "Ditangguhkan"]], S.f.ev) + searchHtml("evQ", "Cari event, slug, atau organizer…");
      $("#evQ", el).value = S.q.ev;
      $("#evQ", el).addEventListener("input", (e) => { S.q.ev = e.target.value; views["all-events"].update(el); });
      el.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.id === "evRefresh") { toast("Direktori event diperbarui", "info"); views["all-events"].update(el); return; }
        if (b.id === "evNew") { platformEventModal(); return; }
        if (b.dataset.k && b.closest("#evSeg")) { S.f.ev = b.dataset.k; views["all-events"].update(el); return; }
        const hit = allEvents().find(({ e: x }) => x.id === (b.dataset.pub || b.dataset.sup || b.dataset.sus || b.dataset.res));
        if (!hit) return;
        const { e: ev, tn } = hit;
        if (b.dataset.pub) toast(`Halaman publik: /e/${ev.slug}`, "info");
        else if (b.dataset.sup) startSupport(tn, ev.id);
        else if (b.dataset.sus) confirmDlg({ title: `Tangguhkan ${ev.name}?`, submit: "Tangguhkan event",
          body: `<p>Halaman pendaftaran <b>/e/${esc(ev.slug)}</b> ditutup untuk publik sampai Anda memulihkannya. ${esc(tn.name)} melihat status Ditangguhkan di CMS mereka.</p>`,
          onOk() { ev.suspended = true; addAudit("SUSPEND_EVENT", `Event: ${ev.slug}`, `Event ${ev.name} milik ${tn.name} ditangguhkan`); toast(`${ev.name} ditangguhkan`, "warning"); refresh(); } });
        else if (b.dataset.res) { ev.suspended = false; addAudit("RESTORE_EVENT", `Event: ${ev.slug}`, `Event ${ev.name} milik ${tn.name} dipulihkan`); toast(`${ev.name} dipulihkan`); refresh(); }
      };
    },
    update(el) {
      const all = allEvents();
      const c = (s) => all.filter(({ e }) => evState(e) === s).length;
      const labels = { all: `Semua (${all.length})`, PUBLISHED: `Terbit (${c("PUBLISHED")})`, DRAFT: `Draf (${c("DRAFT")})`, SUSPENDED: `Ditangguhkan (${c("SUSPENDED")})` };
      $$("#evSeg button", el).forEach((x) => { x.textContent = labels[x.dataset.k]; x.setAttribute("aria-checked", String(x.dataset.k === S.f.ev)); });
      moveThumb($("#evSeg", el));
      const q = S.q.ev.trim().toLowerCase();
      const rows = all.filter(({ e, tn }) => (S.f.ev === "all" || evState(e) === S.f.ev) && (!q || [e.name, e.slug, tn.name, tn.email].some((s) => s.toLowerCase().includes(q))))
        .sort((a, b) => a.e.start.localeCompare(b.e.start));
      $("#evBody", el).innerHTML = rows.length ? rows.map(({ e, tn }) => {
        const st = evState(e), n = regOf(tn, e), d = new Date(e.start + ":00+07:00");
        return `<tr><td><div class="cell2"><b>${esc(e.name)}</b><small class="mono">/e/${esc(e.slug)}</small></div></td><td><div class="cell2"><b>${esc(tn.name)}</b><small>${esc(tn.email)}</small></div></td>` +
          `<td><div class="cell2"><b>${evDate(e)}</b><small>${tFmtH.format(d).replace(".", ":")} WIB</small></div></td><td class="mono">${fmt.format(n)} / ${fmt.format(e.cap)}</td><td><span class="chip ${EV_CHIP[st][0]}">${EV_CHIP[st][1]}</span></td>` +
          `<td class="act"><div class="acts"><button class="btn btn--line btn--sm" type="button" data-pub="${e.id}"${st === "PUBLISHED" ? "" : " disabled"} title="${st === "PUBLISHED" ? "Buka halaman publik" : "Belum bisa dibuka publik"}">${icon("i-ext")}Publik</button>` +
          `<button class="btn btn--line btn--sm" type="button" data-sup="${e.id}" title="Masuk ke dasbor organizer ini">${icon("i-chat")}Support</button>` +
          (st === "SUSPENDED" ? `<button class="btn btn--line btn--sm" type="button" data-res="${e.id}">Pulihkan</button>` : `<button class="btn btn--bad btn--sm" type="button" data-sus="${e.id}">Suspend</button>`) + `</div></td></tr>`;
      }).join("") : `<tr class="empty-row"><td colspan="6">${all.length ? "Tidak ada event pada filter ini." : "Belum ada tenant yang membuat event."}</td></tr>`;
      $("#evCount", el).textContent = `${rows.length} dari ${all.length} event`;
    },
  };

  /* ═════════ TIM & AKSES INTERNAL ═════════ */
  const STAFF_ROLES = [
    ["SUPERADMIN", "", "Akses penuh seluruh fitur, pengaturan harga, SMTP, staff, dan masuk ke dasbor tenant untuk dukungan."],
    ["FINANCE_ADMIN", "chip--ok", "Fokus ke verifikasi Antrean Mutasi, setujui atau tolak pembayaran, dan ekspor laporan."],
    ["MODERATOR_ADMIN", "chip--warn", "Memantau Direktori Tenant, menangguhkan event bermasalah, dan membaca Log Audit."],
  ];
  const staffChip = (r) => { const x = STAFF_ROLES.find(([k]) => k === r) || STAFF_ROLES[0]; return `<span class="chip ${x[1]}">${icon("i-shield")}${r}</span>`; };
  function staffModal(st) {
    const isNew = !st;
    modal({
      title: isNew ? "Tambah staff internal" : `Ubah peran ${st.name}`, submit: isNew ? "Tambah staff" : "Simpan peran",
      body: (isNew ? `<div class="field"><label for="f-sn">Nama lengkap</label><input class="in" id="f-sn" name="name" required maxlength="60" placeholder="Contoh: Dewi Lestari"></div>` +
        `<div class="field"><label for="f-se">Email kerja</label><input class="in" id="f-se" name="email" type="email" required placeholder="nama@tiketo.id"></div>` : "") +
        `<fieldset class="field"><legend class="lab">Peran</legend><div class="checks">${STAFF_ROLES.map(([k, , d], i) => `<label class="check"><input type="radio" name="role" value="${k}"${(isNew ? i === 1 : st.role === k) ? " checked" : ""}><span><b class="mono">${k}</b><small>${d}</small></span></label>`).join("")}</div></fieldset>`,
      onSubmit(fd) {
        const role = fd.get("role");
        if (isNew) {
          const email = String(fd.get("email")).trim().toLowerCase();
          if (S.staff.some((x) => x.email === email)) return "Email itu sudah terdaftar sebagai staff.";
          const name = String(fd.get("name")).trim();
          S.staff.push({ name, email, role, on: true });
          addAudit("TAMBAH_STAFF", `Staff: ${email}`, `${name} ditambahkan sebagai ${role}`);
          toast(`${name} ditambahkan sebagai ${role}`);
        } else {
          addAudit("UBAH_PERAN_STAFF", `Staff: ${st.email}`, `Peran ${st.name} diubah dari ${st.role} menjadi ${role}`);
          st.role = role; toast(`Peran ${st.name} diperbarui`);
        }
        refresh();
      },
    });
  }
  views.staff = {
    draw(el) {
      const me = S.session.email;
      el.innerHTML = head("Tim &amp; akses internal", "Kelola akun tim internal dengan pemisahan hak akses: Superadmin penuh, Finance, atau Moderator event.",
        `<button class="btn btn--line" type="button" id="stRefresh">${icon("i-refresh")}Segarkan</button><button class="btn btn--primary" type="button" id="stNew">${icon("i-plus")}Tambah staff</button>`) +
        `<div class="stack"><section class="card roles" aria-label="Penjelasan peran">${STAFF_ROLES.map(([k, c, d]) => `<div><span class="chip ${c} mono">${k}</span><p>${d}</p></div>`).join("")}</section>` +
        `<div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>Nama &amp; email</th><th>Peran</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody>` +
        S.staff.map((x) => `<tr><td><div class="who"><span class="avatar">${esc(x.name[0])}</span><div class="cell2"><b>${esc(x.name)}${x.email === me ? ` <span class="muted">(Anda)</span>` : ""}</b><small>${esc(x.email)}</small></div></div></td><td>${staffChip(x.role)}</td>` +
          `<td><span class="chip ${x.on ? "chip--ok" : "chip--mute"}">${x.on ? "ACTIVE" : "INACTIVE"}</span></td>` +
          `<td class="act">${x.email === me ? `<span class="muted">Akun Anda</span>` : `<div class="acts"><button class="btn btn--line btn--sm" type="button" data-role="${esc(x.email)}">${icon("i-sliders")}Ubah peran</button><button class="btn ${x.on ? "btn--bad" : "btn--line"} btn--sm" type="button" data-tg="${esc(x.email)}">${x.on ? "Nonaktifkan" : "Aktifkan"}</button></div>`}</td></tr>`).join("") +
        `</tbody></table></div><div class="foot-note"><span>${S.staff.length} akun internal · ${S.staff.filter((x) => x.on).length} aktif</span><span>Akun Anda tidak bisa diubah dari sini</span></div></div></div>`;
      el.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.id === "stRefresh") { toast("Daftar staff diperbarui", "info"); return; }
        if (b.id === "stNew") { staffModal(null); return; }
        const st = S.staff.find((x) => x.email === (b.dataset.role || b.dataset.tg)); if (!st) return;
        if (b.dataset.role) staffModal(st);
        else {
          const flip = () => { st.on = !st.on; addAudit("UPDATE_STAFF", `Staff: ${st.email}`, `Akun ${st.name} ${st.on ? "diaktifkan" : "dinonaktifkan"}`); toast(`${st.name} ${st.on ? "diaktifkan" : "dinonaktifkan"}`, st.on ? "success" : "warning"); refresh(); };
          if (st.on) confirmDlg({ title: `Nonaktifkan ${st.name}?`, submit: "Nonaktifkan", body: `<p>${esc(st.email)} keluar dari sesi aktif dan tidak bisa masuk ke CMS sampai diaktifkan lagi.</p>`, onOk: flip });
          else flip();
        }
      };
    },
  };

  /* ═════════ PLATFORM & PEMBAYARAN ═════════ */
  const readImg = (file) => new Promise((res, rej) => {
    if (!file || !file.size) return res(null);
    if (!/^image\/(png|jpeg|svg\+xml|webp|x-icon|vnd\.microsoft\.icon)$/.test(file.type)) return rej(new Error(`${file.name}: pakai PNG, JPG, SVG, WebP, atau ICO.`));
    if (file.size > 1024 * 1024) return rej(new Error(`${file.name} lebih dari 1 MB. Kecilkan dulu ukurannya.`));
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error(`Gagal membaca ${file.name}.`)); r.readAsDataURL(file);
  });
  const applyFavicon = () => { const l = $('link[rel="icon"]'); if (!l) return; if (!l.dataset.def) l.dataset.def = l.href; l.href = S.platform.favicon || l.dataset.def; };
  views["platform-settings"] = {
    draw(el) {
      const P = S.platform, ed = !!S.psEdit, p = ed ? S.psEdit : P;
      const asset = (k, label, val) => `<div class="asset"><span class="asset__img">${val ? `<img src="${val}" alt="">` : `<small>Default</small>`}</span><div class="cell2"><span class="sec">${label}</span><b>${val ? "Gambar kustom" : "Menggunakan bawaan"}</b>` +
        (ed ? `<span class="row" style="margin-top:6px"><label class="btn btn--line btn--sm">${icon("i-upload")}Unggah<input type="file" name="${k}" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon" hidden></label>${val ? `<button class="btn btn--line btn--sm" type="button" data-clear="${k}">Pakai bawaan</button>` : ""}</span>` : "") + `</div></div>`;
      el.innerHTML = head(`Pengaturan platform ${ed ? `<span class="chip chip--warn">Sedang diedit</span>` : `<span class="chip chip--mute">${icon("i-lock")}Terkunci</span>`}`,
        ed ? "Ubah yang perlu, lalu simpan. Rekening dan QRIS langsung tampil di halaman pendaftaran &amp; upgrade paket tenant." : "Klik Edit pengaturan untuk mengubah identitas platform, logo, ikon tab, rekening tujuan, QRIS, atau instruksi pembayaran.",
        ed ? `<button class="btn btn--line" type="button" id="psCancel">Batal</button><button class="btn btn--primary" type="submit" form="psForm">${icon("i-check")}Simpan pengaturan</button>` : `<button class="btn btn--primary" type="button" id="psEdit">${icon("i-edit")}Edit pengaturan</button>`) +
        `<form class="stack" id="psForm" novalidate>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Identitas, branding &amp; kontak CS</h3><p>Nama dan kontak yang dilihat organizer.</p></div></div><div class="psgrid">` +
        (ed ? `<div class="field"><label for="psName">Nama platform</label><input class="in" id="psName" name="name" required maxlength="60" value="${esc(p.name)}"></div><div class="field"><label for="psWa">WhatsApp CS / konfirmasi</label><input class="in mono" id="psWa" name="wa" required inputmode="numeric" pattern="62[0-9]{8,13}" value="${esc(p.wa)}"><span class="hint">Format internasional tanpa +, contoh 6285819301116.</span></div>`
          : `<div class="ro"><span class="sec">Nama platform</span><b>${esc(p.name)}</b></div><div class="ro"><span class="sec">WhatsApp CS / konfirmasi</span><b class="mono">${esc(p.wa)}</b></div>`) +
        asset("logo", "Logo platform", p.logo) + asset("favicon", "Ikon tab browser (favicon)", p.favicon) + `</div></section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Rekening bank tujuan</h3><p>Tampil di halaman pendaftaran &amp; upgrade paket tenant.</p></div>${ed ? `<button class="btn btn--line btn--sm" type="button" id="psAddBank">${icon("i-plus")}Tambah rekening</button>` : ""}</div>` +
        `<div class="banks">${p.banks.map((b, i) => ed
          ? `<div class="bank bank--ed"><input class="in" name="bank" required maxlength="30" value="${esc(b.bank)}" aria-label="Nama bank ${i + 1}" placeholder="Bank BCA"><input class="in mono" name="no" required maxlength="30" value="${esc(b.no)}" aria-label="Nomor rekening ${i + 1}" placeholder="Nomor rekening"><input class="in" name="holder" required maxlength="60" value="${esc(b.holder)}" aria-label="Atas nama ${i + 1}" placeholder="Atas nama"><button class="icon-btn" type="button" data-rmbank="${i}" aria-label="Hapus rekening ${esc(b.bank)}"${p.banks.length < 2 ? " disabled" : ""}>${icon("i-trash", "ic")}</button></div>`
          : `<div class="bank"><b>${esc(b.bank)}</b><span class="mono">${esc(b.no)}</span><span>${esc(b.holder)}</span></div>`).join("")}</div></section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>QRIS &amp; instruksi pembayaran</h3><p>Alternatif transfer bank untuk tenant.</p></div></div><div class="qris">` +
        `<div class="qris__img">${p.qris ? `<img src="${p.qris}" alt="Kode QRIS pembayaran">` : `<span>${icon("i-qr", "ic")}Belum ada gambar QRIS</span>`}${ed ? `<span class="row"><label class="btn btn--line btn--sm">${icon("i-upload")}Unggah QRIS<input type="file" name="qris" accept="image/png,image/jpeg,image/webp" hidden></label>${p.qris ? `<button class="btn btn--line btn--sm" type="button" data-clear="qris">Hapus</button>` : ""}</span>` : ""}</div>` +
        (ed ? `<div class="field"><label for="psIn">Instruksi pembayaran</label><textarea class="in" id="psIn" name="instr" required maxlength="400">${esc(p.instr)}</textarea></div>` : `<div class="ro"><span class="sec">Instruksi pembayaran</span><p>${esc(p.instr)}</p></div>`) +
        `</div></section><p class="err" id="psErr" role="alert"></p></form>`;
      const form = $("#psForm", el);
      const draft = () => {
        const fd = new FormData(form), names = fd.getAll("bank"), nos = fd.getAll("no"), hs = fd.getAll("holder");
        return { name: fd.get("name"), wa: fd.get("wa"), instr: fd.get("instr"), banks: names.map((b, i) => ({ bank: String(b).trim(), no: String(nos[i]).trim(), holder: String(hs[i]).trim() })) };
      };
      const keep = () => { if (S.psEdit) Object.assign(S.psEdit, draft()); };
      if (ed) {
        setDirty({ msg: "Pengaturan platform belum disimpan.", discard: () => { S.psEdit = null; }, save: () => (form.checkValidity() ? (save(), true) : "Lengkapi kolom yang wajib dulu.") });
        form.addEventListener("input", keep);
        form.addEventListener("change", async (e) => {
          const f = e.target; if (f.type !== "file") return;
          try { const v = await readImg(f.files[0]); if (v) { keep(); S.psEdit[f.name] = v; views["platform-settings"].draw(el); } }
          catch (err) { $("#psErr", el).textContent = err.message; }
        });
      }
      const save = () => {
        const d = draft();
        Object.assign(P, d, { logo: S.psEdit.logo, favicon: S.psEdit.favicon, qris: S.psEdit.qris });
        S.psEdit = null; setDirty(null); applyFavicon();
        addAudit("UPDATE_PLATFORM_SETTINGS", "Platform", `Pengaturan platform diperbarui: ${P.banks.length} rekening, QRIS ${P.qris ? "aktif" : "kosong"}`);
        toast("Pengaturan platform tersimpan"); views["platform-settings"].draw(el);
      };
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        save();
      });
      el.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.id === "psEdit") { S.psEdit = JSON.parse(JSON.stringify(P)); views["platform-settings"].draw(el); $("#psName", el).focus(); }
        else if (b.id === "psCancel") { S.psEdit = null; setDirty(null); views["platform-settings"].draw(el); }
        else if (b.id === "psAddBank") { keep(); S.psEdit.banks.push({ bank: "", no: "", holder: P.banks[0] ? P.banks[0].holder : "" }); views["platform-settings"].draw(el); $$(".bank--ed input", el).slice(-3)[0].focus(); }
        else if (b.dataset.rmbank) { keep(); S.psEdit.banks.splice(Number(b.dataset.rmbank), 1); views["platform-settings"].draw(el); }
        else if (b.dataset.clear) { keep(); S.psEdit[b.dataset.clear] = null; views["platform-settings"].draw(el); }
      };
    },
  };

  /* ═════════ Mode dukungan: Superadmin masuk ke dasbor organizer ═════════ */
  function startSupport(tn, evId) {
    const acc = ACCOUNTS.find((a) => a.tenant === tn.slug) || { email: tn.email, role: "ORGANIZER", name: tn.name, tenant: tn.slug, label: "Organizer", ip: S.session.ip };
    confirmDlg({
      title: `Masuk ke dasbor ${tn.name}?`, submit: "Masuk mode dukungan", tone: "primary",
      body: `<p>Anda akan melihat CMS persis seperti organizer <b>${esc(tn.email)}</b>. Semua perubahan berlaku sungguhan dan tercatat di log audit. Kembali ke Superadmin lewat tombol di header.</p>`,
      onOk() {
        if (S.dirty) S.dirty = null;
        const admin = S.session;
        addAudit("SUPPORT_IMPERSONATE", `Tenant: ${tn.name}`, `${admin.email} masuk ke dasbor organizer untuk dukungan`);
        const imp = { email: admin.email, name: admin.name };
        sessionStorage.setItem("ag-imp", JSON.stringify({ imp, acc }));
        if (evId) sessionStorage.setItem("ag-ev", evId);
        history.replaceState(null, "", "#events");
        enter(acc, false, imp);
        toast(`Mode dukungan: ${tn.name}`, "info");
      },
    });
  }
  function endSupport() {
    const imp = S.session && S.session.imp; if (!imp) return;
    const back = () => {
      const admin = ACCOUNTS.find((a) => a.email === imp.email);
      sessionStorage.removeItem("ag-imp"); sessionStorage.removeItem("ag-ev");
      sessionStorage.setItem("ag-session", admin.email);
      history.replaceState(null, "", "#all-events");
      enter(admin, false);
      addAudit("SUPPORT_SELESAI", "Mode dukungan", `${admin.email} kembali ke dasbor Superadmin`);
      toast("Kembali ke Superadmin", "info");
    };
    if (S.dirty) unsavedPrompt(back); else back();
  }

  /* ═════════ Banner pengumuman di CMS organizer ═════════ */
  const annDismissed = new Set(JSON.parse(sessionStorage.getItem("ag-ann-x") || "[]"));
  function renderAnnBar() {
    let bar = $("#annBar");
    if (!bar) { bar = document.createElement("div"); bar.id = "annBar"; bar.className = "annbar-wrap"; $("#scroll").prepend(bar); }
    const a = S.session && S.session.role === "ORGANIZER" ? S.ann.find((x) => x.on && !annDismissed.has(x.id)) : null;
    bar.hidden = !a;
    if (!a) { bar.innerHTML = ""; return; }
    const ic = { INFO: "i-info", WARNING: "i-alert", MAINTENANCE: "i-server" }[a.cat];
    bar.innerHTML = `<div class="annbar annbar--${a.cat.toLowerCase()}" role="status">${icon(ic, "ic")}<div><b>${esc(a.title)}</b><span>${esc(a.body)}</span></div><button class="icon-btn" type="button" aria-label="Tutup pengumuman">${icon("i-x", "ic")}</button></div>`;
    $("button", bar).onclick = () => { annDismissed.add(a.id); sessionStorage.setItem("ag-ann-x", JSON.stringify([...annDismissed])); renderAnnBar(); };
  }

  /* ═════════ Organizer (cms-organizer.js) ═════════ */
  const api = {
    S, D, ST, $, $$, esc, icon, rp, fmt, when, rel, sleep, reduce, t,
    toast, modal, confirmDlg, btnBusy, segHtml, searchHtml, head, moveThumb, syncSegs, swHtml, swVal,
    addAudit, refresh, views, go, crumb, setDirty, loadScript, loadCss, renderNav, viewEl,
    org, tenantOf, planOf, curEvent, setEv, evStatus, evDate, hasAddon, gameAddons, togglePop, closePop,
    get current() { return current; },
  };
  if (window.AG_ORGANIZER) window.AG_ORGANIZER(api);

  /* ── Masuk / keluar ── */
  const showLogin = () => { $("#login").hidden = false; app.hidden = true; syncSegs($("#login")); };
  $("#demoList").innerHTML = ACCOUNTS.map((a) => `<button class="demo__a" type="button" data-email="${a.email}"><span class="avatar">${a.label[0]}</span><span><b>${a.label}</b><small>${a.email} · ${a.note}</small></span>${icon("i-arrow", "ic")}</button>`).join("");
  $("#demoList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-email]"); if (!b) return;
    $("#lgEmail").value = b.dataset.email; $("#lgPass").value = "demo-123";
    $("#loginErr").hidden = true; $("#lgGo").focus();
  });
  $("#lgEye").addEventListener("click", () => {
    const i = $("#lgPass"), on = i.type === "password"; i.type = on ? "text" : "password";
    $("#lgEye").setAttribute("aria-pressed", String(on)); $("#lgEye").setAttribute("aria-label", on ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    $("#lgEye").innerHTML = icon(on ? "i-eye-off" : "i-eye", "ic");
  });
  const loginErr = (kind, title, msg) => { const el = $("#loginErr"); el.className = `alert alert--${kind}`; el.innerHTML = `${icon(kind === "warn" ? "i-clock" : "i-alert", "ic")}<div><b>${title}</b><span>${msg}</span></div>`; el.hidden = false; };
  function checkAccount(email) {
    const acc = ACCOUNTS.find((a) => a.email === email);
    if (!acc) return { err: ["bad", "Email atau kata sandi tidak cocok", "Periksa lagi, atau pilih salah satu akun demo di bawah."] };
    if (acc.pending) return { err: ["warn", "Akun belum diverifikasi finance", "Bukti transfer Anda sedang ditinjau. Anda bisa masuk setelah pembayaran diverifikasi; kabar dikirim lewat email."] };
    if (acc.role === "ORGANIZER") { const tn = S.tenants.find((x) => x.slug === acc.tenant); if (tn && !tn.on) return { err: ["bad", "Akun diblokir", "Akses tenant ini dinonaktifkan oleh Superadmin. Hubungi support@platform.id untuk membukanya."] }; }
    return { acc };
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#lgEmail").value.trim().toLowerCase(), pass = $("#lgPass").value;
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { loginErr("bad", "Email belum valid", "Tulis alamat email lengkap, misalnya nama@instansi.id."); $("#lgEmail").focus(); return; }
    if (pass.length < 6) { loginErr("bad", "Kata sandi terlalu pendek", "Kata sandi minimal 6 karakter."); $("#lgPass").focus(); return; }
    $("#loginErr").hidden = true;
    await btnBusy($("#lgGo"), "Memeriksa…", 550);
    const r = checkAccount(email);
    if (r.err) { loginErr(...r.err); return; }
    sessionStorage.setItem("ag-session", email);
    enter(r.acc, true);
  });
  function enter(acc, fresh, imp = null) {
    S.session = { ...acc, imp };
    S.dirty = null; S.psEdit = null;
    S.ev = sessionStorage.getItem("ag-ev");
    $("#login").hidden = true; app.hidden = false;
    $("#roleChip").textContent = acc.role;
    $("#uAv").textContent = acc.name[0];
    $("#uName").textContent = acc.name;
    $("#uMail").textContent = acc.email;
    paintChrome();
    renderWs();
    renderNav(true);
    lastRaw = null; current = null;
    $("#scroll").innerHTML = ""; visited.clear();
    $("#sess").hidden = !!imp; $("#supBar").hidden = !imp;
    if (imp) $("#supWho").textContent = `· ${tenantOf() ? tenantOf().name : acc.name}`;
    renderAnnBar();
    if (!location.hash || !ROUTES[acc.role][location.hash.slice(1).split("/")[0]]) history.replaceState(null, "", "#" + HOME[acc.role]);
    route();
    requestAnimationFrame(() => syncSegs());
    if (acc.role === "ORGANIZER") syncTenantStore();
    if (fresh) toast(`Masuk sebagai ${acc.name}`, "info");
  }
  function logout() {
    const done = () => {
      sessionStorage.removeItem("ag-session"); sessionStorage.removeItem("ag-imp");
      S.session = null; S.dirty = null; closePop();
      $("#lgPass").value = ""; $("#loginErr").hidden = true;
      showLogin(); toast("Anda sudah keluar.", "info");
    };
    if (S.dirty) unsavedPrompt(done); else done();
  }
  function paintChrome() {
    $$("[data-t]").forEach((n) => { n.textContent = t(n.dataset.t); });
    if (!S.session) return;
    $("#sess span").textContent = t(S.session.role === "SUPERADMIN" ? "Platform aktif" : "Sesi organizer");
    $("#sess").classList.toggle("sess--org", S.session.role === "ORGANIZER");
    if (current) { const R = ROUTES[S.session.role][current]; if (R && !S.params.length) crumb(R[0], t(R[1])); }
  }
  const setLang = (k) => {
    S.lang = k; document.documentElement.lang = k;
    $$("#lang button, #langL button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.k === k)));
    syncSegs(); paintChrome();
    if (S.session) renderNav(true);
    if (k === "en") toast("English: navigation and header only. Page content stays in Indonesian in this prototype.", "info");
  };
  $$("#lang button, #langL button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.k)));

  /* ── Sidebar & header ── */
  $("#menuBtn").addEventListener("click", () => setDrawer(!app.hasAttribute("data-drawer")));
  $("#scrim").addEventListener("click", () => setDrawer(false));
  $("#sideToggle").addEventListener("click", () => {
    const c = app.toggleAttribute("data-collapsed");
    $("#sideToggle").setAttribute("aria-label", c ? "Perluas sidebar" : "Ciutkan sidebar");
    setTimeout(() => syncSegs(), 650);
  });
  $("#logoutBtn").addEventListener("click", logout);
  $("#supBack").addEventListener("click", endSupport);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (openPop) { const a = openPop._anchor; closePop(); if (a) a.focus(); }
    else if (app.hasAttribute("data-drawer")) setDrawer(false);
  });
  addEventListener("hashchange", route);
  addEventListener("resize", () => { syncSegs(); closePop(); });

  const saved = sessionStorage.getItem("ag-session");
  const r0 = saved ? checkAccount(saved) : null;
  let imp0 = null; try { imp0 = JSON.parse(sessionStorage.getItem("ag-imp") || "null"); } catch (e) { imp0 = null; }
  if (imp0 && r0 && r0.acc && r0.acc.role === "SUPERADMIN") enter(imp0.acc, false, imp0.imp);
  else if (r0 && r0.acc) enter(r0.acc, false); else showLogin();
  syncSegs();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => syncSegs());
})();
