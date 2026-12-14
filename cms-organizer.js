/* Antigravity CMS — halaman peran ORGANIZER.
   Dimuat oleh cms.html sebelum skrip inti; skrip inti memanggil AG_ORGANIZER(api) dengan utilitas bersama
   (modal, toast, router, data). Tidak ada dependensi build. Library pihak ketiga (Leaflet, QRCode, SheetJS)
   dimuat dari CDN hanya saat fiturnya dibuka. */
window.AG_ORGANIZER = (api) => {
  "use strict";
  const {
    S, D, ST, $, $$, esc, icon, rp, fmt, when, rel, sleep, reduce,
    toast, modal, confirmDlg, btnBusy, segHtml, searchHtml, head, moveThumb, syncSegs, swHtml, swVal,
    addAudit, refresh, views, go, crumb, setDirty, loadScript, loadCss, org, tenantOf, planOf, curEvent, setEv,
    evStatus, evDate, hasAddon, gameAddons, togglePop, closePop, viewEl,
  } = api;

  const PUBLIC_BASE = "https://tiketo.id"; // domain halaman pendaftaran publik /e/:slug
  const LIB = {
    leafletJs: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
    leafletCss: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
    qr: "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    xlsx: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  };
  const GATES = D.GATES;
  const dtFmt = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const hm = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  const evDT = (v) => dtFmt.format(new Date(v + ":00+07:00")).replace(/\./g, ":");
  const hhmm = (iso) => hm.format(new Date(iso)).replace(/\./g, ":");
  const initials = (n) => n.split(" ").slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  const uid = (p) => p + Math.random().toString(36).slice(2, 8);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const ckOf = (a) => window.AG_CHECKIN(a);
  const evAtt = (ev) => org().attendees.filter((a) => a.event === ev.id);
  const regCount = (ev) => evAtt(ev).filter((a) => a.status !== "DIBATALKAN").length;
  const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  const ent = () => tenantOf().ent;
  const canFace = () => ent().canFaceCheckin || hasAddon("FACE_RECOGNITION");
  const myPending = () => S.tx.filter((x) => x.status === "PENDING" && x.email === tenantOf().email);
  const copy = async (text, ok = "Tautan disalin") => {
    try { await navigator.clipboard.writeText(text); toast(ok); }
    catch { toast("Browser menolak akses clipboard. Salin manual dari kolom tautan.", "warning"); }
  };
  const download = (url, name) => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  const noEvent = (what) => `<section class="card emptyst emptyst--lg">${icon("i-cal", "ic")}<b>Belum ada event</b><span>${what} butuh event. Buat event pertama Anda, nanti halaman ini terisi otomatis.</span><a class="btn btn--primary" href="#events/new">${icon("i-plus")}Buat event</a></section>`;
  const evCtx = (ev) => `<span class="evctx">${icon("i-cal")}${esc(ev.name)}<span class="chip ${evStatus(ev)[1]}">${evStatus(ev)[0]}</span></span>`;

  /* ═════════ Paywall: panel terkunci, upgrade paket, beli add-on ═════════ */
  const plansWith = (k) => S.plans.filter((p) => p.on && p.ent[k]).map((p) => p.name);
  const lockPanel = ({ title, why, unlock, cta, preview = "" }) =>
    `<section class="card lockp"><span class="lockp__ic">${icon("i-lock", "ic")}</span><span class="chip chip--lock">${icon("i-lock")}Terkunci di paket Anda</span><h3>${title}</h3><p>${why}</p>${unlock ? `<div class="lockp__how">${icon("i-info")}<span>${unlock}</span></div>` : ""}<div class="lockp__cta">${cta}</div>${preview}</section>`;
  const pendingBanner = () => {
    const p = myPending();
    if (!p.length) return "";
    return `<div class="banner banner--warn">${icon("i-clock", "ic")}<div><b>${p.length === 1 ? "1 pengajuan" : p.length + " pengajuan"} sedang diverifikasi</b><span>${p.map((x) => esc(x.item)).join(" · ")}. Fitur aktif otomatis setelah Superadmin memverifikasi bukti transfer.</span></div></div>`;
  };

  function uploaderHtml(id, label = "Bukti transfer") {
    return `<div class="field"><span class="lab">${label}</span><label class="drop" id="${id}"><input type="file" accept="image/*,application/pdf" class="sr-only"><span class="drop__in">${icon("i-upload", "ic")}<b>Pilih file atau tarik ke sini</b><small>JPG, PNG, atau PDF · maks 5 MB</small></span><span class="drop__pv" hidden></span></label></div>`;
  }
  function bindUploader(root, id, onChange) {
    const box = $("#" + id, root), input = $("input", box), pv = $(".drop__pv", box), inn = $(".drop__in", box);
    let file = null;
    const take = (f) => {
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { toast("File lebih dari 5 MB. Kompres dulu atau pakai tangkapan layar.", "error"); return; }
      if (!/^image\/|application\/pdf/.test(f.type)) { toast("Format belum didukung. Pakai JPG, PNG, atau PDF.", "error"); return; }
      const r = new FileReader();
      r.onload = () => {
        file = { name: f.name, type: f.type, url: r.result, size: f.size };
        pv.hidden = false; inn.hidden = true; box.classList.add("has-file");
        pv.innerHTML = (f.type.startsWith("image/") ? `<img src="${r.result}" alt="">` : `<span class="tile">${icon("i-doc", "ic")}</span>`) +
          `<span class="drop__meta"><b>${esc(f.name)}</b><small>${Math.round(f.size / 1024)} KB · klik untuk ganti</small></span>${icon("i-check", "ic drop__ok")}`;
        if (onChange) onChange(file);
      };
      r.readAsDataURL(f);
    };
    input.addEventListener("change", () => take(input.files[0]));
    ["dragenter", "dragover"].forEach((ev) => box.addEventListener(ev, (e) => { e.preventDefault(); box.classList.add("is-over"); }));
    ["dragleave", "drop"].forEach((ev) => box.addEventListener(ev, (e) => { e.preventDefault(); box.classList.remove("is-over"); }));
    box.addEventListener("drop", (e) => take(e.dataTransfer.files[0]));
    return () => file;
  }
  const newTxId = () => `TRX-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;

  function upgradeModal(need) {
    const tn = tenantOf(), cur = planOf(tn);
    const pend = myPending().find((x) => x.type === "LANGGANAN");
    if (pend) { toast(`Pengajuan ${pend.item} masih diverifikasi. Tunggu hasilnya dulu.`, "warning"); return; }
    const options = S.plans.filter((p) => p.on && p.tier !== cur.tier);
    const rec = options.filter((p) => !need || p.ent[need]).sort((a, b) => a.price - b.price)[0] || options[0];
    if (!options.length) { toast("Belum ada paket lain yang tersedia.", "info"); return; }
    let getFile;
    modal({
      title: "Ajukan upgrade paket", submit: "Kirim pengajuan", wide: true,
      body: `<p class="hint">Paket Anda sekarang: <b>${esc(cur.name)}</b> · ${fmt.format(cur.cap)} peserta/event · ${cur.events >= 999 ? "event tak terbatas" : cur.events + " event"}.</p>` +
        `<fieldset class="plans"><legend class="sr-only">Pilih paket</legend>${options.map((p) => {
          const gain = Object.entries(p.ent).filter(([k, v]) => v && !cur.ent[k]).map(([k]) => ({ canCustomForm: "Form Builder", canScanQR: "Scanner QR", canFaceCheckin: "Face Check-In", canExportExcel: "Ekspor Excel" }[k]));
          return `<label class="planopt"><input type="radio" name="plan" value="${p.tier}"${p === rec ? " checked" : ""} required><span class="planopt__b"><span class="planopt__h"><b>${esc(p.name)}</b>${p === rec ? `<span class="chip chip--ok">Disarankan</span>` : ""}</span><span class="planopt__p">${rp(p.price)}</span><small>${fmt.format(p.cap)} peserta/event · ${p.events >= 999 ? "event tak terbatas" : p.events + " event"}</small>${gain.length ? `<small class="gain">${icon("i-plus")}${gain.join(", ")}</small>` : ""}</span></label>`;
        }).join("")}</fieldset>` +
        `<div class="split2"><div class="stack-s"><div class="amt"><span>Total transfer</span><b id="upTotal">${rp(rec.price)}</b></div><p class="hint">Transfer ke ${S.platform.banks.map((b) => `${esc(b.bank)} <span class="mono">${esc(b.no)}</span>`).join(" atau ")} a.n. ${esc(S.platform.banks[0] ? S.platform.banks[0].holder : "")} sesuai invoice, lalu unggah buktinya di sini. Paket aktif otomatis setelah Superadmin memverifikasi.</p>` +
        `<div class="field"><label for="upNote">Catatan untuk tim finance (opsional)</label><input class="in" id="upNote" name="note" maxlength="120" placeholder="Contoh: transfer dari rekening a.n. bendahara"></div></div><div>${uploaderHtml("upProof")}</div></div>`,
      onOpen(form) {
        getFile = bindUploader(form, "upProof");
        form.addEventListener("change", (e) => { if (e.target.name === "plan") $("#upTotal", form).textContent = rp(S.plans.find((p) => p.tier === e.target.value).price); });
      },
      async onSubmit(fd, form, btn) {
        const f = getFile();
        if (!f) return "Unggah bukti transfer dulu supaya tim finance bisa memverifikasi.";
        await btnBusy(btn, "Mengirim…", 600);
        const p = S.plans.find((x) => x.tier === fd.get("plan"));
        S.tx.unshift({ id: newTxId(), org: tn.name, email: tn.email, type: "LANGGANAN", plan: p.tier, item: `Upgrade ke ${p.name}`, amount: p.price, status: "PENDING", at: new Date().toISOString(), proof: f.type.startsWith("image/") ? f.url : null, note: String(fd.get("note") || "").trim(), isNew: true });
        addAudit("PENGAJUAN_UPGRADE_PAKET", `Tenant: ${tn.name}`, `Pengajuan upgrade ${cur.tier} ke ${p.tier} (${rp(p.price)}) dengan bukti transfer ${f.name}`);
        toast("Pengajuan terkirim. Kami kabari lewat email setelah diverifikasi.");
        refresh(true);
      },
    });
  }

  function addonModal(pre) {
    const tn = tenantOf();
    const list = S.modules.filter((m) => m.on && !tn.addons.includes(m.id));
    if (!list.length) { toast("Semua add-on yang tersedia sudah aktif di akun Anda.", "info"); return; }
    let getFile;
    const total = (form) => $$("input[name=addon]:checked", form).reduce((s, i) => s + (S.modules.find((m) => m.id === i.value).price || 0), 0);
    modal({
      title: "Beli add-on", submit: "Kirim pengajuan", wide: true,
      body: `<p class="hint">Add-on berlaku untuk semua event di akun ${esc(tn.name)}.</p><div class="checks checks--addon">${list.map((m) => {
          const off = m.price == null || myPending().some((x) => (x.addons || []).includes(m.id));
          const why = m.price == null ? "Tarif belum tersedia" : "Menunggu verifikasi";
          return `<label class="check${off ? " is-off" : ""}"><input type="checkbox" name="addon" value="${m.id}"${m.id === pre && !off ? " checked" : ""}${off ? " disabled" : ""}><span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span><span class="check__p">${off ? `<span class="chip chip--mute">${why}</span>` : rp(m.price)}</span></label>`;
        }).join("")}</div>` +
        `<div class="split2"><div class="stack-s"><div class="amt"><span>Total transfer</span><b id="adTotal">${rp(0)}</b></div><p class="hint">Transfer sesuai total, unggah buktinya, lalu add-on aktif setelah diverifikasi.</p></div><div>${uploaderHtml("adProof")}</div></div>`,
      onOpen(form) {
        getFile = bindUploader(form, "adProof");
        const upd = () => { $("#adTotal", form).textContent = rp(total(form)); };
        form.addEventListener("change", upd); upd();
      },
      async onSubmit(fd, form, btn) {
        const ids = fd.getAll("addon");
        if (!ids.length) return "Pilih minimal satu add-on.";
        const f = getFile();
        if (!f) return "Unggah bukti transfer dulu.";
        await btnBusy(btn, "Mengirim…", 600);
        const mods = ids.map((id) => S.modules.find((m) => m.id === id));
        S.tx.unshift({ id: newTxId(), org: tn.name, email: tn.email, type: "ADD-ON", plan: tn.plan, addons: ids, item: `Add-on ${mods.map((m) => m.short).join(" + ")}`, amount: total(form), status: "PENDING", at: new Date().toISOString(), proof: f.type.startsWith("image/") ? f.url : null, isNew: true });
        addAudit("PENGAJUAN_ADDON", `Tenant: ${tn.name}`, `Pembelian add-on ${ids.join(", ")} (${rp(total(form))}) dengan bukti transfer ${f.name}`);
        toast("Pengajuan add-on terkirim. Aktif setelah diverifikasi.");
        refresh(true);
      },
    });
  }
  document.addEventListener("click", (e) => {
    const u = e.target.closest("[data-upgrade]"); if (u && S.session && S.session.role === "ORGANIZER") { e.preventDefault(); upgradeModal(u.dataset.upgrade || null); return; }
    const b = e.target.closest("[data-buy]"); if (b && S.session && S.session.role === "ORGANIZER") { e.preventDefault(); addonModal(b.dataset.buy); }
  });

  /* ═════════ EVENT SAYA + EDITOR ═════════ */
  const readiness = (ev) => {
    const f = org().forms[ev.id];
    return [
      ["Detail &amp; jadwal", !!(ev.name && ev.start && ev.end && ev.cap)],
      ["Lokasi venue", ev.lat != null],
      ["Form pendaftaran", !!(f && f.pages.some((p) => p.fields.length))],
      ["Terbitkan event", ev.published],
    ];
  };
  views.events = {
    draw(el, anim, params) {
      if (params[0]) { if (!anim && S.dirty) return; setDirty(null); return editor(el, params[0]); }
      setDirty(null);
      const o = org(), tn = tenantOf(), pl = planOf(tn);
      const used = o.events.length, full = pl.events < 999 && used >= pl.events;
      crumb("Kelola Event", "Event Saya");
      const usage = `<section class="card usage"><div class="usage__l"><span class="chip">${esc(pl.tier)}</span><div><b>${esc(pl.name)}</b><span>${pl.events >= 999 ? `${used} event · tidak terbatas` : `${used} dari ${pl.events} event terpakai`} · maks ${fmt.format(pl.cap)} peserta/event</span></div></div>` +
        (pl.events < 999 ? `<div class="meter usage__m" style="--c:${full ? "#f59e0b" : "var(--accent)"}"><i style="--w:${Math.min(100, Math.round((used / pl.events) * 100))}%"></i></div>` : "") +
        `<div class="usage__r"><button class="btn btn--line btn--sm" type="button" data-buy="">${icon("i-plus")}Beli add-on</button><button class="btn btn--soft" type="button" data-upgrade="">${icon("i-trend")}Upgrade paket</button></div></section>`;
      if (!o.events.length) {
        el.innerHTML = head("Event saya", "Semua event milik organisasi Anda.") + pendingBanner() + usage +
          `<section class="card onboard"><div><h3>Mulai dari event pertama</h3><p>Empat langkah sampai peserta bisa check-in di gerbang. Kami tandai yang sudah selesai.</p></div>` +
          `<ol class="onboard__steps">${[["i-cal", "Buat event", "Nama, jadwal, kapasitas, lokasi"], ["i-form", "Susun form", "Pertanyaan pendaftaran peserta"], ["i-qr", "Terbitkan & bagikan", "QR & tautan pendaftaran publik"], ["i-scan", "Scan di gerbang", "Petugas pakai HP, tanpa alat khusus"]].map(([ic, a, b], i) => `<li><span class="tile">${icon(ic, "ic")}</span><b><em>${i + 1}</em>${a}</b><small>${b}</small></li>`).join("")}</ol>` +
          `<a class="btn btn--primary" href="#events/new">${icon("i-plus")}Buat event pertama</a></section>`;
        return;
      }
      const cards = o.events.map((ev) => {
        const st = evStatus(ev), n = regCount(ev), pct = Math.min(100, Math.round((n / ev.cap) * 100));
        const rd = readiness(ev), done = rd.filter((x) => x[1]).length;
        const d = new Date(ev.start + ":00+07:00");
        const isCur = curEvent() && curEvent().id === ev.id;
        return `<article class="card evrow${isCur ? " is-cur" : ""}"><div class="evrow__date"><b>${d.getDate()}</b><span>${d.toLocaleString("id-ID", { month: "short" })}</span></div>` +
          `<div class="evrow__main"><div class="row"><h3><a href="#events/${ev.id}">${esc(ev.name)}</a></h3><span class="chip ${st[1]}">${st[0]}</span>${isCur ? `<span class="chip chip--mute">Event aktif</span>` : ""}</div>` +
          `<div class="evrow__meta"><span>${icon("i-clock")}${evDT(ev.start)}</span><span>${icon("i-pin")}${ev.venue ? esc(ev.venue) : `<em class="muted">Lokasi belum diatur</em>`}</span><span class="mono">${icon("i-link")}/e/${esc(ev.slug)}</span></div>` +
          (ev.published ? "" : `<div class="ready"><span>Siap terbit ${done}/4</span><i class="ready__bar"><i style="width:${done * 25}%"></i></i>${rd.map(([l, ok]) => `<span class="ready__i${ok ? " ok" : ""}">${icon(ok ? "i-check" : "i-plus")}${l}</span>`).join("")}</div>`) + `</div>` +
          `<div class="evrow__cap"><div class="row" style="justify-content:space-between"><span class="muted">Terdaftar</span><b class="num">${fmt.format(n)} / ${fmt.format(ev.cap)}</b></div><div class="meter" style="--c:${pct >= 90 ? "#f59e0b" : "var(--accent)"}"><i style="--w:${pct}%"></i></div><span class="muted">${pct}% kapasitas${pct >= 90 ? " · hampir penuh" : ""}</span></div>` +
          `<div class="evrow__act"><a class="btn btn--line btn--sm" href="#events/${ev.id}">${icon("i-edit")}Kelola</a><button class="btn btn--line btn--sm" type="button" data-qr="${ev.id}">${icon("i-qr")}QR</button><button class="icon-btn" type="button" data-att="${ev.id}" aria-label="Peserta ${esc(ev.name)}" title="Lihat peserta">${icon("i-users", "ic")}</button></div></article>`;
      }).join("");
      el.innerHTML = head("Event saya", "Kelola jadwal, kapasitas, lokasi, dan publikasi event. Event aktif dipakai di Form Builder, Peserta, Scanner, dan Games.",
        full ? `<button class="btn btn--primary" type="button" data-upgrade="">${icon("i-lock")}Kuota event penuh · Upgrade</button>` : `<a class="btn btn--primary" href="#events/new">${icon("i-plus")}Buat event</a>`) +
        pendingBanner() + usage + `<div class="evlist">${cards}</div>`;
      el.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.qr) qrModal(o.events.find((x) => x.id === b.dataset.qr));
        else if (b.dataset.att) { setEv(b.dataset.att); go("attendees"); }
      };
    },
  };

  function editor(el, id) {
    const o = org(), tn = tenantOf(), pl = planOf(tn);
    const isNew = id === "new";
    const src = isNew ? null : o.events.find((x) => x.id === id);
    if (!isNew && !src) { el.innerHTML = `<section class="card emptyst emptyst--lg">${icon("i-alert", "ic")}<b>Event tidak ditemukan</b><span>Mungkin sudah dihapus atau tautannya salah.</span><a class="btn btn--line" href="#events">${icon("i-back")}Kembali ke daftar</a></section>`; return; }
    if (isNew && pl.events < 999 && o.events.length >= pl.events) {
      crumb("Kelola Event", "Buat event");
      el.innerHTML = lockPanel({ title: "Kuota event paket Anda sudah penuh", why: `${esc(pl.name)} mencakup ${pl.events} event, dan semuanya sudah terpakai.`, unlock: `Upgrade ke paket dengan kuota lebih besar, atau hapus event draf yang tidak dipakai.`, cta: `<button class="btn btn--primary" type="button" data-upgrade="">${icon("i-trend")}Lihat paket</button><a class="btn btn--line" href="#events">${icon("i-back")}Kembali</a>` });
      return;
    }
    const today = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const ev = src ? { ...src } : { id: uid("ev"), name: "", slug: "", desc: "", start: `${today}T09:00`, end: `${today}T17:00`, cap: Math.min(100, pl.cap), published: false, face: false, venue: "", address: "", lat: null, lng: null, layout: "split", banner: null };
    let slugTouched = !isNew;
    crumb("Event Saya", isNew ? "Buat event" : ev.name);
    const st = evStatus(ev);
    el.innerHTML = `<div class="ctx"><div><a class="linkbtn back" href="#events">${icon("i-back", "ic")}Event saya</a><h2>${isNew ? "Buat event baru" : esc(ev.name)}</h2><p><span class="chip ${st[1]}">${st[0]}</span><span id="edState">${isNew ? "Belum disimpan" : "Semua perubahan tersimpan"}</span></p></div>` +
      `<div class="ctx__r">${isNew ? "" : `<button class="btn btn--line" type="button" id="edQr">${icon("i-qr")}QR registrasi</button>`}<button class="btn btn--primary" type="button" id="edSave">${icon("i-check")}${isNew ? "Simpan event" : "Simpan perubahan"}</button></div></div>` +
      `<div class="editor"><form class="stack" id="edForm" novalidate>` +
      `<section class="card pad stack-s"><div class="pad__h" style="margin:0"><div><h3>Detail event</h3><p>Tampil di halaman pendaftaran publik.</p></div></div>` +
      `<div class="field"><label for="edName">Nama event</label><input class="in" id="edName" name="name" required maxlength="80" value="${esc(ev.name)}" placeholder="Contoh: Nusantara Tech Summit 2026"></div>` +
      `<div class="field"><label for="edSlug">Slug URL</label><div class="affix"><span>${PUBLIC_BASE.replace("https://", "")}/e/</span><input class="in" id="edSlug" name="slug" required maxlength="60" pattern="[a-z0-9]+(-[a-z0-9]+)*" value="${esc(ev.slug)}" placeholder="nama-event"></div><span class="hint" id="slugHint">Huruf kecil, angka, dan tanda hubung. Terisi otomatis dari nama.</span></div>` +
      `<div class="field"><label for="edDesc">Deskripsi singkat</label><textarea class="in" id="edDesc" name="desc" maxlength="280" placeholder="Satu-dua kalimat tentang acara ini">${esc(ev.desc)}</textarea><span class="hint count" data-for="edDesc"></span></div></section>` +
      `<section class="card pad stack-s"><div class="pad__h" style="margin:0"><div><h3>Jadwal &amp; kapasitas</h3><p>Zona waktu WIB.</p></div></div>` +
      `<div class="two"><div class="field"><label for="edStart">Mulai</label><input class="in" id="edStart" name="start" type="datetime-local" required value="${ev.start}"></div><div class="field"><label for="edEnd">Selesai</label><input class="in" id="edEnd" name="end" type="datetime-local" required value="${ev.end}"></div></div>` +
      `<div class="field"><label for="edCap">Batas kapasitas tiket</label><input class="in" id="edCap" name="cap" type="number" min="1" max="${pl.cap}" required value="${ev.cap}"><span class="hint">Maks ${fmt.format(pl.cap)} peserta di ${esc(pl.name)}.${src ? ` Saat ini ${fmt.format(regCount(src))} terdaftar.` : ""} <button class="linkbtn" type="button" data-upgrade="">Butuh lebih?</button></span></div></section>` +
      `<section class="card pad"><div class="pad__h"><div><h3>Publikasi &amp; check-in</h3><p>Atur kapan pendaftaran dibuka dan cara peserta masuk.</p></div></div>` +
      swHtml("published", ev.published, "Terbitkan event", "Halaman pendaftaran /e/slug bisa dibuka publik") +
      swHtml("face", ev.face && canFace(), "Face Recognition Check-In", canFace() ? "Peserta bisa check-in dengan wajah di scanner" : "Butuh add-on Face Recognition atau paket Enterprise", !canFace()) +
      (canFace() ? "" : `<div class="unlock">${icon("i-lock")}<span>Fitur ini terkunci.</span><button class="linkbtn" type="button" data-buy="FACE_RECOGNITION">Beli add-on Face Recognition</button><span class="muted">atau</span><button class="linkbtn" type="button" data-upgrade="canFaceCheckin">upgrade paket</button></div>`) + `</section>` +
      `</form><aside class="stack">` +
      `<section class="card pad"><div class="pad__h"><div><h3>Lokasi venue</h3><p id="locSub">${ev.venue ? esc(ev.venue) : "Belum diatur"}</p></div><button class="btn btn--line btn--sm" type="button" id="edLoc">${icon("i-map")}${ev.lat != null ? "Ubah" : "Pilih di peta"}</button></div>` +
      `<div class="mapbox" id="edMap">${ev.lat != null ? "" : `<div class="mapbox__empty">${icon("i-pin", "ic")}<span>Pilih titik venue supaya peserta dapat petunjuk arah.</span></div>`}</div>` +
      `<dl class="kv kv--plain" id="locKv"></dl></section>` +
      `<section class="card pad" id="edReady"></section></aside></div>` +
      `<div class="savebar" id="edBar" hidden><span>${icon("i-alert")}Ada perubahan yang belum disimpan</span><button class="btn btn--line btn--sm" type="button" id="edDiscard">Buang</button><button class="btn btn--primary btn--sm" type="button" id="edSave2">Simpan</button></div>`;
    const form = $("#edForm", el);
    $$(".sw", form).forEach((sw) => sw.addEventListener("click", () => { if (sw.disabled) return; sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true")); dirty(); }));
    const drawLoc = () => {
      $("#locSub", el).textContent = ev.venue || "Belum diatur";
      $("#edLoc", el).innerHTML = `${icon("i-map")}${ev.lat != null ? "Ubah" : "Pilih di peta"}`;
      $("#locKv", el).innerHTML = ev.lat != null ? `<div><dt>Alamat</dt><dd>${esc(ev.address || "-")}</dd></div><div><dt>Koordinat</dt><dd class="mono">${ev.lat.toFixed(5)}, ${ev.lng.toFixed(5)}</dd></div><div><dt>Petunjuk arah</dt><dd><a class="linkbtn" href="https://www.google.com/maps?q=${ev.lat},${ev.lng}" target="_blank" rel="noopener">Google Maps ${icon("i-ext", "ic")}</a></dd></div>` : "";
      if (ev.lat != null) miniMap($("#edMap", el), ev.lat, ev.lng);
    };
    const drawReady = () => {
      const rd = readiness({ ...ev, ...read() }), done = rd.filter((x) => x[1]).length;
      $("#edReady", el).innerHTML = `<div class="pad__h"><div><h3>Kesiapan event</h3><p>${done === 4 ? "Siap menerima pendaftaran." : `${done} dari 4 langkah selesai.`}</p></div><span class="chip ${done === 4 ? "chip--ok" : ""}">${done}/4</span></div><i class="ready__bar ready__bar--lg"><i style="width:${done * 25}%"></i></i>` +
        `<ul class="checklist">${rd.map(([l, ok], i) => `<li class="${ok ? "ok" : ""}">${icon(ok ? "i-check" : "i-plus")}<span>${l}</span>${!ok && i === 2 && !isNew ? `<a class="linkbtn" href="#form-builder">Susun ${icon("i-arrow", "ic")}</a>` : ""}${!ok && i === 1 ? `<button class="linkbtn" type="button" data-loc>Pilih</button>` : ""}</li>`).join("")}</ul>`;
    };
    const read = () => {
      const fd = new FormData(form);
      return { name: String(fd.get("name")).trim(), slug: String(fd.get("slug")).trim(), desc: String(fd.get("desc")).trim(), start: fd.get("start"), end: fd.get("end"), cap: Number(fd.get("cap")), published: swVal(form, "published"), face: canFace() && swVal(form, "face") };
    };
    const counter = () => { const ta = $("#edDesc", el); $(".count", el).textContent = `${ta.value.length}/280`; };
    const dirty = () => {
      $("#edState", el).textContent = "Belum disimpan"; $("#edBar", el).hidden = false;
      setDirty({ msg: "Perubahan event belum disimpan.", save, discard: () => {} });
      drawReady();
    };
    function save() {
      const v = read();
      if (!v.name) { $("#edName", el).focus(); return "Nama event wajib diisi."; }
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug)) { $("#edSlug", el).focus(); return "Slug hanya boleh huruf kecil, angka, dan tanda hubung."; }
      if (o.events.some((x) => x.slug === v.slug && x.id !== ev.id)) { $("#edSlug", el).focus(); return "Slug itu sudah dipakai event lain."; }
      if (!v.start || !v.end || v.end <= v.start) { $("#edEnd", el).focus(); return "Waktu selesai harus setelah waktu mulai."; }
      if (!(v.cap >= 1)) { $("#edCap", el).focus(); return "Kapasitas minimal 1 peserta."; }
      if (v.cap > pl.cap) { $("#edCap", el).focus(); return `Kapasitas melebihi batas paket (${fmt.format(pl.cap)}). Upgrade paket untuk menaikkan batas.`; }
      if (src && v.cap < regCount(src)) { $("#edCap", el).focus(); return `Kapasitas tidak boleh di bawah jumlah terdaftar (${regCount(src)}).`; }
      Object.assign(ev, v);
      if (src) {
        Object.assign(src, ev);
        addAudit("UPDATE_EVENT", `Event: ${ev.slug}`, `Event ${ev.name} diperbarui${ev.published ? " (terbit)" : " (draf)"}`);
      } else {
        o.events.push(ev);
        o.forms[ev.id] = { layout: "split", pages: [
          { id: "p1", title: "Data diri", fields: [
            { id: "f1", type: "TEXT", label: "Nama lengkap", ph: "", desc: "", required: true },
            { id: "f2", type: "EMAIL", label: "Email", ph: "", desc: "E-tiket dikirim ke alamat ini.", required: true },
            { id: "f3", type: "PHONE", label: "Nomor WhatsApp", ph: "", desc: "", required: false }] },
          { id: "p2", title: "Konfirmasi", fields: [{ id: "f4", type: "END_CONFIRMATION", label: "Pendaftaran terkirim", ph: "", desc: "Cek email Anda untuk e-tiket.", required: false }] }] };
        addAudit("BUAT_EVENT", `Event: ${ev.slug}`, `Event baru ${ev.name} dibuat (${ev.published ? "terbit" : "draf"})`);
      }
      setDirty(null);
      return true;
    }
    const doSave = () => {
      const r = save();
      if (r !== true) { toast(r, "error"); return; }
      toast(isNew ? "Event dibuat. Lanjut susun form pendaftaran." : "Perubahan event tersimpan");
      setEv(ev.id);
      if (isNew) go(`events/${ev.id}`);
      else { $("#edState", el).textContent = "Semua perubahan tersimpan"; $("#edBar", el).hidden = true; drawReady(); }
    };
    form.addEventListener("input", (e) => {
      if (e.target.id === "edName" && !slugTouched) $("#edSlug", el).value = slugify(e.target.value);
      if (e.target.id === "edSlug") { slugTouched = true; e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"); }
      if (e.target.id === "edDesc") counter();
      dirty();
    });
    $("#edSave", el).addEventListener("click", doSave);
    $("#edSave2", el).addEventListener("click", doSave);
    $("#edDiscard", el).addEventListener("click", () => { setDirty(null); editor(el, id); syncSegs(el); });
    if ($("#edQr", el)) $("#edQr", el).addEventListener("click", () => qrModal(src));
    el.onclick = (e) => {
      if (e.target.closest("#edLoc, [data-loc]")) locationModal(ev, (loc) => { Object.assign(ev, loc); drawLoc(); dirty(); });
    };
    counter(); drawLoc(); drawReady();
  }

  /* Peta mini (Leaflet) + pemilih lokasi */
  async function leaflet() { loadCss(LIB.leafletCss); await loadScript(LIB.leafletJs); return window.L; }
  async function miniMap(box, lat, lng) {
    box.innerHTML = `<div class="mapbox__empty">${icon("i-refresh", "ic spin")}<span>Memuat peta…</span></div>`;
    try {
      const L = await leaflet();
      if (!box.isConnected) return;
      box.innerHTML = "";
      const m = L.map(box, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, attributionControl: true }).setView([lat, lng], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
      L.circleMarker([lat, lng], { radius: 9, color: "#fff", weight: 3, fillColor: "#5405f3", fillOpacity: 1 }).addTo(m);
    } catch { box.innerHTML = `<div class="mapbox__empty">${icon("i-pin", "ic")}<span class="mono">${lat.toFixed(5)}, ${lng.toFixed(5)}</span><small>Peta tidak bisa dimuat (offline?). Koordinat tetap tersimpan.</small></div>`; }
  }
  function locationModal(ev, done) {
    let pick = ev.lat != null ? { lat: ev.lat, lng: ev.lng } : null, map, marker;
    modal({
      title: "Pilih lokasi venue", submit: "Pakai lokasi ini", wide: true,
      body: `<div class="locp"><div class="stack-s"><div class="searchrow" id="lpSearch"><label class="search"><svg class="ic"><use href="#i-search"/></svg><span class="sr-only">Cari tempat</span><input id="lpQ" type="search" placeholder="Cari gedung, jalan, atau kota…" autocomplete="off"></label><button class="btn btn--line" type="button" id="lpGo">Cari</button></div>` +
        `<ul class="lpres" id="lpRes" aria-live="polite"><li class="hint">Cari nama tempat, atau klik langsung di peta untuk menaruh penanda.</li></ul>` +
        `<div class="field"><label for="lpVenue">Nama venue</label><input class="in" id="lpVenue" name="venue" required value="${esc(ev.venue)}" placeholder="Contoh: JCC Senayan"></div>` +
        `<div class="field"><label for="lpAddr">Alamat</label><textarea class="in" id="lpAddr" name="address" style="min-height:76px">${esc(ev.address)}</textarea></div>` +
        `<p class="hint mono" id="lpCoord">${pick ? `${pick.lat.toFixed(5)}, ${pick.lng.toFixed(5)}` : "Belum ada titik dipilih"}</p></div>` +
        `<div class="mapbox mapbox--lg" id="lpMap"><div class="mapbox__empty">${icon("i-refresh", "ic spin")}<span>Memuat peta…</span></div></div></div>`,
      async onOpen(form) {
        const setPick = (lat, lng, label) => {
          pick = { lat, lng };
          $("#lpCoord", form).textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          if (map) { if (marker) marker.setLatLng([lat, lng]); else { marker = window.L.marker([lat, lng], { draggable: true }).addTo(map); marker.on("dragend", () => { const p = marker.getLatLng(); setPick(p.lat, p.lng); }); } }
          if (label) { $("#lpAddr", form).value = label; if (!$("#lpVenue", form).value) $("#lpVenue", form).value = label.split(",")[0]; }
        };
        const search = async () => {
          const q = $("#lpQ", form).value.trim(), res = $("#lpRes", form);
          if (q.length < 3) { res.innerHTML = `<li class="hint">Ketik minimal 3 huruf.</li>`; return; }
          res.innerHTML = `<li class="hint">${icon("i-refresh", "ic ic--sm spin")} Mencari “${esc(q)}”…</li>`;
          try {
            const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&accept-language=id&q=${encodeURIComponent(q)}`);
            if (!r.ok) throw new Error();
            const js = await r.json();
            res.innerHTML = js.length ? js.map((x, i) => `<li><button type="button" data-i="${i}">${icon("i-pin")}<span>${esc(x.display_name)}</span></button></li>`).join("") : `<li class="hint">Tidak ditemukan. Coba nama jalan atau kota.</li>`;
            $$("button", res).forEach((b) => b.addEventListener("click", () => { const x = js[b.dataset.i]; const la = Number(x.lat), lo = Number(x.lon); if (map) map.setView([la, lo], 16); setPick(la, lo, x.display_name); }));
          } catch { res.innerHTML = `<li class="hint">Pencarian tidak bisa dihubungi. Klik di peta atau isi alamat manual.</li>`; }
        };
        $("#lpGo", form).addEventListener("click", search);
        $("#lpQ", form).addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); search(); } });
        try {
          const L = await leaflet();
          if (!form.isConnected) return;
          const box = $("#lpMap", form); box.innerHTML = "";
          map = L.map(box).setView(pick ? [pick.lat, pick.lng] : [-6.2, 106.82], pick ? 16 : 11);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
          if (pick) setPick(pick.lat, pick.lng);
          map.on("click", (e) => setPick(e.latlng.lat, e.latlng.lng));
          setTimeout(() => map.invalidateSize(), 250);
        } catch { if (form.isConnected) $("#lpMap", form).innerHTML = `<div class="mapbox__empty">${icon("i-alert", "ic")}<span>Peta tidak bisa dimuat.</span><small>Periksa koneksi, atau isi nama venue dan alamat secara manual.</small></div>`; }
      },
      onSubmit(fd) {
        const venue = String(fd.get("venue")).trim();
        if (!venue) return "Isi nama venue.";
        if (!pick) return "Pilih titik di peta, atau cari nama tempat dulu.";
        done({ venue, address: String(fd.get("address")).trim(), lat: pick.lat, lng: pick.lng });
      },
    });
  }

  /* QR pendaftaran */
  async function qrModal(ev) {
    const url = `${PUBLIC_BASE}/e/${ev.slug}`;
    modal({
      title: "QR pendaftaran", submit: "Unduh PNG", cancel: "Tutup", wide: true,
      body: `${ev.published ? "" : `<div class="banner banner--warn">${icon("i-alert", "ic")}<div><b>Event masih draf</b><span>Tautan belum bisa dibuka publik sampai event diterbitkan.</span></div></div>`}` +
        `<div class="qrbox"><div class="qrbox__code" id="qrCode"><span class="hint">${icon("i-refresh", "ic ic--sm spin")} Membuat QR…</span></div><div class="stack-s"><b>${esc(ev.name)}</b><span class="hint">Pindai untuk membuka halaman pendaftaran. Cetak di poster, slide, atau kirim lewat grup.</span>` +
        `<div class="affix affix--copy"><input class="in mono" id="qrUrl" readonly value="${url}" aria-label="Tautan pendaftaran"><button class="btn btn--line btn--sm" type="button" id="qrCopy">${icon("i-copy")}Salin</button></div></div></div>`,
      async onOpen(form) {
        $("#qrCopy", form).addEventListener("click", () => copy(url));
        try {
          await loadScript(LIB.qr);
          if (!form.isConnected) return;
          const box = $("#qrCode", form); box.innerHTML = "";
          new window.QRCode(box, { text: url, width: 220, height: 220, colorDark: "#08143e", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
        } catch { if (form.isConnected) $("#qrCode", form).innerHTML = `<span class="hint">QR tidak bisa dibuat (library gagal dimuat). Salin tautannya saja.</span>`; }
      },
      onSubmit(fd, form) {
        const c = $("#qrCode canvas", form), img = $("#qrCode img", form);
        const src = (img && img.src && img.src.startsWith("data:")) ? img.src : c ? c.toDataURL("image/png") : null;
        if (!src) return "QR belum siap. Tunggu sebentar.";
        download(src, `qr-${ev.slug}.png`); toast("QR diunduh");
        return false;
      },
    });
  }

  /* ═════════ FORM BUILDER ═════════ */
  const FTYPES = [
    ["TEXT", "Teks singkat", "i-form"], ["TEXTAREA", "Paragraf", "i-doc"], ["EMAIL", "Email", "i-mail"], ["PHONE", "Telepon", "i-chat"],
    ["NUMBER", "Angka", "i-sliders"], ["DATE", "Tanggal", "i-cal"], ["SELECT", "Dropdown", "i-down"], ["RADIO", "Pilihan tunggal", "i-check"],
    ["CHECKBOX", "Pilihan ganda", "i-check"], ["FILE_IMAGE", "Unggah gambar", "i-image"], ["FILE_DOCUMENT", "Unggah dokumen", "i-upload"], ["END_CONFIRMATION", "Pesan konfirmasi", "i-flag"],
  ];
  const ftype = (k) => FTYPES.find((x) => x[0] === k) || FTYPES[0];
  const hasOpts = (k) => ["SELECT", "RADIO", "CHECKBOX"].includes(k);
  const FB = { evId: null, pages: null, layout: "split", banner: null, cur: 0, open: null, saved: true };
  const fbLoad = (ev) => {
    const f = org().forms[ev.id] || (org().forms[ev.id] = { layout: "split", pages: [{ id: "p1", title: "Data diri", fields: [] }] });
    Object.assign(FB, { evId: ev.id, pages: clone(f.pages), layout: f.layout || ev.layout || "split", banner: f.banner || null, cur: 0, open: null, saved: true });
  };
  const fbDirty = () => {
    FB.saved = false;
    setDirty({ msg: "Perubahan form pendaftaran belum disimpan.", save: fbSave, discard: () => { FB.evId = null; } });
    const s = $("#fbState"); if (s) { s.textContent = "Belum disimpan"; s.parentElement.classList.add("is-dirty"); }
  };
  function fbSave() {
    const ev = curEvent();
    const empty = FB.pages.find((p) => !p.title.trim());
    if (empty) return "Setiap halaman form butuh judul.";
    const nolabel = FB.pages.flatMap((p) => p.fields).find((f) => !f.label.trim());
    if (nolabel) return "Ada field tanpa label. Isi labelnya dulu.";
    const badOpt = FB.pages.flatMap((p) => p.fields).find((f) => hasOpts(f.type) && !(f.options || []).length);
    if (badOpt) return `Field “${badOpt.label}” butuh minimal satu pilihan.`;
    org().forms[ev.id] = { layout: FB.layout, banner: FB.banner, pages: clone(FB.pages) };
    ev.layout = FB.layout;
    FB.saved = true; setDirty(null);
    addAudit("UPDATE_FORM_BUILDER", `Event: ${ev.slug}`, `Form pendaftaran disimpan: ${FB.pages.length} halaman, ${FB.pages.reduce((s, p) => s + p.fields.length, 0)} field, tata letak ${FB.layout}`);
    return true;
  }
  views["form-builder"] = {
    draw(el) {
      const ev = curEvent();
      if (!ev) { el.innerHTML = head("Form Builder", "Susun pertanyaan pendaftaran untuk event aktif.") + noEvent("Form Builder"); return; }
      if (!ent().canCustomForm) {
        el.innerHTML = head("Form Builder", `Formulir pendaftaran untuk ${esc(ev.name)}.`, evCtx(ev)) + lockPanel({
          title: "Form Builder belum termasuk di paket Anda",
          why: "Peserta tetap bisa mendaftar dengan form standar (nama, email, nomor telepon). Untuk menambah pertanyaan sendiri, halaman bertahap, atau unggah berkas, buka Form Builder.",
          unlock: `Tersedia di ${plansWith("canCustomForm").join(", ") || "paket lain"}.`,
          cta: `<button class="btn btn--primary" type="button" data-upgrade="canCustomForm">${icon("i-trend")}Ajukan upgrade paket</button>`,
          preview: `<div class="lockp__ghost" aria-hidden="true"><i></i><i></i><i></i></div>` });
        return;
      }
      if (FB.evId !== ev.id) fbLoad(ev);
      fbRender(el, ev);
    },
  };
  function fbRender(el, ev) {
    const page = FB.pages[FB.cur] || FB.pages[0];
    const nF = FB.pages.reduce((s, p) => s + p.fields.length, 0);
    const pagesHtml = FB.pages.map((p, i) => `<li class="fbpg${i === FB.cur ? " is-on" : ""}"><button class="fbpg__b" type="button" data-pg="${i}" aria-current="${i === FB.cur}"><em>${i + 1}</em><span><b>${esc(p.title || "Tanpa judul")}</b><small>${p.fields.length} field</small></span></button>` +
      `<span class="fbpg__a"><button class="icon-btn" type="button" data-pgup="${i}" aria-label="Naikkan halaman ${i + 1}"${i === 0 ? " disabled" : ""}>${icon("i-up")}</button><button class="icon-btn" type="button" data-pgdn="${i}" aria-label="Turunkan halaman ${i + 1}"${i === FB.pages.length - 1 ? " disabled" : ""}>${icon("i-down")}</button></span></li>`).join("");
    const fieldsHtml = page.fields.length ? page.fields.map((f, i) => fieldCard(f, i, page.fields.length)).join("") :
      `<div class="emptyst">${icon("i-form", "ic")}<b>Halaman ini masih kosong</b><span>Tambah field pertama dari tombol di bawah.</span></div>`;
    el.innerHTML = `<div class="ctx"><div><h2>Form Builder</h2><p>${evCtx(ev)}<span class="savest${FB.saved ? "" : " is-dirty"}"><i></i><span id="fbState">${FB.saved ? "Tersimpan" : "Belum disimpan"}</span></span></p></div>` +
      `<div class="ctx__r"><button class="btn btn--line" type="button" id="fbPrev">${icon("i-eye")}Pratinjau</button><button class="btn btn--primary" type="button" id="fbSave">${icon("i-check")}Simpan form</button></div></div>` +
      `<div class="fb"><aside class="stack">` +
      `<section class="card pad"><div class="pad__h"><div><h3>Halaman form</h3><p>${FB.pages.length} langkah · ${nF} field</p></div></div><ol class="fbpgs">${pagesHtml}</ol><button class="btn btn--line btn--sm fbadd" type="button" id="pgAdd">${icon("i-plus")}Tambah halaman</button></section>` +
      `<section class="card pad"><div class="pad__h"><div><h3>Tata letak</h3><p>Posisi kartu ringkasan acara.</p></div></div><div class="lays" role="radiogroup" aria-label="Tata letak kartu ringkasan">${[["split", "Kiri / Split"], ["hero", "Atas / Hero"], ["hidden", "Disembunyikan"]].map(([k, l]) => `<button type="button" role="radio" aria-checked="${FB.layout === k}" data-lay="${k}" class="lay lay--${k}"><span class="lay__pic" aria-hidden="true"><i></i><i></i></span><span>${l}</span></button>`).join("")}</div>` +
      `<div class="sec" style="margin:18px 0 8px">Poster / banner</div><label class="drop drop--img${FB.banner ? " has-file" : ""}" id="bnDrop"><input type="file" accept="image/*" class="sr-only">${FB.banner ? `<img src="${FB.banner.url}" alt="Banner event"><span class="drop__meta"><b>${esc(FB.banner.name)}</b><small>WebP ${Math.round(FB.banner.size / 1024)} KB · hemat ${FB.banner.saved}% · klik untuk ganti</small></span>` : `<span class="drop__in">${icon("i-image", "ic")}<b>Unggah poster</b><small>Dikonversi otomatis ke WebP</small></span>`}</label>${FB.banner ? `<button class="linkbtn" type="button" id="bnDel" style="margin-top:8px">${icon("i-trash", "ic")}Hapus banner</button>` : ""}</section></aside>` +
      `<section class="card pad fbmain"><div class="pad__h"><div class="fbtitle"><label class="sr-only" for="pgTitle">Judul halaman</label><input class="in in--title" id="pgTitle" value="${esc(page.title)}" maxlength="50" placeholder="Judul halaman"><p>Langkah ${FB.cur + 1} dari ${FB.pages.length}</p></div>` +
      `${FB.pages.length > 1 ? `<button class="btn btn--line btn--sm" type="button" id="pgDel">${icon("i-trash")}Hapus halaman</button>` : ""}</div>` +
      `<ul class="fields" id="fbFields">${fieldsHtml}</ul><div class="fbaddf"><button class="btn btn--soft" type="button" id="fAdd" aria-haspopup="menu" aria-expanded="false">${icon("i-plus")}Tambah field</button></div></section></div>`;
    syncSegs(el);
    bindFb(el, ev);
  }
  function fieldCard(f, i, n) {
    const [, tl, ic] = ftype(f.type), open = FB.open === f.id, end = f.type === "END_CONFIRMATION";
    return `<li class="fcard${open ? " is-open" : ""}" draggable="true" data-fid="${f.id}"><div class="fcard__h"><span class="fcard__grip" aria-hidden="true">${icon("i-grip", "ic")}</span><span class="tile">${icon(ic)}</span>` +
      `<button class="fcard__t" type="button" data-open="${f.id}" aria-expanded="${open}"><b>${esc(f.label || "Tanpa label")}</b><small>${tl}${f.required ? " · Wajib" : ""}${hasOpts(f.type) ? ` · ${(f.options || []).length} pilihan` : ""}</small></button>` +
      `<span class="fcard__a"><button class="icon-btn" type="button" data-up="${i}" aria-label="Naikkan field"${i === 0 ? " disabled" : ""}>${icon("i-up")}</button><button class="icon-btn" type="button" data-dn="${i}" aria-label="Turunkan field"${i === n - 1 ? " disabled" : ""}>${icon("i-down")}</button><button class="icon-btn" type="button" data-del="${f.id}" aria-label="Hapus field ${esc(f.label)}">${icon("i-trash")}</button></span></div>` +
      (open ? `<div class="fcard__b"><div class="field"><label for="fl-${f.id}">${end ? "Judul pesan" : "Label pertanyaan"}</label><input class="in" id="fl-${f.id}" data-k="label" value="${esc(f.label)}" maxlength="120"></div>` +
        (end ? "" : `<div class="two"><div class="field"><label for="fp-${f.id}">Placeholder</label><input class="in" id="fp-${f.id}" data-k="ph" value="${esc(f.ph)}" maxlength="80"></div><div class="field"><label for="ft-${f.id}">Tipe</label><select class="in" id="ft-${f.id}" data-k="type">${FTYPES.filter((x) => x[0] !== "END_CONFIRMATION").map(([k, l]) => `<option value="${k}"${k === f.type ? " selected" : ""}>${l}</option>`).join("")}</select></div></div>`) +
        `<div class="field"><label for="fd-${f.id}">${end ? "Isi pesan" : "Deskripsi bantuan"}</label><textarea class="in" id="fd-${f.id}" data-k="desc" style="min-height:72px" maxlength="240">${esc(f.desc)}</textarea></div>` +
        (hasOpts(f.type) ? `<div class="field"><label for="fo-${f.id}">Pilihan (satu per baris)</label><textarea class="in" id="fo-${f.id}" data-k="options" style="min-height:96px">${esc((f.options || []).join("\n"))}</textarea></div>` : "") +
        `<div class="fcard__row">${end ? "" : `<label class="mini-sw"><button class="sw" type="button" role="switch" aria-checked="${!!f.required}" data-req="${f.id}" aria-label="Wajib diisi"></button>Wajib diisi</label>`}` +
        `<label class="linkbtn fimg">${icon("i-image", "ic")}${f.img ? "Ganti gambar" : "Tambah gambar"}<input type="file" accept="image/*" class="sr-only" data-img="${f.id}"></label>${f.img ? `<img class="fimg__pv" src="${f.img}" alt="">` : ""}</div></div>` : "") + `</li>`;
  }
  function bindFb(el, ev) {
    const page = () => FB.pages[FB.cur];
    const rerender = () => { fbRender(el, ev); };
    const fieldOf = (id) => page().fields.find((x) => x.id === id);
    $("#fbSave", el).addEventListener("click", () => { const r = fbSave(); if (r !== true) { toast(r, "error"); return; } toast("Form pendaftaran tersimpan"); rerender(); refresh(); });
    $("#fbPrev", el).addEventListener("click", () => previewModal(ev));
    $("#pgTitle", el).addEventListener("input", (e) => { page().title = e.target.value; const b = $(`[data-pg="${FB.cur}"] b`, el); if (b) b.textContent = e.target.value || "Tanpa judul"; fbDirty(); });
    $("#pgAdd", el).addEventListener("click", () => {
      const endIdx = FB.pages.findIndex((p) => p.fields.some((f) => f.type === "END_CONFIRMATION"));
      const at = endIdx >= 0 ? endIdx : FB.pages.length;
      FB.pages.splice(at, 0, { id: uid("p"), title: `Halaman ${FB.pages.length + 1}`, fields: [] });
      FB.cur = at; fbDirty(); rerender(); $("#pgTitle", el).select();
    });
    if ($("#pgDel", el)) $("#pgDel", el).addEventListener("click", () => {
      const p = page();
      const kill = () => { FB.pages.splice(FB.cur, 1); FB.cur = Math.max(0, FB.cur - 1); fbDirty(); rerender(); toast(`Halaman “${p.title}” dihapus`, "info"); };
      if (p.fields.length) confirmDlg({ title: "Hapus halaman ini?", submit: "Hapus halaman", body: `<p>Halaman <b>${esc(p.title)}</b> beserta ${p.fields.length} field di dalamnya akan dihapus dari form. Perubahan baru permanen setelah Anda menekan Simpan form.</p>`, onOk: kill });
      else kill();
    });
    $("#bnDrop input", el).addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (!f.type.startsWith("image/")) { toast("Pilih file gambar.", "error"); return; }
      try {
        const img = await createImageBitmap(f);
        const w = Math.min(1600, img.width), h = Math.round(img.height * (w / img.width));
        const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
        let url = c.toDataURL("image/webp", 0.82);
        const webp = url.startsWith("data:image/webp");
        if (!webp) url = c.toDataURL("image/jpeg", 0.85);
        const size = Math.round((url.length - url.indexOf(",") - 1) * 0.75);
        FB.banner = { url, name: f.name.replace(/\.\w+$/, webp ? ".webp" : ".jpg"), size, saved: Math.max(0, Math.round((1 - size / f.size) * 100)) };
        fbDirty(); rerender();
        toast(webp ? `Banner dikonversi ke WebP (${Math.round(size / 1024)} KB)` : "Browser ini belum bisa membuat WebP; disimpan sebagai JPG.", webp ? "success" : "warning");
      } catch { toast("Gambar tidak bisa dibaca. Coba file lain.", "error"); }
    });
    if ($("#bnDel", el)) $("#bnDel", el).addEventListener("click", () => { FB.banner = null; fbDirty(); rerender(); });
    $("#fAdd", el).addEventListener("click", (e) => {
      e.stopPropagation();
      togglePop($("#scPop"), e.currentTarget, `<h5>Tipe field</h5><div class="ftypes">${FTYPES.map(([k, l, ic]) => `<button class="opt" type="button" data-ftype="${k}"><span class="tile">${icon(ic)}</span><span>${l}</span></button>`).join("")}</div>`);
      $("#scPop").onclick = (ev2) => {
        const b = ev2.target.closest("[data-ftype]"); if (!b) return;
        closePop();
        const k = b.dataset.ftype, f = { id: uid("f"), type: k, label: k === "END_CONFIRMATION" ? "Terima kasih, pendaftaran terkirim" : ftype(k)[1], ph: "", desc: "", required: false, ...(hasOpts(k) ? { options: ["Pilihan 1", "Pilihan 2"] } : {}) };
        const p = page(), endAt = p.fields.findIndex((x) => x.type === "END_CONFIRMATION");
        if (k !== "END_CONFIRMATION" && endAt >= 0) p.fields.splice(endAt, 0, f); else p.fields.push(f);
        FB.open = f.id; fbDirty(); rerender();
        const inp = $(`#fl-${f.id}`, el); if (inp) { inp.focus(); inp.select(); }
      };
    });
    el.onclick = (e) => {
      const b = e.target.closest("button"); if (!b || !el.contains(b)) return;
      const d = b.dataset;
      if (d.pg !== undefined) { FB.cur = Number(d.pg); FB.open = null; rerender(); }
      else if (d.pgup !== undefined || d.pgdn !== undefined) {
        const i = Number(d.pgup ?? d.pgdn), j = d.pgup !== undefined ? i - 1 : i + 1;
        [FB.pages[i], FB.pages[j]] = [FB.pages[j], FB.pages[i]]; FB.cur = j; fbDirty(); rerender();
      } else if (d.lay) { FB.layout = d.lay; fbDirty(); rerender(); }
      else if (d.open) { FB.open = FB.open === d.open ? null : d.open; rerender(); const inp = $(`#fl-${d.open}`, el); if (inp) inp.focus(); }
      else if (d.up !== undefined || d.dn !== undefined) {
        const fs = page().fields, i = Number(d.up ?? d.dn), j = d.up !== undefined ? i - 1 : i + 1;
        [fs[i], fs[j]] = [fs[j], fs[i]]; fbDirty(); rerender();
        const nb = $(`[data-${d.up !== undefined ? "up" : "dn"}="${j}"]`, el); if (nb && !nb.disabled) nb.focus();
      } else if (d.del) {
        const f = fieldOf(d.del);
        page().fields = page().fields.filter((x) => x.id !== d.del); fbDirty(); rerender();
        toast(`Field “${f.label}” dihapus. Tekan Simpan form untuk menyimpan.`, "info");
      } else if (d.req) { const f = fieldOf(d.req); f.required = !f.required; b.setAttribute("aria-checked", String(f.required)); fbDirty(); const s = $(`[data-open="${f.id}"] small`, el); if (s) s.textContent = `${ftype(f.type)[1]}${f.required ? " · Wajib" : ""}`; }
    };
    el.oninput = (e) => {
      const k = e.target.dataset.k; if (!k) return;
      const f = fieldOf(e.target.closest("[data-fid]").dataset.fid);
      if (k === "options") f.options = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
      else if (k !== "type") f[k] = e.target.value;
      if (k === "label") { const b = $(`[data-open="${f.id}"] b`, el); if (b) b.textContent = f.label || "Tanpa label"; }
      fbDirty();
    };
    el.onchange = (e) => {
      if (e.target.dataset.k === "type") { const f = fieldOf(e.target.closest("[data-fid]").dataset.fid); f.type = e.target.value; if (hasOpts(f.type) && !f.options) f.options = ["Pilihan 1", "Pilihan 2"]; fbDirty(); rerender(); }
      if (e.target.dataset.img) {
        const file = e.target.files[0], f = fieldOf(e.target.dataset.img); if (!file) return;
        const r = new FileReader(); r.onload = () => { f.img = r.result; fbDirty(); rerender(); }; r.readAsDataURL(file);
      }
    };
    // Seret untuk mengurutkan field (mouse); tombol naik/turun tetap tersedia untuk keyboard & layar sentuh.
    let dragId = null;
    $$(".fcard", el).forEach((li) => {
      li.addEventListener("dragstart", (e) => { if (e.target.closest("input, textarea, select")) { e.preventDefault(); return; } dragId = li.dataset.fid; li.classList.add("is-drag"); e.dataTransfer.effectAllowed = "move"; });
      li.addEventListener("dragend", () => { li.classList.remove("is-drag"); $$(".fcard", el).forEach((x) => x.classList.remove("is-over")); });
      li.addEventListener("dragover", (e) => { e.preventDefault(); if (li.dataset.fid !== dragId) li.classList.add("is-over"); });
      li.addEventListener("dragleave", () => li.classList.remove("is-over"));
      li.addEventListener("drop", (e) => {
        e.preventDefault(); const fs = page().fields;
        const from = fs.findIndex((x) => x.id === dragId), to = fs.findIndex((x) => x.id === li.dataset.fid);
        if (from < 0 || to < 0 || from === to) return;
        fs.splice(to, 0, fs.splice(from, 1)[0]); fbDirty(); rerender();
      });
    });
  }
  function previewModal(ev) {
    let step = 0, device = "desktop";
    const vals = {};
    const fieldHtml = (f) => {
      const id = "pv-" + f.id, req = f.required ? ` <i class="req">*</i>` : "";
      const help = f.desc ? `<small>${esc(f.desc)}</small>` : "";
      const img = f.img ? `<img class="pvf__img" src="${f.img}" alt="">` : "";
      const v = vals[f.id] ?? "";
      switch (f.type) {
        case "END_CONFIRMATION": return `<div class="pvend">${icon("i-check", "ic")}<b>${esc(f.label)}</b><span>${esc(f.desc)}</span></div>`;
        case "TEXTAREA": return `<div class="field">${img}<label for="${id}">${esc(f.label)}${req}</label><textarea class="in" id="${id}" data-f="${f.id}" placeholder="${esc(f.ph)}">${esc(v)}</textarea>${help}</div>`;
        case "SELECT": return `<div class="field">${img}<label for="${id}">${esc(f.label)}${req}</label><select class="in" id="${id}" data-f="${f.id}"><option value="">${esc(f.ph || "Pilih…")}</option>${(f.options || []).map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>${help}</div>`;
        case "RADIO": case "CHECKBOX": return `<fieldset class="field pvopts">${img}<legend>${esc(f.label)}${req}</legend>${(f.options || []).map((o) => `<label><input type="${f.type === "RADIO" ? "radio" : "checkbox"}" name="${id}" data-f="${f.id}" value="${esc(o)}"${(Array.isArray(v) ? v.includes(o) : v === o) ? " checked" : ""}>${esc(o)}</label>`).join("")}${help}</fieldset>`;
        case "FILE_IMAGE": case "FILE_DOCUMENT": return `<div class="field">${img}<span class="lab">${esc(f.label)}${req}</span><label class="drop drop--sm"><input type="file" class="sr-only" data-f="${f.id}" accept="${f.type === "FILE_IMAGE" ? "image/*" : ".pdf,.doc,.docx"}"><span class="drop__in">${icon("i-upload", "ic")}<b>${v ? esc(v) : "Pilih file"}</b></span></label>${help}</div>`;
        default: return `<div class="field">${img}<label for="${id}">${esc(f.label)}${req}</label><input class="in" id="${id}" data-f="${f.id}" type="${{ EMAIL: "email", PHONE: "tel", NUMBER: "number", DATE: "date" }[f.type] || "text"}" placeholder="${esc(f.ph)}" value="${esc(v)}">${help}</div>`;
      }
    };
    const render = (form) => {
      const p = FB.pages[step], last = step === FB.pages.length - 1;
      const sum = `<div class="pvsum">${FB.banner ? `<img src="${FB.banner.url}" alt="">` : `<div class="pvsum__ph">${icon("i-image", "ic")}</div>`}<div><b>${esc(ev.name)}</b><span>${icon("i-cal")}${evDT(ev.start)}</span><span>${icon("i-pin")}${esc(ev.venue || "Lokasi belum diatur")}</span></div></div>`;
      $("#pvStage", form).className = `pv pv--${FB.layout} pv--${device}`;
      $("#pvStage", form).innerHTML = (FB.layout === "hidden" ? "" : sum) + `<div class="pvform"><ol class="pvsteps">${FB.pages.map((x, i) => `<li class="${i < step ? "done" : i === step ? "on" : ""}"><em>${i < step ? icon("i-check") : i + 1}</em><span>${esc(x.title)}</span></li>`).join("")}</ol>` +
        `<h4>${esc(p.title)}</h4><div class="stack-s">${p.fields.map(fieldHtml).join("") || `<p class="hint">Halaman ini belum punya field.</p>`}</div><p class="err" id="pvErr"></p>` +
        `<div class="pvnav">${step > 0 ? `<button class="btn btn--line btn--sm" type="button" data-pv="-1">${icon("i-back")}Kembali</button>` : "<span></span>"}${last ? `<button class="btn btn--line btn--sm" type="button" data-pv="0">${icon("i-refresh")}Ulangi pratinjau</button>` : `<button class="btn btn--primary btn--sm" type="button" data-pv="1">Lanjut${icon("i-arrow")}</button>`}</div></div>`;
    };
    modal({
      title: "Pratinjau form pendaftaran", wide: true, noFooter: true,
      body: `<div class="pvbar">${segHtml("pvDev", "Ukuran layar", [["desktop", "Desktop"], ["mobile", "Ponsel"]], device, "seg--sm")}<span class="hint">Pratinjau tidak menyimpan data. Tata letak: ${{ split: "Kiri / Split", hero: "Atas / Hero", hidden: "Kartu disembunyikan" }[FB.layout]}.</span></div><div id="pvStage"></div>`,
      onOpen(form) {
        render(form);
        form.addEventListener("input", (e) => { const id = e.target.dataset.f; if (!id) return; if (e.target.type === "checkbox") { const all = $$(`[data-f="${id}"]:checked`, form).map((x) => x.value); vals[id] = all; } else if (e.target.type === "file") vals[id] = e.target.files[0] ? e.target.files[0].name : ""; else vals[id] = e.target.value; });
        form.addEventListener("click", (e) => {
          const d = e.target.closest("[data-pv]"), sg = e.target.closest("#pvDev button");
          if (sg) { device = sg.dataset.k; $$("#pvDev button", form).forEach((x) => x.setAttribute("aria-checked", String(x === sg))); moveThumb($("#pvDev", form)); render(form); return; }
          if (!d) return;
          const dir = Number(d.dataset.pv);
          if (dir === 1) {
            const miss = FB.pages[step].fields.find((f) => f.required && f.type !== "END_CONFIRMATION" && !(Array.isArray(vals[f.id]) ? vals[f.id].length : String(vals[f.id] ?? "").trim()));
            if (miss) { $("#pvErr", form).textContent = `“${miss.label}” wajib diisi.`; const inp = $(`[data-f="${miss.id}"]`, form); if (inp) inp.focus(); return; }
          }
          step = dir === 0 ? 0 : Math.max(0, Math.min(FB.pages.length - 1, step + dir));
          render(form);
        });
      },
    });
  }

  /* ═════════ PESERTA ═════════ */
  const AQ = { f: "all", q: "" };
  const attState = (a) => (a.status !== "TERBIT" ? a.status : ckOf(a) ? "HADIR" : "BELUM");
  const stChip = (a) => ({ TERBIT: `<span class="chip">TERBIT</span>`, MENUNGGU: `<span class="chip chip--warn">MENUNGGU</span>`, DIBATALKAN: `<span class="chip chip--bad">DIBATALKAN</span>` }[a.status]);
  views.attendees = {
    mount(el) {
      const ev = curEvent();
      if (!ev) { el.innerHTML = head("Peserta", "Daftar peserta event aktif.") + noEvent("Daftar peserta"); el.dataset.empty = "1"; return; }
      delete el.dataset.empty;
      const exp = ent().canExportExcel;
      el.innerHTML = head("Peserta", `Data pendaftar ${evCtx(ev)}`, `<button class="btn ${exp ? "btn--line" : "btn--line is-locked"}" type="button" id="atExp">${icon(exp ? "i-download" : "i-lock")}Ekspor Excel (.xlsx)</button>`) +
        `<section class="card kpis kpis--sm" id="atKpi" aria-label="Ringkasan peserta"></section>` +
        `<div class="toolbar" id="atBar" style="margin-top:20px"></div><div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>Peserta</th><th>Kode tiket</th><th>Kategori</th><th>Status tiket</th><th>Check-in</th><th class="act"><span class="sr-only">Aksi</span></th></tr></thead><tbody id="atBody"></tbody></table></div><div class="foot-note"><span id="atCount"></span><span>Klik baris untuk melihat jawaban form</span></div></div>`;
      $("#atBar", el).innerHTML = segHtml("atSeg", "Filter peserta", [["all", "Semua"], ["HADIR", "Hadir"], ["BELUM", "Belum hadir"], ["MENUNGGU", "Menunggu persetujuan"]], AQ.f) + searchHtml("atQ", "Cari nama, email, atau kode tiket…");
      $("#atQ", el).value = AQ.q;
      $("#atQ", el).addEventListener("input", (e) => { AQ.q = e.target.value; views.attendees.update(el); });
      el.onclick = async (e) => {
        const b = e.target.closest("button, tr[data-aid]"); if (!b) return;
        if (b.id === "atExp") { if (!ent().canExportExcel) { upgradeModal("canExportExcel"); return; } exportXlsx(b); return; }
        if (b.dataset.k && b.closest("#atSeg")) { AQ.f = b.dataset.k; $$("#atSeg button", el).forEach((x) => x.setAttribute("aria-checked", String(x === b))); moveThumb($("#atSeg", el)); views.attendees.update(el); return; }
        const id = b.dataset.aid || b.dataset.det; if (id) attModal(org().attendees.find((a) => a.id === id));
      };
      el.onkeydown = (e) => { if (e.key === "Enter" && e.target.matches("tr[data-aid]")) attModal(org().attendees.find((a) => a.id === e.target.dataset.aid)); };
    },
    update(el) {
      const ev = curEvent();
      if (!ev || el.dataset.empty) { views.attendees.mount(el); if (!ev) return; }
      if (!$("#atBody", el) || el.dataset.ev !== ev.id) { el.dataset.ev = ev.id; views.attendees.mount(el); }
      const all = evAtt(ev), issued = all.filter((a) => a.status === "TERBIT"), inn = issued.filter((a) => ckOf(a)).length, wait = all.filter((a) => a.status === "MENUNGGU").length;
      $("#atKpi", el).innerHTML = [["i-users", "Pendaftar", fmt.format(all.length), `dari kapasitas ${fmt.format(ev.cap)}`], ["i-ticket", "Tiket terbit", fmt.format(issued.length), "terkirim ke email"], ["i-check", "Sudah hadir", fmt.format(inn), issued.length ? `${Math.round((inn / issued.length) * 100)}% dari tiket terbit` : "-"], ["i-clock", "Menunggu persetujuan", fmt.format(wait), wait ? "perlu ditinjau" : "tidak ada antrean"]]
        .map(([ic, l, v, n]) => `<div class="kpi"><div class="kpi__l">${icon(ic)}${l}</div><div class="kpi__v num">${v}</div><div class="kpi__d">${n}</div></div>`).join("");
      const q = AQ.q.trim().toLowerCase();
      const rows = all.filter((a) => (AQ.f === "all" || attState(a) === AQ.f) && (!q || [a.name, a.email, a.code].some((s) => s.toLowerCase().includes(q))));
      $("#atBody", el).innerHTML = rows.length ? rows.map((a) => {
        const c = ckOf(a);
        return `<tr data-aid="${a.id}" tabindex="0" class="rowlink"><td><div class="who"><span class="avatar">${initials(a.name)}</span><div class="cell2"><b>${esc(a.name)}</b><small>${esc(a.email)}</small></div></div></td><td class="mono">${a.code}</td><td>${a.cat === "VIP" ? `<span class="chip chip--dark">VIP</span>` : `<span class="chip chip--mute">Regular</span>`}</td><td>${stChip(a)}</td>` +
          `<td>${c ? `<div class="cell2"><b class="okt">${icon("i-check")}${hhmm(c.at)}</b><small>${esc(c.gate)}</small></div>` : `<span class="muted">${a.status === "TERBIT" ? "Belum" : "-"}</span>`}</td><td class="act"><button class="btn btn--line btn--sm" type="button" data-det="${a.id}">Detail</button></td></tr>`;
      }).join("") : `<tr class="empty-row"><td colspan="6">${all.length ? "Tidak ada peserta pada filter ini." : "Belum ada pendaftar. Bagikan QR pendaftaran dari halaman Event Saya."}</td></tr>`;
      const labels = { all: `Semua (${all.length})`, HADIR: `Hadir (${inn})`, BELUM: `Belum hadir (${issued.length - inn})`, MENUNGGU: `Menunggu (${wait})` };
      $$("#atSeg button", el).forEach((x) => { x.textContent = labels[x.dataset.k]; });
      moveThumb($("#atSeg", el));
      $("#atCount", el).textContent = `${rows.length} dari ${all.length} peserta`;
    },
  };
  function attModal(a) {
    const ev = org().events.find((e) => e.id === a.event), c = ckOf(a), form = org().forms[a.event];
    const ansMap = { "Instansi / perusahaan": a.answers.org, Jabatan: a.answers.role, "Ukuran kaos": a.answers.size, "Topik yang diminati": (a.answers.topics || []).join(", ") || "-", "Nama lengkap": a.name, Email: a.email, "Nomor WhatsApp": a.phone };
    const answers = form ? form.pages.flatMap((p) => p.fields.filter((f) => f.type !== "END_CONFIRMATION").map((f) => [p.title, f.label, ansMap[f.label] ?? "-"])) : [];
    const actions = a.status === "MENUNGGU" ? { submit: "Setujui & kirim e-tiket", tone: "ok" } : a.status === "TERBIT" && !c ? { submit: "Check-in manual", tone: "primary" } : { submit: "Tutup", tone: "primary" };
    modal({
      title: "Detail peserta", wide: true, cancel: actions.submit === "Tutup" ? "" : "Tutup", ...actions,
      extra: a.status === "MENUNGGU" ? { label: "Tolak pendaftaran", onClick: () => { a.status = "DIBATALKAN"; addAudit("TOLAK_PENDAFTARAN", a.code, `Pendaftaran ${a.name} ditolak`); toast(`Pendaftaran ${a.name} ditolak`, "warning"); refresh(); } } : null,
      body: `<div class="prof"><span class="avatar avatar--lg">${initials(a.name)}</span><div><h4>${esc(a.name)}</h4><span>${esc(a.email)} · ${esc(a.phone)}</span><div class="row" style="margin-top:8px">${stChip(a)}${a.cat === "VIP" ? `<span class="chip chip--dark">VIP</span>` : `<span class="chip chip--mute">Regular</span>`}<span class="chip chip--mute mono">${a.code}</span></div></div></div>` +
        `<div class="split2"><div class="stack-s"><div class="sec">Jawaban form pendaftaran</div><dl class="answers">${answers.map(([pg, l, v]) => `<div><dt>${esc(l)}<small>${esc(pg)}</small></dt><dd>${esc(v)}</dd></div>`).join("") || `<p class="hint">Form event ini belum punya pertanyaan.</p>`}</dl></div>` +
        `<div class="stack-s"><div class="sec">Tiket &amp; kehadiran</div><dl class="kv kv--plain"><div><dt>Event</dt><dd>${esc(ev.name)}</dd></div><div><dt>Mendaftar</dt><dd>${when(a.registered)} WIB</dd></div><div><dt>Check-in</dt><dd>${c ? `${hhmm(c.at)} · ${esc(c.gate)} · ${{ GUN: "Barcode gun", CAMERA: "Kamera QR", FACE: "Wajah", MANUAL: "Manual" }[c.mode] || c.mode}` : "Belum"}</dd></div></dl>` +
        (a.status === "TERBIT" && !c ? `<div class="field"><label for="mcGate">Gerbang untuk check-in manual</label><select class="in" id="mcGate" name="gate">${GATES.map((g) => `<option>${g}</option>`).join("")}</select><span class="hint">Pakai kalau QR peserta rusak atau HP-nya mati. Tercatat di log audit.</span></div>` : "") +
        `<button class="linkbtn" type="button" id="cpCode">${icon("i-copy", "ic")}Salin kode tiket</button></div></div>`,
      onOpen(f) { $("#cpCode", f).addEventListener("click", () => copy(a.code, "Kode tiket disalin")); },
      onSubmit(fd) {
        if (a.status === "MENUNGGU") { a.status = "TERBIT"; addAudit("SETUJUI_PENDAFTARAN", a.code, `Pendaftaran ${a.name} disetujui, e-tiket dikirim ke ${a.email}`); toast(`E-tiket dikirim ke ${a.email}`); refresh(); }
        else if (a.status === "TERBIT" && !c) { const gate = fd.get("gate"); ST.setCheckin(a.code, { at: new Date().toISOString(), gate, mode: "MANUAL" }); addAudit("CHECKIN_TIKET_GERBANG", a.code, `Check-in manual ${a.name} di ${gate}`); toast(`${a.name} tercatat hadir di ${gate}`); refresh(); }
      },
    });
  }
  async function exportXlsx(btn) {
    const ev = curEvent(), list = evAtt(ev);
    const rows = list.map((a) => { const c = ckOf(a); return { "Kode tiket": a.code, Nama: a.name, Email: a.email, Telepon: a.phone, Kategori: a.cat, "Status tiket": a.status, Instansi: a.answers.org, Jabatan: a.answers.role, "Ukuran kaos": a.answers.size, "Topik diminati": (a.answers.topics || []).join(", "), "Waktu daftar (WIB)": when(a.registered), "Check-in (WIB)": c ? when(c.at) : "", Gerbang: c ? c.gate : "" }; });
    const name = `peserta-${ev.slug}-${new Date().toISOString().slice(0, 10)}`;
    await btnBusy(btn, "Menyiapkan…", 200);
    try {
      await loadScript(LIB.xlsx);
      const ws = window.XLSX.utils.json_to_sheet(rows), wb = window.XLSX.utils.book_new();
      ws["!cols"] = Object.keys(rows[0] || { a: 1 }).map((k) => ({ wch: Math.max(12, k.length + 2) }));
      window.XLSX.utils.book_append_sheet(wb, ws, "Peserta");
      window.XLSX.writeFile(wb, name + ".xlsx");
      toast(`${rows.length} peserta diekspor ke ${name}.xlsx`);
    } catch {
      const keys = Object.keys(rows[0] || {}), csv = [keys.join(","), ...rows.map((r) => keys.map((k) => `"${String(r[k]).replace(/"/g, '""')}"`).join(","))].join("\n");
      download(URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })), name + ".csv");
      toast("Library Excel gagal dimuat; data diunduh sebagai CSV.", "warning");
    }
    addAudit("EKSPOR_PESERTA", `Event: ${ev.slug}`, `${rows.length} data peserta diekspor`);
  }

  /* ═════════ SCANNER (hub) + popover Scan QR di sidebar ═════════ */
  const SC = { gate: GATES[0], mode: "CAMERA", last: null };
  const scanUrl = (ev, mode = SC.mode, gate = SC.gate) => `scan.html?event=${ev.id}&gate=${encodeURIComponent(gate)}&mode=${mode}`;
  const MODES = () => [
    ["GUN", "i-barcode", "Barcode gun", "Untuk alat scanner fisik USB/Bluetooth. Input fokus otomatis.", true],
    ["CAMERA", "i-camera", "Kamera QR", "Pakai kamera HP atau tablet petugas.", true],
    ["FACE", "i-face", "Face recognition", canFace() ? "Cocokkan wajah dengan dataset peserta." : "Butuh add-on Face Recognition.", canFace()],
  ];
  const recentScans = (ev, n = 12) => evAtt(ev).map((a) => ({ a, c: ckOf(a) })).filter((x) => x.c).sort((x, y) => Date.parse(y.c.at) - Date.parse(x.c.at)).slice(0, n);
  function doCheck(ev, raw) {
    const code = raw.trim().toUpperCase(); if (!code) return;
    const a = evAtt(ev).find((x) => x.code === code);
    if (!a) SC.last = { k: "bad", title: "Kode tidak dikenali", sub: `${code} bukan tiket ${ev.name}` };
    else if (a.status !== "TERBIT") SC.last = { k: "bad", title: a.status === "MENUNGGU" ? "Tiket belum disetujui" : "Tiket dibatalkan", sub: `${a.name} · ${a.code}` };
    else if (ckOf(a)) SC.last = { k: "dup", title: "Tiket sudah dipakai", sub: `${a.name} masuk ${hhmm(ckOf(a).at)} di ${ckOf(a).gate}` };
    else {
      ST.setCheckin(a.code, { at: new Date().toISOString(), gate: SC.gate, mode: "MANUAL" });
      SC.last = { k: "ok", title: "Check-in berhasil", sub: `${a.name} · ${a.cat} · ${SC.gate}` };
      addAudit("CHECKIN_TIKET_GERBANG", a.code, `Check-in tiket ${a.name} di ${SC.gate}`);
    }
    refresh();
    const i = $("#scIn"); if (i) { i.value = ""; i.focus(); }
  }
  views.scanner = {
    draw(el) {
      const ev = curEvent();
      if (!ev) { el.innerHTML = head("Scanner", "Check-in peserta di gerbang.") + noEvent("Scanner"); return; }
      if (!ent().canScanQR) {
        el.innerHTML = head("Scanner", "Check-in peserta di gerbang.", evCtx(ev)) + lockPanel({ title: "Scanner gerbang terkunci", why: "Paket Anda belum termasuk aplikasi scanner untuk petugas. Peserta tetap menerima e-tiket QR, tapi check-in belum bisa dicatat.", unlock: `Tersedia di ${plansWith("canScanQR").join(", ")}.`, cta: `<button class="btn btn--primary" type="button" data-upgrade="canScanQR">${icon("i-trend")}Ajukan upgrade paket</button>` });
        return;
      }
      const issued = evAtt(ev).filter((a) => a.status === "TERBIT"), inn = issued.filter((a) => ckOf(a)).length;
      const r = SC.last;
      const vf = r ? `<div class="vf is-${r.k === "ok" ? "ok" : "bad"}" role="status"><div class="vf__in">${icon(r.k === "ok" ? "i-check" : r.k === "dup" ? "i-alert" : "i-x", "ic")}<strong>${esc(r.title)}</strong><span>${esc(r.sub)}</span></div></div>`
        : `<div class="vf"><div class="vf__in">${icon("i-barcode", "ic")}<span>Ketik atau tempel kode tiket, lalu tekan Enter</span></div></div>`;
      const recent = recentScans(ev, 8);
      const sugg = [...issued.filter((a) => !ckOf(a)).slice(0, 3), issued.find((a) => ckOf(a))].filter(Boolean);
      el.innerHTML = head("Scanner gerbang", `Siapkan perangkat petugas untuk ${evCtx(ev)}`, `<span class="chip chip--ok">${icon("i-radio")}${inn} dari ${issued.length} hadir</span>`) +
        `<div class="scangrid"><section class="card pad launch"><div class="pad__h"><div><h3>Luncurkan scanner layar penuh</h3><p>Buka di HP, tablet, atau laptop petugas. Satu perangkat untuk satu gerbang.</p></div><span class="chip chip--ok">PWA</span></div>` +
        `<div class="field"><label for="scGate">Gerbang</label><select class="in" id="scGate">${GATES.map((g) => `<option${g === SC.gate ? " selected" : ""}>${g}</option>`).join("")}</select></div>` +
        `<div class="sec" style="margin:16px 0 8px">Mode check-in</div><div class="modes" role="radiogroup" aria-label="Mode check-in">${MODES().map(([k, ic, l, d, ok]) => `<button type="button" role="radio" class="mode${ok ? "" : " is-locked"}" aria-checked="${SC.mode === k}" data-mode="${k}"${ok ? "" : ' aria-disabled="true"'}><span class="tile">${icon(ok ? ic : "i-lock", "ic")}</span><b>${l}</b><small>${d}</small></button>`).join("")}</div>` +
        `<div class="launch__go"><a class="btn btn--primary" id="scGo" href="${scanUrl(ev)}" target="_blank" rel="noopener">${icon("i-ext")}Buka scanner</a><button class="btn btn--line" type="button" id="scCopy">${icon("i-copy")}Salin tautan petugas</button></div></section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Check-in cepat dari dashboard</h3><p>${esc(SC.gate)} · untuk meja registrasi atau tiket yang tidak terbaca kamera</p></div></div>${vf}` +
        `<form class="scanform" id="scForm" autocomplete="off"><label class="sr-only" for="scIn">Kode tiket</label><input class="in" id="scIn" placeholder="${sugg[0] ? sugg[0].code : "NTS-2026-0001"}" maxlength="24"><button class="btn btn--primary" type="submit">${icon("i-scan")}Check-in</button></form>` +
        `<div class="suggest"><span class="hint">Coba:</span>${sugg.map((a) => `<button type="button" data-code="${a.code}">${a.code}</button>`).join("")}<button type="button" data-code="XYZ-0000">XYZ-0000</button></div></section></div>` +
        `<section class="card pad" style="margin-top:20px"><div class="pad__h"><div><h3>Riwayat scan terbaru</h3><p>Dari semua perangkat petugas · diperbarui langsung</p></div><a class="linkbtn" href="#radar">Buka Radar Gerbang ${icon("i-arrow", "ic")}</a></div>` +
        (recent.length ? `<ul class="feed">${recent.map(({ a, c }) => `<li><span class="feed__ic">${icon({ GUN: "i-barcode", FACE: "i-face", MANUAL: "i-edit" }[c.mode] || "i-camera")}</span><div><b>${esc(a.name)}</b><small class="mono">${a.code}</small></div><span class="muted">${esc(c.gate)}</span><time>${hhmm(c.at)}</time></li>`).join("")}</ul>` : `<div class="emptyst">${icon("i-scan", "ic")}<b>Belum ada scan</b><span>Riwayat muncul begitu petugas mulai memindai.</span></div>`) + `</section>`;
      $("#scForm", el).addEventListener("submit", (e) => { e.preventDefault(); doCheck(ev, $("#scIn", el).value); });
      $("#scGate", el).addEventListener("change", (e) => { SC.gate = e.target.value; $("#scGo", el).href = scanUrl(ev); views.scanner.draw(el); });
      $("#scCopy", el).addEventListener("click", () => copy(new URL(scanUrl(ev), location.href).href, "Tautan scanner disalin. Kirim ke petugas gerbang."));
      el.onclick = (e) => {
        const m = e.target.closest("[data-mode]"), c = e.target.closest("[data-code]");
        if (m) { if (m.classList.contains("is-locked")) { addonModal("FACE_RECOGNITION"); return; } SC.mode = m.dataset.mode; $$("[data-mode]", el).forEach((x) => x.setAttribute("aria-checked", String(x === m))); $("#scGo", el).href = scanUrl(ev); }
        if (c) doCheck(ev, c.dataset.code);
      };
    },
  };
  // "Scan QR" di sidebar membuka popover peluncur, bukan langsung tab baru.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('#nav a[href^="scan.html"]');
    if (!a) return;
    e.preventDefault();
    const ev = curEvent();
    if (!ev) { toast("Buat event dulu sebelum membuka scanner.", "warning"); return; }
    togglePop($("#scPop"), a, `<h5>Luncurkan scanner</h5><p class="pop__p">${esc(ev.name)}</p>` +
      `<label class="pop__f"><span>Gerbang</span><select class="in" id="ppGate">${GATES.map((g) => `<option${g === SC.gate ? " selected" : ""}>${g}</option>`).join("")}</select></label>` +
      MODES().map(([k, ic, l, , ok]) => `<button class="opt" type="button" data-pmode="${k}"${ok ? "" : ' aria-disabled="true"'}><span class="tile">${icon(ok ? ic : "i-lock")}</span><span>${l}${ok ? "" : "<small>Terkunci · butuh add-on</small>"}</span>${icon("i-ext", "ic ck")}</button>`).join("") +
      `<div class="sep"></div><a class="opt" href="#scanner">${icon("i-sliders", "ic")}<span>Atur di halaman Scanner</span></a>`);
    $("#scPop").onclick = (ev2) => {
      const b = ev2.target.closest("[data-pmode]"); if (!b) return;
      if (b.getAttribute("aria-disabled")) { closePop(); addonModal("FACE_RECOGNITION"); return; }
      SC.gate = $("#ppGate").value; SC.mode = b.dataset.pmode; closePop();
      window.open(scanUrl(ev), "_blank", "noopener");
    };
  });

  /* ═════════ GAMES & INTERAKSI ═════════ */
  const GAMES = [
    { k: "quiz", ids: ["SPEED_QUIZ"], label: "Speed Quiz", ic: "i-bolt", screen: "quiz" },
    { k: "bingo", ids: ["PHOTO_BINGO", "PHOTO_WALL"], label: "Photo Bingo / Wall", ic: "i-image", screen: "bingo" },
    { k: "lucky", ids: ["SPIN_WHEEL"], label: "Lucky Draw", ic: "i-gift", screen: "luckydraw" },
    { k: "hunt", ids: ["PHOTO_HUNT"], label: "Photo Hunt", ic: "i-camera", screen: "photohunt" },
  ];
  const owned = (g) => g.ids.some(hasAddon);
  const G = { tab: null, bingoTab: "set" };
  const gState = (ev) => {
    const o = org();
    if (!o.games[ev.id]) o.games[ev.id] = { quiz: { state: "idle", current: 0, endsAt: null, questions: [], scores: [] }, bingo: { grid: 3, mode: "line", missions: D.BINGO_PRESET.slice(0, 9).map((m) => ({ ...m })), players: [] }, lucky: { prizes: [], winners: [] }, hunt: { on: false, subs: [] } };
    return o.games[ev.id];
  };
  const saveG = (ev) => ST.setGames(ev.id, gState(ev));
  let quizTimer = null;
  views.games = {
    draw(el, anim, params) {
      const ev = curEvent();
      clearInterval(quizTimer);
      if (!ev) { el.innerHTML = head("Games &amp; Interaksi", "Modul interaktif panggung.") + noEvent("Games"); return; }
      const ownedG = GAMES.filter(owned);
      if (!ownedG.length) {
        el.innerHTML = head("Games &amp; Interaksi", "Modul interaktif untuk panggung dan booth.", evCtx(ev)) + lockPanel({ title: "Belum ada add-on game yang aktif", why: "Hidupkan suasana acara dengan kuis panggung, photo bingo, undian doorprize, atau photo hunt. Pilih add-on yang cocok dengan acara Anda.", unlock: "", cta: `<button class="btn btn--primary" type="button" data-buy="">${icon("i-plus")}Pilih add-on game</button>` });
        return;
      }
      const want = params[0] || G.tab;
      G.tab = GAMES.find((g) => g.k === want) ? want : ownedG[0].k;
      const g = GAMES.find((x) => x.k === G.tab);
      const tabs = `<div class="gtabs" role="tablist" aria-label="Pilih game">${GAMES.map((x) => `<a role="tab" class="gtab${owned(x) ? "" : " is-locked"}" href="#games/${x.k}" aria-selected="${x.k === G.tab}"><span class="tile">${icon(owned(x) ? x.ic : "i-lock")}</span><span><b>${x.label}</b><small>${owned(x) ? "Aktif" : "Terkunci"}</small></span></a>`).join("")}</div>`;
      const right = owned(g) ? `<a class="btn btn--line" href="screen.html?event=${ev.id}#${g.screen}" target="_blank" rel="noopener">${icon("i-tv")}Buka layar panggung</a>` : "";
      el.innerHTML = head("Games &amp; Interaksi", `Kendalikan game panggung untuk ${evCtx(ev)}`, right) + tabs + `<div id="gBody" class="gbody"></div>`;
      const body = $("#gBody", el);
      if (!owned(g)) {
        const m = S.modules.find((x) => x.id === g.ids[0]);
        body.innerHTML = lockPanel({ title: `${g.label} belum aktif`, why: esc(m.desc), unlock: m.price == null ? "Tarif add-on ini belum dibuka oleh admin platform. Hubungi support@platform.id untuk info ketersediaan." : `Tarif ${rp(m.price)} per event.`, cta: m.price == null ? `<a class="btn btn--line" href="mailto:support@platform.id">${icon("i-mail")}Tanya ketersediaan</a>` : `<button class="btn btn--primary" type="button" data-buy="${m.id}">${icon("i-plus")}Beli add-on ${esc(m.short)}</button>` });
        return;
      }
      ({ quiz: quizPanel, bingo: bingoPanel, lucky: luckyPanel, hunt: huntPanel })[g.k](body, ev);
      syncSegs(el);
    },
  };

  function quizPanel(body, ev) {
    const st = gState(ev), q = st.quiz;
    const cur = q.questions[q.current];
    const left = q.endsAt ? Math.max(0, Math.ceil((q.endsAt - Date.now()) / 1000)) : 0;
    const ctrl = q.state === "running" && cur
      ? `<div class="qlive"><div class="row"><span class="chip chip--ok"><i class="ndot ndot--live"></i>LIVE</span><span class="muted">Soal ${q.current + 1} dari ${q.questions.length}</span><b class="qtime num" id="qTime">${left}s</b></div><i class="qbar"><i id="qBar" style="width:${(left / cur.t) * 100}%"></i></i><h3>${esc(cur.q)}</h3><ol class="qopts">${cur.opts.map((o, i) => `<li class="${i === cur.a ? "ok" : ""}"><em>${"ABCD"[i]}</em>${esc(o)}${i === cur.a ? icon("i-check") : ""}</li>`).join("")}</ol>` +
        `<div class="row"><button class="btn btn--primary" type="button" data-q="next">${icon("i-next")}${q.current < q.questions.length - 1 ? "Soal berikutnya" : "Selesaikan kuis"}</button><button class="btn btn--bad" type="button" data-q="stop">${icon("i-stop")}Akhiri sekarang</button></div></div>`
      : `<div class="qidle">${icon(q.state === "ended" ? "i-trophy" : "i-bolt", "ic")}<b>${q.state === "ended" ? "Kuis selesai" : "Kuis belum dimulai"}</b><span>${q.questions.length ? `${q.questions.length} soal siap. Layar panggung ikut berganti saat Anda menekan tombol.` : "Tambah minimal satu soal untuk memulai."}</span><button class="btn btn--primary" type="button" data-q="start"${q.questions.length ? "" : " disabled"}>${icon("i-play")}${q.state === "ended" ? "Mulai ulang" : "Mulai kuis"}</button></div>`;
    const board = [...q.scores].sort((a, b) => b.pts - a.pts).slice(0, 10);
    body.innerHTML = `<div class="g2"><div class="stack"><section class="card pad"><div class="pad__h"><div><h3>Kontrol kuis</h3><p>Jalankan dari sini, peserta menjawab dari HP mereka.</p></div></div>${ctrl}</section>` +
      `<section class="card pad"><div class="pad__h"><div><h3>Daftar pertanyaan</h3><p>${q.questions.length} soal · urutan tampil sesuai daftar</p></div><button class="btn btn--line btn--sm" type="button" data-q="add"${q.state === "running" ? " disabled" : ""}>${icon("i-plus")}Tambah soal</button></div>` +
      (q.questions.length ? `<ol class="qlist">${q.questions.map((x, i) => `<li class="${q.state === "running" && i === q.current ? "is-on" : ""}"><em>${i + 1}</em><div><b>${esc(x.q)}</b><small>Jawaban: ${esc(x.opts[x.a])} · ${x.t} detik</small></div><span class="acts"><button class="icon-btn" type="button" data-qe="${i}" aria-label="Edit soal ${i + 1}"${q.state === "running" ? " disabled" : ""}>${icon("i-edit")}</button><button class="icon-btn" type="button" data-qd="${i}" aria-label="Hapus soal ${i + 1}"${q.state === "running" ? " disabled" : ""}>${icon("i-trash")}</button></span></li>`).join("")}</ol>` : `<div class="emptyst">${icon("i-chat", "ic")}<b>Belum ada soal</b><span>Tulis soal pilihan ganda dengan 4 opsi jawaban.</span></div>`) + `</section></div>` +
      `<section class="card pad"><div class="pad__h"><div><h3>Leaderboard</h3><p>${q.scores.length} pemain</p></div><button class="btn btn--line btn--sm" type="button" data-q="reset"${q.scores.length ? "" : " disabled"}>${icon("i-refresh")}Reset skor</button></div>` +
      (board.length ? `<ol class="lb">${board.map((p, i) => `<li class="${i < 3 ? "top" + (i + 1) : ""}"><em>${i + 1}</em><span>${esc(p.name)}</span><b class="num">${fmt.format(p.pts)}</b></li>`).join("")}</ol>` : `<div class="emptyst">${icon("i-trophy", "ic")}<b>Belum ada skor</b><span>Skor muncul saat kuis berjalan.</span></div>`) + `</section></div>`;
    const rerender = () => quizPanel(body, ev);
    const tick = () => {
      const t = $("#qTime", body), b = $("#qBar", body), c = q.questions[q.current];
      if (!t || !c) return clearInterval(quizTimer);
      const s = Math.max(0, Math.ceil((q.endsAt - Date.now()) / 1000));
      t.textContent = s ? `${s}s` : "Waktu habis"; b.style.width = `${(s / c.t) * 100}%`;
    };
    clearInterval(quizTimer);
    if (q.state === "running") quizTimer = setInterval(() => { if (api.current !== "games") return clearInterval(quizTimer); tick(); }, 250);
    const simScores = () => {
      const pool = evAtt(ev).filter((a) => ckOf(a)).slice(0, 12);
      pool.forEach((a) => { if (Math.random() < 0.6) { let p = q.scores.find((x) => x.name === a.name); if (!p) q.scores.push(p = { name: a.name, pts: 0 }); p.pts += Math.round(400 + Math.random() * 600); } });
    };
    body.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const act = b.dataset.q;
      if (act === "start") { q.state = "running"; q.current = 0; q.endsAt = Date.now() + q.questions[0].t * 1000; addAudit("QUIZ_DIMULAI", `Event: ${ev.slug}`, `Speed Quiz dimulai (${q.questions.length} soal)`); saveG(ev); toast("Kuis dimulai. Layar panggung menampilkan soal 1."); rerender(); }
      else if (act === "next") { simScores(); if (q.current < q.questions.length - 1) { q.current++; q.endsAt = Date.now() + q.questions[q.current].t * 1000; } else { q.state = "ended"; q.endsAt = null; toast("Kuis selesai. Leaderboard tampil di layar panggung."); } saveG(ev); rerender(); }
      else if (act === "stop") confirmDlg({ title: "Akhiri kuis sekarang?", submit: "Akhiri kuis", body: `<p>Soal yang tersisa tidak ditampilkan. Skor yang sudah masuk tetap tersimpan.</p>`, onOk() { q.state = "ended"; q.endsAt = null; saveG(ev); rerender(); } });
      else if (act === "reset") confirmDlg({ title: "Reset skor kuis?", submit: "Reset skor", body: `<p>Skor ${q.scores.length} pemain dihapus dan leaderboard kembali kosong. Tindakan ini tidak bisa dibatalkan.</p>`, onOk() { q.scores = []; q.state = "idle"; q.current = 0; addAudit("RESET_SKOR_QUIZ", `Event: ${ev.slug}`, "Skor Speed Quiz direset"); saveG(ev); toast("Skor kuis direset", "warning"); rerender(); } });
      else if (act === "add" || b.dataset.qe !== undefined) questionModal(ev, b.dataset.qe !== undefined ? Number(b.dataset.qe) : null, rerender);
      else if (b.dataset.qd !== undefined) { const i = Number(b.dataset.qd), x = q.questions[i]; confirmDlg({ title: "Hapus soal?", submit: "Hapus soal", body: `<p>“${esc(x.q)}”</p>`, onOk() { q.questions.splice(i, 1); saveG(ev); rerender(); } }); }
    };
  }
  function questionModal(ev, idx, done) {
    const q = gState(ev).quiz, x = idx == null ? { q: "", opts: ["", "", "", ""], a: 0, t: 20 } : q.questions[idx];
    modal({
      title: idx == null ? "Tambah soal" : `Edit soal ${idx + 1}`, submit: "Simpan soal",
      body: `<div class="field"><label for="qq">Pertanyaan</label><textarea class="in" id="qq" name="q" required maxlength="160" style="min-height:80px">${esc(x.q)}</textarea></div>` +
        `<fieldset class="field qedit"><legend>Opsi jawaban · pilih yang benar</legend>${x.opts.map((o, i) => `<label class="qopt"><input type="radio" name="a" value="${i}"${i === x.a ? " checked" : ""} aria-label="Opsi ${"ABCD"[i]} benar"><em>${"ABCD"[i]}</em><input class="in" name="o${i}" required maxlength="60" value="${esc(o)}" placeholder="Opsi ${"ABCD"[i]}"></label>`).join("")}</fieldset>` +
        `<div class="field"><label for="qt">Waktu menjawab</label><select class="in" id="qt" name="t">${[10, 15, 20, 30, 45].map((s) => `<option value="${s}"${s === x.t ? " selected" : ""}>${s} detik</option>`).join("")}</select></div>`,
      onSubmit(fd) {
        const nx = { q: String(fd.get("q")).trim(), opts: [0, 1, 2, 3].map((i) => String(fd.get("o" + i)).trim()), a: Number(fd.get("a")), t: Number(fd.get("t")) };
        if (new Set(nx.opts.map((s) => s.toLowerCase())).size < 4) return "Keempat opsi harus berbeda.";
        if (idx == null) q.questions.push(nx); else q.questions[idx] = nx;
        saveG(ev); toast(idx == null ? "Soal ditambahkan" : "Soal diperbarui"); done();
      },
    });
  }

  const bingoWin = (done, n, mode) => {
    const s = new Set(done);
    if (mode === "full_board") return s.size >= n * n;
    const lines = [];
    for (let r = 0; r < n; r++) lines.push([...Array(n)].map((_, c) => r * n + c));
    for (let c = 0; c < n; c++) lines.push([...Array(n)].map((_, r) => r * n + c));
    lines.push([...Array(n)].map((_, i) => i * n + i), [...Array(n)].map((_, i) => i * n + (n - 1 - i)));
    return lines.some((l) => l.every((i) => s.has(i)));
  };
  const MICONS = ["i-camera", "i-users", "i-mic", "i-bolt", "i-cup", "i-chat", "i-ticket", "i-image", "i-flag", "i-star", "i-doc", "i-gift", "i-trophy", "i-pin"];
  function bingoPanel(body, ev) {
    const b = gState(ev).bingo, n = b.grid;
    const winners = b.players.filter((p) => bingoWin(p.done, n, b.mode)).sort((x, y) => Date.parse(x.at) - Date.parse(y.at));
    const sub = segHtml("bgTab", "Bagian Photo Bingo", [["set", "Pengaturan"], ["players", `Pemain (${b.players.length})`], ["win", `Pemenang (${winners.length})`]], G.bingoTab);
    let inner = "";
    if (G.bingoTab === "set") {
      inner = `<div class="g2"><section class="card pad"><div class="pad__h"><div><h3>Kartu misi ${n}×${n}</h3><p>Klik kotak untuk mengubah misinya.</p></div></div><div class="bgrid" style="--n:${n}">${b.missions.map((m, i) => `<button type="button" class="bcell" data-cell="${i}">${icon(m.icon, "ic")}<b>${esc(m.title)}</b></button>`).join("")}</div></section>` +
        `<section class="card pad stack-s"><div class="pad__h" style="margin:0"><div><h3>Aturan permainan</h3></div></div><div class="field"><span class="lab">Ukuran kartu</span>${segHtml("bgSize", "Ukuran kartu", [["3", "3×3"], ["4", "4×4"], ["5", "5×5"]], String(n))}</div>` +
        `<div class="field"><span class="lab">Syarat menang</span>${segHtml("bgMode", "Syarat menang", [["line", "Satu garis"], ["full_board", "Papan penuh"]], b.mode)}<span class="hint">${b.mode === "line" ? "Menang saat satu baris, kolom, atau diagonal lengkap." : `Menang saat seluruh ${n * n} misi selesai.`}</span></div>` +
        `<div class="row" style="margin-top:6px"><button class="btn btn--line btn--sm" type="button" id="bgPreset">${icon("i-refresh")}Pakai preset default</button><button class="btn btn--bad" type="button" id="bgReset">${icon("i-trash")}Reset data bingo</button></div></section></div>`;
    } else if (G.bingoTab === "players") {
      inner = `<section class="card tablecard"><div class="tablewrap"><table style="min-width:560px"><thead><tr><th>Pemain</th><th>Progres</th><th>Kartu</th><th>Aktivitas terakhir</th></tr></thead><tbody>${b.players.length ? [...b.players].sort((x, y) => y.done.length - x.done.length).map((p) => `<tr><td><div class="who"><span class="avatar">${initials(p.name)}</span><b>${esc(p.name)}</b>${bingoWin(p.done, n, b.mode) ? `<span class="chip chip--ok">BINGO</span>` : ""}</div></td><td class="num"><b>${p.done.length}</b> / ${n * n}</td><td><span class="bmini" style="--n:${n}">${[...Array(n * n)].map((_, i) => `<i class="${p.done.includes(i) ? "on" : ""}"></i>`).join("")}</span></td><td>${rel(p.at)}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">Belum ada pemain. Peserta bergabung lewat PWA bingo di HP mereka.</td></tr>`}</tbody></table></div></section>`;
    } else {
      inner = `<section class="card pad">${winners.length ? `<ol class="lb">${winners.map((p, i) => `<li class="${i < 3 ? "top" + (i + 1) : ""}"><em>${i + 1}</em><span>${esc(p.name)}</span><b>${hhmm(p.at)}</b></li>`).join("")}</ol>` : `<div class="emptyst">${icon("i-trophy", "ic")}<b>Belum ada pemenang</b><span>${b.mode === "line" ? "Pemenang pertama yang menyelesaikan satu garis muncul di sini." : "Pemenang muncul setelah ada yang menyelesaikan seluruh papan."}</span></div>`}</section>`;
    }
    body.innerHTML = `<div class="gsub">${sub}<span class="hint">${hasAddon("PHOTO_WALL") ? "Foto yang diunggah juga tampil di Photo Wall." : "Photo Wall belum aktif · foto hanya untuk kartu bingo."}</span></div>${inner}`;
    syncSegs(body);
    const rerender = () => bingoPanel(body, ev);
    const resize = (k) => {
      const nn = Number(k);
      const apply = () => { b.grid = nn; b.missions = [...b.missions, ...D.BINGO_PRESET].slice(0, nn * nn).map((m) => ({ ...m })); b.players = []; saveG(ev); toast(`Kartu diubah ke ${nn}×${nn}`); rerender(); };
      if (b.players.length) confirmDlg({ title: `Ubah ke ${nn}×${nn}?`, submit: "Ubah & reset progres", body: `<p>Progres ${b.players.length} pemain akan direset karena posisi kotak berubah.</p>`, onOk: apply });
      else apply();
    };
    body.onclick = (e) => {
      const s = e.target.closest(".seg button");
      if (s) {
        const id = s.closest(".seg").id;
        if (id === "bgTab") { G.bingoTab = s.dataset.k; rerender(); }
        else if (id === "bgSize" && Number(s.dataset.k) !== n) resize(s.dataset.k);
        else if (id === "bgMode") { b.mode = s.dataset.k; saveG(ev); rerender(); }
        return;
      }
      const c = e.target.closest("[data-cell]");
      if (c) {
        const i = Number(c.dataset.cell), m = b.missions[i];
        modal({ title: `Misi kotak ${i + 1}`, submit: "Simpan misi",
          body: `<div class="field"><label for="mt">Judul misi</label><input class="in" id="mt" name="title" required maxlength="40" value="${esc(m.title)}"></div><div class="field"><label for="md">Deskripsi</label><textarea class="in" id="md" name="desc" maxlength="140" style="min-height:76px">${esc(m.desc)}</textarea></div>` +
            `<fieldset class="field"><legend class="lab">Ikon</legend><div class="icpick">${MICONS.map((ic) => `<label><input type="radio" name="icon" value="${ic}"${ic === m.icon ? " checked" : ""}><span>${icon(ic, "ic")}</span></label>`).join("")}</div></fieldset>`,
          onSubmit(fd) { Object.assign(m, { title: String(fd.get("title")).trim(), desc: String(fd.get("desc")).trim(), icon: fd.get("icon") || m.icon }); saveG(ev); toast("Misi diperbarui"); rerender(); } });
      }
      if (e.target.closest("#bgPreset")) confirmDlg({ title: "Pakai preset default?", submit: "Pakai preset", tone: "primary", body: `<p>Semua misi di kartu diganti dengan ${n * n} misi bawaan. Progres pemain tidak berubah.</p>`, onOk() { b.missions = D.BINGO_PRESET.slice(0, n * n).map((m) => ({ ...m })); saveG(ev); toast("Preset default dipasang"); rerender(); } });
      if (e.target.closest("#bgReset")) confirmDlg({ title: "Reset data bingo?", submit: "Reset data", body: `<p>Seluruh progres ${b.players.length} pemain dan daftar pemenang dihapus. Misi di kartu tidak berubah. Tindakan ini tidak bisa dibatalkan.</p>`, onOk() { b.players = []; addAudit("RESET_DATA_BINGO", `Event: ${ev.slug}`, "Data pemain Photo Bingo direset"); saveG(ev); toast("Data bingo direset", "warning"); rerender(); } });
    };
  }

  const L = { prize: 0, spinning: false, result: null };
  function luckyPanel(body, ev) {
    const lk = gState(ev).lucky;
    const won = new Set(lk.winners.map((w) => w.code));
    const eligible = evAtt(ev).filter((a) => a.status === "TERBIT" && ckOf(a) && !won.has(a.code));
    const left = (p) => p.qty - lk.winners.filter((w) => w.prize === p.name).length;
    if (L.prize >= lk.prizes.length) L.prize = 0;
    const pz = lk.prizes[L.prize];
    const can = pz && left(pz) > 0 && eligible.length && !L.spinning;
    const why = !lk.prizes.length ? "Tambah hadiah dulu." : !left(pz) ? "Stok hadiah ini sudah habis. Pilih hadiah lain." : !eligible.length ? "Belum ada peserta hadir yang memenuhi syarat." : "";
    body.innerHTML = `<div class="g2"><section class="card pad"><div class="pad__h"><div><h3>Putar undian</h3><p>Hanya peserta yang sudah check-in dan belum pernah menang.</p></div><span class="chip chip--ok">${icon("i-users")}${eligible.length} eligible</span></div>` +
      `<div class="reel${L.result ? " is-won" : ""}" aria-live="polite"><span class="reel__n" id="reelN">${L.result ? esc(L.result.name) : eligible.length ? "Siap diundi" : "—"}</span><small id="reelS">${L.result ? `${L.result.code} · ${esc(L.result.prize)}` : pz ? `Hadiah: ${esc(pz.name)}` : ""}</small></div>` +
      `<div class="field" style="margin-top:16px"><label for="lkPrize">Hadiah yang diundi</label><select class="in" id="lkPrize"${lk.prizes.length ? "" : " disabled"}>${lk.prizes.map((p, i) => `<option value="${i}"${i === L.prize ? " selected" : ""}${left(p) ? "" : " disabled"}>${esc(p.name)} · sisa ${left(p)} dari ${p.qty}</option>`).join("") || "<option>Belum ada hadiah</option>"}</select></div>` +
      `<button class="btn btn--primary btn--big" type="button" id="lkSpin"${can ? "" : " disabled"}>${icon("i-gift")}${L.spinning ? "Mengundi…" : "Putar undian"}</button>${why ? `<p class="hint" style="text-align:center;margin-top:8px">${why}</p>` : ""}</section>` +
      `<div class="stack"><section class="card pad"><div class="pad__h"><div><h3>Hadiah</h3><p>${lk.prizes.length} jenis · ${lk.prizes.reduce((s, p) => s + p.qty, 0)} unit</p></div><button class="btn btn--line btn--sm" type="button" id="lkAdd">${icon("i-plus")}Tambah hadiah</button></div>` +
      (lk.prizes.length ? `<ul class="prizes">${lk.prizes.map((p, i) => `<li><span class="tile">${icon("i-gift")}</span><div><b>${esc(p.name)}</b><small>sisa ${left(p)} dari ${p.qty}</small></div><button class="icon-btn" type="button" data-pe="${i}" aria-label="Edit ${esc(p.name)}">${icon("i-edit")}</button></li>`).join("")}</ul>` : `<div class="emptyst">${icon("i-gift", "ic")}<b>Belum ada hadiah</b></div>`) + `</section>` +
      `<section class="card pad"><div class="pad__h"><div><h3>Riwayat pemenang</h3><p>${lk.winners.length} pemenang</p></div><button class="btn btn--line btn--sm" type="button" id="lkReset"${lk.winners.length ? "" : " disabled"}>${icon("i-refresh")}Reset riwayat</button></div>` +
      (lk.winners.length ? `<ol class="lb">${[...lk.winners].reverse().map((w) => `<li><span class="avatar">${initials(w.name)}</span><span>${esc(w.name)}<small>${esc(w.prize)} · ${w.code}</small></span><b>${hhmm(w.at)}</b></li>`).join("")}</ol>` : `<div class="emptyst">${icon("i-trophy", "ic")}<b>Belum ada pemenang</b></div>`) + `</section></div></div>`;
    const rerender = () => luckyPanel(body, ev);
    $("#lkPrize", body).addEventListener("change", (e) => { L.prize = Number(e.target.value); L.result = null; rerender(); });
    $("#lkSpin", body).addEventListener("click", async () => {
      L.spinning = true; L.result = null; rerender();
      const n = $("#reelN", body), s = $("#reelS", body);
      const win = eligible[Math.floor(Math.random() * eligible.length)];
      lk.live = { spinning: true, prize: pz.name, at: Date.now() }; saveG(ev);
      if (!reduce) for (let i = 0, d = 50; i < 26; i++, d *= 1.11) { n.textContent = eligible[Math.floor(Math.random() * eligible.length)].name; s.textContent = "Mengundi…"; await sleep(d); }
      L.spinning = false;
      L.result = { name: win.name, code: win.code, prize: pz.name, at: new Date().toISOString() };
      lk.winners.push(L.result); lk.live = { spinning: false, winner: L.result }; saveG(ev);
      addAudit("UNDIAN_LUCKY_DRAW", win.code, `${win.name} memenangkan ${pz.name}`);
      toast(`Pemenang: ${win.name} · ${pz.name}`); rerender();
    });
    const prizeModal = (i) => {
      const p = i == null ? { name: "", qty: 1 } : lk.prizes[i];
      modal({ title: i == null ? "Tambah hadiah" : "Edit hadiah", submit: "Simpan", body: `<div class="field"><label for="pn">Nama hadiah</label><input class="in" id="pn" name="name" required maxlength="60" value="${esc(p.name)}"></div><div class="field"><label for="pq">Jumlah unit</label><input class="in" id="pq" name="qty" type="number" min="1" max="999" required value="${p.qty}"></div>`,
        extra: i == null ? null : { label: "Hapus hadiah", onClick: () => { if (lk.winners.some((w) => w.prize === p.name)) { toast("Hadiah sudah punya pemenang; tidak bisa dihapus.", "warning"); return false; } lk.prizes.splice(i, 1); saveG(ev); rerender(); } },
        onSubmit(fd) { const qty = Number(fd.get("qty")), used = lk.winners.filter((w) => w.prize === p.name).length; if (qty < used) return `Sudah ada ${used} pemenang untuk hadiah ini.`; const np = { name: String(fd.get("name")).trim(), qty }; if (i == null) lk.prizes.push(np); else Object.assign(p, np); saveG(ev); rerender(); } });
    };
    $("#lkAdd", body).addEventListener("click", () => prizeModal(null));
    body.onclick = (e) => { const b = e.target.closest("[data-pe]"); if (b) prizeModal(Number(b.dataset.pe)); };
    $("#lkReset", body).addEventListener("click", () => confirmDlg({ title: "Reset riwayat pemenang?", submit: "Reset riwayat", body: `<p>${lk.winners.length} pemenang dihapus dari riwayat dan semua stok hadiah kembali penuh. Peserta yang pernah menang bisa terundi lagi.</p>`, onOk() { lk.winners = []; L.result = null; lk.live = null; addAudit("RESET_RIWAYAT_UNDIAN", `Event: ${ev.slug}`, "Riwayat pemenang Lucky Draw direset"); saveG(ev); toast("Riwayat undian direset", "warning"); rerender(); } }));
  }

  const HF = { f: "PENDING" };
  function huntPanel(body, ev) {
    const h = gState(ev).hunt;
    const cnt = (s) => h.subs.filter((x) => x.status === s).length;
    const list = h.subs.filter((x) => HF.f === "ALL" || x.status === HF.f);
    body.innerHTML = `<section class="card pad"><div class="pad__h"><div><h3>Photo Hunt</h3><p>${h.on ? "Game aktif · peserta bisa mengirim foto." : "Game nonaktif · tombol unggah di HP peserta disembunyikan."}</p></div><label class="mini-sw"><button class="sw" type="button" role="switch" aria-checked="${h.on}" id="hnOn" aria-label="Aktifkan Photo Hunt"></button>${h.on ? "Aktif" : "Nonaktif"}</label></div>` +
      `<div class="toolbar" style="margin-bottom:12px">${segHtml("hnSeg", "Filter kiriman", [["PENDING", `Menunggu (${cnt("PENDING")})`], ["APPROVED", `Ditampilkan (${cnt("APPROVED")})`], ["REJECTED", `Ditolak (${cnt("REJECTED")})`], ["ALL", `Semua (${h.subs.length})`]], HF.f)}${cnt("PENDING") > 1 ? `<button class="btn btn--line btn--sm" type="button" id="hnAll">${icon("i-check")}Setujui semua yang menunggu</button>` : ""}</div>` +
      (list.length ? `<ul class="hunt">${list.map((x) => `<li><div class="hunt__ph" style="--h:${x.hue}">${icon("i-image", "ic")}<span>Pratinjau foto</span></div><div class="hunt__b"><b>${esc(x.caption)}</b><small>${esc(x.name)}</small>${x.status === "PENDING" ? `<div class="row"><button class="btn btn--ok btn--sm" type="button" data-ok="${x.id}">${icon("i-check")}Tampilkan</button><button class="btn btn--bad btn--sm" type="button" data-no="${x.id}">Tolak</button></div>` : `<span class="chip ${x.status === "APPROVED" ? "chip--ok" : "chip--bad"}">${x.status === "APPROVED" ? "Tampil di layar" : "Ditolak"}</span>`}</div></li>`).join("")}</ul>` : `<div class="emptyst">${icon("i-image", "ic")}<b>${HF.f === "PENDING" ? "Tidak ada kiriman yang menunggu" : "Belum ada kiriman"}</b><span>Kiriman baru dari peserta muncul di tab Menunggu.</span></div>`) + `</section>`;
    syncSegs(body);
    const rerender = () => huntPanel(body, ev);
    body.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "hnOn") { h.on = !h.on; saveG(ev); toast(h.on ? "Photo Hunt diaktifkan" : "Photo Hunt dinonaktifkan", "info"); rerender(); }
      else if (b.closest("#hnSeg")) { HF.f = b.dataset.k; rerender(); }
      else if (b.id === "hnAll") { h.subs.forEach((x) => { if (x.status === "PENDING") x.status = "APPROVED"; }); saveG(ev); toast("Semua kiriman ditampilkan"); rerender(); }
      else if (b.dataset.ok || b.dataset.no) { const x = h.subs.find((s) => s.id === (b.dataset.ok || b.dataset.no)); x.status = b.dataset.ok ? "APPROVED" : "REJECTED"; saveG(ev); toast(b.dataset.ok ? "Foto tampil di layar panggung" : "Foto ditolak", b.dataset.ok ? "success" : "info"); rerender(); }
    };
  }

  /* ═════════ RADAR GERBANG (real-time) ═════════ */
  let simT = null, radarOff = null;
  views.radar = {
    draw(el, anim) {
      const ev = curEvent();
      if (!ev) { el.innerHTML = head("Radar Gerbang", "Arus check-in real-time.") + noEvent("Radar Gerbang"); return; }
      const issued = evAtt(ev).filter((a) => a.status === "TERBIT");
      const scans = issued.map((a) => ({ a, c: ckOf(a) })).filter((x) => x.c);
      const inn = scans.length, pct = issued.length ? Math.round((inn / issued.length) * 100) : 0;
      const last15 = scans.filter((x) => Date.now() - Date.parse(x.c.at) < 15 * 60e3).length;
      const byGate = GATES.map((g) => [g, scans.filter((x) => x.c.gate === g).length]);
      const buckets = {};
      scans.forEach(({ c }) => { const d = new Date(c.at); const k = `${String(d.getHours()).padStart(2, "0")}:${String(Math.floor(d.getMinutes() / 15) * 15).padStart(2, "0")}`; buckets[k] = (buckets[k] || 0) + 1; });
      const keys = Object.keys(buckets).sort().slice(-16), max = Math.max(1, ...keys.map((k) => buckets[k]));
      const feed = scans.sort((x, y) => Date.parse(y.c.at) - Date.parse(x.c.at)).slice(0, 14);
      el.innerHTML = head("Radar Gerbang", `Arus check-in ${evCtx(ev)}`, `<span class="chip chip--ok"><i class="ndot ndot--live"></i>Live</span><label class="mini-sw"><button class="sw" type="button" role="switch" aria-checked="${!!simT}" id="rdSim" aria-label="Simulasi arus check-in"></button>Simulasi arus</label><a class="btn btn--line" href="#scanner">${icon("i-camera")}Scanner</a>`) +
        `<section class="card kpis" aria-label="Ringkasan kehadiran"><div class="kpi"><div class="kpi__l">${icon("i-users")}Hadir</div><div class="kpi__v num">${fmt.format(inn)} <small>/ ${fmt.format(issued.length)}</small></div><div class="kpi__d"><span class="chip chip--ok">${pct}%</span><span>dari tiket terbit</span></div></div>` +
        `<div class="kpi"><div class="kpi__l">${icon("i-pulse")}15 menit terakhir</div><div class="kpi__v num">${last15}</div><div class="kpi__d">check-in baru</div></div>` +
        `<div class="kpi"><div class="kpi__l">${icon("i-clock")}Belum hadir</div><div class="kpi__v num">${fmt.format(issued.length - inn)}</div><div class="kpi__d">tiket belum dipindai</div></div>` +
        `<div class="kpi"><div class="kpi__l">${icon("i-gate")}Gerbang aktif</div><div class="kpi__v num">${byGate.filter((g) => g[1]).length} <small>/ ${GATES.length}</small></div><div class="kpi__d">ada scan masuk</div></div></section>` +
        `<div class="cols" style="margin-top:20px"><section class="card pad"><div class="pad__h"><div><h3>Arus per 15 menit</h3><p>Jam masuk peserta (WIB)</p></div></div>` +
        (keys.length ? `<div class="flow" role="img" aria-label="Grafik arus check-in per 15 menit">${keys.map((k) => `<div class="flow__c" title="${k} · ${buckets[k]} check-in"><b class="num">${buckets[k]}</b><i style="height:${Math.max(4, (buckets[k] / max) * 100)}%"></i><span>${k}</span></div>`).join("")}</div>` : `<div class="emptyst">${icon("i-chart", "ic")}<b>Belum ada check-in</b><span>Grafik terisi begitu scan pertama masuk.</span></div>`) +
        `<div class="sec" style="margin:22px 0 10px">Per gerbang</div><div class="tiers">${byGate.map(([g, n]) => `<div class="tierrow"><div class="tierrow__h" style="--c:var(--accent)"><i></i>${esc(g)}<span>${n} masuk</span></div><div class="meter"><i style="--w:${inn ? Math.round((n / inn) * 100) : 0}%"></i></div></div>`).join("")}</div></section>` +
        `<section class="card pad"><div class="pad__h"><div><h3>Aliran langsung</h3><p>Scan terbaru dari semua perangkat</p></div></div>${feed.length ? `<ul class="feed" id="rdFeed">${feed.map(({ a, c }, i) => `<li class="${i === 0 && el.dataset.top && el.dataset.top !== a.code ? "is-new" : ""}"><span class="feed__ic">${icon({ GUN: "i-barcode", FACE: "i-face", MANUAL: "i-edit" }[c.mode] || "i-camera")}</span><div><b>${esc(a.name)}</b><small>${a.cat} · ${esc(c.gate)}</small></div><time>${hhmm(c.at)}</time></li>`).join("")}</ul>` : `<div class="emptyst">${icon("i-radio", "ic")}<b>Menunggu scan pertama</b></div>`}</section></div>`;
      el.dataset.top = feed[0] ? feed[0].a.code : "";
      if (radarOff) radarOff();
      radarOff = ST.on((k) => { if (k === "checkins" && api.current === "radar") views.radar.draw(el, false); });
      $("#rdSim", el).addEventListener("click", () => {
        if (simT) { clearInterval(simT); simT = null; toast("Simulasi dihentikan", "info"); }
        else {
          simT = setInterval(() => {
            if (api.current !== "radar") { clearInterval(simT); simT = null; return; }
            const pend = evAtt(curEvent()).filter((a) => a.status === "TERBIT" && !ckOf(a));
            if (!pend.length) { clearInterval(simT); simT = null; toast("Semua peserta sudah hadir", "info"); views.radar.draw(el); return; }
            const a = pend[Math.floor(Math.random() * pend.length)];
            ST.setCheckin(a.code, { at: new Date().toISOString(), gate: a.cat === "VIP" ? GATES[1] : GATES[Math.random() < 0.6 ? 0 : 2], mode: Math.random() < 0.7 ? "CAMERA" : "GUN" });
          }, reduce ? 3000 : 1800);
          toast("Simulasi arus berjalan (data contoh)", "info");
        }
        views.radar.draw(el);
      });
    },
  };

  // Data dari tab lain (scan.html) → segarkan halaman organizer yang sedang dibuka.
  ST.on((k) => { if (k === "checkins" && S.session && S.session.role === "ORGANIZER" && ["attendees", "scanner"].includes(api.current)) refresh(); });
};
