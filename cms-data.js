/* Antigravity CMS — data contoh untuk peran Organizer + penyimpanan bersama.
   Dipakai oleh cms.html, scan.html, dan screen.html. Semua angka di sini adalah DATA CONTOH,
   bukan data produksi. Ganti blok AG_DATA dengan respons API CMS saat backend tersedia. */
(() => {
  "use strict";

  const NAMES = [
    "Budi Santoso", "Rina Wulandari", "Dimas Prasetyo", "Salsabila Putri", "Andi Kurniawan", "Maya Lestari",
    "Fajar Nugroho", "Intan Permata", "Rizky Ramadhan", "Nadia Safitri", "Yoga Pratama", "Citra Anggraini",
    "Hendra Wijaya", "Putri Ayu", "Bayu Saputra", "Laras Sekar", "Galih Firmansyah", "Ayu Kartika",
    "Reza Mahendra", "Dewi Anjani", "Arif Hidayat", "Kirana Maharani", "Teguh Santika", "Nurul Hasanah",
    "Wahyu Setiawan", "Sinta Larasati", "Agus Salim", "Melati Kusuma", "Rendy Saputro", "Febri Amalia",
    "Ilham Akbar", "Tiara Puspita", "Joko Susilo", "Vina Oktaviani", "Krisna Adi", "Anisa Rahma",
    "Gilang Ramadan", "Lia Marlina", "Satria Wibowo", "Wulan Sari", "Hafiz Maulana", "Dina Mariana",
    "Eko Prabowo", "Yuni Astuti", "Rafi Alfarizi", "Clara Natalia", "Doni Saputra", "Sekar Arum",
    "Taufik Hidayat", "Mega Pratiwi", "Hadi Kusnadi", "Zahra Aulia",
  ];
  const ORGS = ["Gojek", "Tokopedia", "Bank Mandiri", "Telkom Indonesia", "Traveloka", "Universitas Indonesia", "Bukalapak", "Pertamina", "Startup mandiri", "Kementerian Kominfo"];
  const ROLES = ["Software Engineer", "Product Manager", "Data Analyst", "UI/UX Designer", "CTO / Tech Lead", "Mahasiswa"];
  const SIZES = ["S", "M", "L", "XL"];
  const TOPICS = ["AI & Data", "Cloud", "Keamanan Siber", "Product", "Fintech"];
  const GATES = ["Pintu Utama", "Pintu Barat (VIP)", "Pintu Timur"];

  // Acak deterministik: data contoh selalu sama di setiap muat ulang.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const slugEmail = (n) => n.toLowerCase().replace(/[^a-z ]/g, "").trim().split(" ").join(".") + "@contoh.id";

  const TODAY = "2026-11-13";
  function makeAttendees(eventId, prefix, n, checkinN, startHour) {
    const list = [];
    for (let i = 0; i < n; i++) {
      const name = NAMES[i % NAMES.length];
      const vip = i % 7 === 0;
      const status = i === n - 2 ? "DIBATALKAN" : i >= n - 5 ? "MENUNGGU" : "TERBIT";
      const reg = new Date(Date.parse("2026-10-20T09:00:00+07:00") + i * 9.5 * 3600e3 + rnd() * 3600e3);
      const a = {
        id: `${eventId}-a${i + 1}`,
        event: eventId,
        code: `${prefix}-${String(i + 1).padStart(4, "0")}`,
        name, email: slugEmail(name), phone: "+62 81" + String(2000000000 + Math.floor(rnd() * 799999999)).slice(0, 10),
        cat: vip ? "VIP" : "Regular",
        status,
        registered: reg.toISOString(),
        answers: {
          org: pick(ORGS), role: pick(ROLES), size: pick(SIZES),
          topics: TOPICS.filter(() => rnd() > 0.55).slice(0, 3),
        },
        checkin: null,
      };
      if (status === "TERBIT" && i < checkinN) {
        const mins = startHour * 60 + Math.floor(i * (150 / checkinN)) + Math.floor(rnd() * 4);
        a.checkin = {
          at: `${TODAY}T${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}:00+07:00`,
          gate: vip ? GATES[1] : GATES[i % 3 === 2 ? 2 : 0],
          mode: i % 4 === 0 ? "GUN" : "CAMERA",
        };
      }
      list.push(a);
    }
    return list;
  }

  const events = [
    {
      id: "ev1", name: "Nusantara Tech Summit 2026", slug: "nusantara-tech-summit-2026",
      desc: "Konferensi satu hari untuk engineer dan product leader: keynote, panel, dan sesi praktik.",
      start: "2026-11-13T08:00", end: "2026-11-13T17:00", cap: 80, published: true, face: false,
      venue: "JCC Senayan, Jakarta", address: "Jl. Gatot Subroto No.1, Gelora, Tanah Abang, Jakarta Pusat", lat: -6.2146, lng: 106.8075,
      layout: "split", banner: null,
    },
    {
      id: "ev2", name: "Workshop Cloud Native", slug: "workshop-cloud-native",
      desc: "Workshop praktik Kubernetes dan observabilitas untuk tim platform. Kursi terbatas.",
      start: "2026-12-05T09:00", end: "2026-12-05T15:00", cap: 40, published: false, face: false,
      venue: "Kolla Sabang, Jakarta", address: "Jl. H. Agus Salim No.29, Menteng, Jakarta Pusat", lat: -6.1846, lng: 106.8262,
      layout: "hero", banner: null,
    },
    {
      id: "ev3", name: "Meetup Komunitas Desember", slug: "meetup-komunitas-desember",
      desc: "Temu komunitas akhir tahun dengan lightning talk dari anggota.",
      start: "2026-12-19T18:30", end: "2026-12-19T21:00", cap: 120, published: false, face: false,
      venue: "", address: "", lat: null, lng: null,
      layout: "split", banner: null,
    },
  ];

  const attendees = [
    ...makeAttendees("ev1", "NTS-2026", 56, 34, 8),
    ...makeAttendees("ev2", "WCN-2026", 12, 0, 9),
  ];

  const opt = (...xs) => xs;
  const forms = {
    ev1: {
      pages: [
        { id: "p1", title: "Data diri", fields: [
          { id: "f1", type: "TEXT", label: "Nama lengkap", ph: "Sesuai KTP", desc: "", required: true },
          { id: "f2", type: "EMAIL", label: "Email", ph: "nama@perusahaan.com", desc: "E-tiket dikirim ke alamat ini.", required: true },
          { id: "f3", type: "PHONE", label: "Nomor WhatsApp", ph: "08xx xxxx xxxx", desc: "", required: true },
        ] },
        { id: "p2", title: "Profil profesional", fields: [
          { id: "f4", type: "TEXT", label: "Instansi / perusahaan", ph: "Nama instansi", desc: "", required: true },
          { id: "f5", type: "SELECT", label: "Jabatan", ph: "Pilih jabatan", desc: "", required: true, options: opt(...ROLES) },
          { id: "f6", type: "RADIO", label: "Ukuran kaos", ph: "", desc: "Untuk merchandise peserta.", required: false, options: opt(...SIZES) },
          { id: "f7", type: "CHECKBOX", label: "Topik yang diminati", ph: "", desc: "Boleh pilih lebih dari satu.", required: false, options: opt(...TOPICS) },
        ] },
        { id: "p3", title: "Konfirmasi", fields: [
          { id: "f8", type: "END_CONFIRMATION", label: "Terima kasih, pendaftaran Anda kami terima", ph: "", desc: "Panitia akan meninjau data Anda. E-tiket QR dikirim lewat email setelah disetujui.", required: false },
        ] },
      ],
    },
    ev2: {
      pages: [
        { id: "p1", title: "Data diri", fields: [
          { id: "f1", type: "TEXT", label: "Nama lengkap", ph: "", desc: "", required: true },
          { id: "f2", type: "EMAIL", label: "Email", ph: "", desc: "", required: true },
        ] },
        { id: "p2", title: "Konfirmasi", fields: [
          { id: "f3", type: "END_CONFIRMATION", label: "Pendaftaran terkirim", ph: "", desc: "Cek email Anda untuk e-tiket.", required: false },
        ] },
      ],
    },
    ev3: { pages: [{ id: "p1", title: "Data diri", fields: [{ id: "f1", type: "TEXT", label: "Nama lengkap", ph: "", desc: "", required: true }] }] },
  };
  forms.ev1.layout = "split"; forms.ev2.layout = "hero"; forms.ev3.layout = "split";

  const BINGO_PRESET = [
    { title: "Foto di booth sponsor", desc: "Ambil swafoto di salah satu booth sponsor.", icon: "i-camera" },
    { title: "Kenalan 3 orang baru", desc: "Foto bersama tiga peserta yang baru dikenal.", icon: "i-users" },
    { title: "Ikut sesi keynote", desc: "Foto panggung saat keynote berlangsung.", icon: "i-mic" },
    { title: "Coba demo produk", desc: "Foto saat mencoba demo di area expo.", icon: "i-bolt" },
    { title: "Kopi pagi", desc: "Foto cangkir kopi dari coffee corner.", icon: "i-cup" },
    { title: "Tanya di sesi Q&A", desc: "Foto saat Anda bertanya ke pembicara.", icon: "i-chat" },
    { title: "Badge peserta", desc: "Foto badge Anda dengan logo acara.", icon: "i-ticket" },
    { title: "Spot foto utama", desc: "Foto di backdrop utama acara.", icon: "i-image" },
    { title: "Tim panitia", desc: "Foto bersama salah satu panitia.", icon: "i-flag" },
    { title: "Stiker komunitas", desc: "Kumpulkan stiker dari booth komunitas.", icon: "i-star" },
    { title: "Sesi networking", desc: "Foto saat sesi networking sore.", icon: "i-users" },
    { title: "Pojok buku", desc: "Foto buku rekomendasi di pojok baca.", icon: "i-doc" },
    { title: "Makan siang", desc: "Foto menu makan siang favorit.", icon: "i-cup" },
    { title: "Hadiah undian", desc: "Foto meja hadiah lucky draw.", icon: "i-gift" },
    { title: "Panel diskusi", desc: "Foto panel diskusi siang.", icon: "i-mic" },
    { title: "Selfie dengan pembicara", desc: "Minta foto bersama salah satu pembicara.", icon: "i-camera" },
  ];

  const games = {
    ev1: {
      quiz: {
        state: "idle", current: 0, endsAt: null,
        questions: [
          { q: "Protokol apa yang dipakai untuk tanda tangan barcode tiket di platform ini?", opts: ["MD5", "HMAC-SHA256", "Base64", "CRC32"], a: 1, t: 20 },
          { q: "Berapa kapasitas peserta maksimum paket Enterprise?", opts: ["1.500", "5.000", "10.000", "Tidak terbatas"], a: 2, t: 20 },
          { q: "Format file ekspor data kehadiran adalah…", opts: [".csv", ".pdf", ".xlsx", ".json"], a: 2, t: 15 },
          { q: "Kota tuan rumah Nusantara Tech Summit 2026?", opts: ["Bandung", "Jakarta", "Surabaya", "Yogyakarta"], a: 1, t: 15 },
        ],
        scores: [
          { name: "Rina Wulandari", pts: 940 }, { name: "Dimas Prasetyo", pts: 880 }, { name: "Salsabila Putri", pts: 815 },
          { name: "Fajar Nugroho", pts: 760 }, { name: "Maya Lestari", pts: 702 }, { name: "Andi Kurniawan", pts: 655 },
        ],
      },
      bingo: {
        grid: 3, mode: "line",
        missions: BINGO_PRESET.slice(0, 9).map((m) => ({ ...m })),
        players: [
          { name: "Intan Permata", done: [0, 1, 2, 4], at: "2026-11-13T10:42:00+07:00" },
          { name: "Yoga Pratama", done: [0, 4, 8], at: "2026-11-13T10:31:00+07:00" },
          { name: "Citra Anggraini", done: [3, 4], at: "2026-11-13T10:12:00+07:00" },
          { name: "Bayu Saputra", done: [1], at: "2026-11-13T09:58:00+07:00" },
          { name: "Laras Sekar", done: [2, 5, 6], at: "2026-11-13T10:20:00+07:00" },
        ],
      },
      lucky: {
        prizes: [{ name: "Smartwatch", qty: 1 }, { name: "Voucher belanja Rp 500.000", qty: 3 }, { name: "Merchandise eksklusif", qty: 10 }],
        winners: [{ name: "Hendra Wijaya", code: "NTS-2026-0013", prize: "Merchandise eksklusif", at: "2026-11-13T10:05:00+07:00" }],
      },
      hunt: {
        on: true,
        subs: [
          { id: "h1", name: "Putri Ayu", caption: "Spot foto utama bareng tim", status: "PENDING", hue: 214 },
          { id: "h2", name: "Reza Mahendra", caption: "Booth demo produk AI", status: "PENDING", hue: 196 },
          { id: "h3", name: "Dewi Anjani", caption: "Kopi pagi sebelum keynote", status: "APPROVED", hue: 28 },
          { id: "h4", name: "Arif Hidayat", caption: "Panel diskusi siang", status: "APPROVED", hue: 248 },
          { id: "h5", name: "Kirana Maharani", caption: "Selfie dengan pembicara", status: "PENDING", hue: 160 },
          { id: "h6", name: "Teguh Santika", caption: "Foto buram, salah unggah", status: "REJECTED", hue: 0 },
        ],
      },
    },
  };

  // Tenant milik akun Organizer demo (sama dengan baris pertama Direktori Tenant di portal Superadmin).
  const tenant = {
    name: "Nusantara Tech Community", slug: "nusantara-tech-fest", email: "rian@techfest2026.id", owner: "Rian Pratama",
    plan: "PRO", on: true,
    ent: { canCustomForm: true, canScanQR: true, canFaceCheckin: false, canExportExcel: true },
    addons: ["SPIN_WHEEL", "PHOTO_BINGO", "SPEED_QUIZ"],
  };

  window.AG_DATA = { events, attendees, forms, games, tenant, GATES, BINGO_PRESET, TODAY };

  /* ── Penyimpanan bersama (localStorage) ──
     Check-in dari scan.html, status game, dan hak akses tenant disinkronkan antar-tab
     supaya Radar Gerbang dan Layar Panggung ikut bergerak secara real-time. */
  const K = { checkins: "ag-cms-v1-checkins", games: "ag-cms-v1-games", tenant: "ag-cms-v1-tenant" };
  const read = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat: tetap jalan tanpa sinkron */ } };
  const subs = new Set();
  const emit = (key) => subs.forEach((fn) => fn(key));
  addEventListener("storage", (e) => {
    const key = Object.keys(K).find((x) => K[x] === e.key);
    if (key) emit(key);
  });

  window.AG_STORE = {
    checkin(code) { const s = read(K.checkins, {}); return s[code] || null; },
    checkins() { return read(K.checkins, {}); },
    setCheckin(code, rec) { const s = read(K.checkins, {}); s[code] = rec; write(K.checkins, s); emit("checkins"); },
    clearCheckins() { write(K.checkins, {}); emit("checkins"); },
    games(evId, fallback) { const all = read(K.games, {}); return all[evId] || fallback; },
    setGames(evId, g) { const all = read(K.games, {}); all[evId] = g; write(K.games, all); emit("games"); },
    tenant(fallback) { return read(K.tenant, null) || fallback; },
    setTenant(t) { write(K.tenant, t); emit("tenant"); },
    on(fn) { subs.add(fn); return () => subs.delete(fn); },
  };

  /* Status check-in efektif = data awal, ditimpa hasil scan yang tersimpan. */
  window.AG_CHECKIN = (a) => window.AG_STORE.checkin(a.code) || a.checkin;
})();
