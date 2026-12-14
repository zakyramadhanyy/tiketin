(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (id) => `<svg class="ic"><use href="#${id}"/></svg>`;
  const fmt = new Intl.NumberFormat("id-ID");
  const D = window.AG_DATA, ST = window.AG_STORE;
  const ev = D.events.find((e) => e.id === new URLSearchParams(location.search).get("event")) || D.events[0];
  const games = () => ST.games(ev.id, D.games[ev.id] || {});
  const LABEL = { quiz: "Speed Quiz", bingo: "Photo Bingo", luckydraw: "Lucky Draw", photohunt: "Photo Hunt" };
  let timer = null, spin = null, lastWin = null;
  $("#evName").textContent = ev.name;

  function quiz(g) {
    const q = g.quiz || { state: "idle", questions: [], scores: [] };
    const cur = q.questions[q.current];
    if (q.state === "running" && cur) {
      const left = () => Math.max(0, Math.ceil((q.endsAt - Date.now()) / 1000));
      $("#stage").innerHTML = `<div class="q"><div class="q__meta"><span>Soal ${q.current + 1} / ${q.questions.length}</span><span class="q__time" id="qt">${left()}</span></div><div><h1>${esc(cur.q)}</h1><div class="q__bar" style="margin-top:3vh"><i id="qb" style="width:${(left() / cur.t) * 100}%"></i></div></div>` +
        `<div class="opts">${cur.opts.map((o, i) => `<div class="opt"><em>${"ABCD"[i]}</em>${esc(o)}</div>`).join("")}</div></div>`;
      timer = setInterval(() => { const s = left(); $("#qt").textContent = s; $("#qb").style.width = `${(s / cur.t) * 100}%`; if (!s) clearInterval(timer); }, 250);
      return;
    }
    const board = [...(q.scores || [])].sort((a, b) => b.pts - a.pts).slice(0, 5);
    if (q.state === "ended" && board.length) {
      $("#stage").innerHTML = `<div class="center"><span class="badge">${ic("i-trophy")}</span><h1>Juara Speed Quiz</h1><ol class="lb">${board.map((p, i) => `<li style="animation-delay:${(board.length - i) * 220}ms"><em>${i + 1}</em><span>${esc(p.name)}</span><b>${fmt.format(p.pts)}</b></li>`).join("")}</ol></div>`;
      return;
    }
    $("#stage").innerHTML = `<div class="center"><span class="badge">${ic("i-bolt")}</span><h1>Speed Quiz segera dimulai</h1><p class="sub">Siapkan HP Anda. ${q.questions.length} soal, jawab secepat mungkin.</p></div>`;
  }
  function bingo(g) {
    const b = g.bingo; if (!b) return empty("Photo Bingo belum disiapkan");
    const n = b.grid;
    const prog = [...b.players].sort((x, y) => y.done.length - x.done.length).slice(0, 5);
    $("#stage").innerHTML = `<div class="bg"><div class="bg__grid" style="--n:${n}">${b.missions.map((m) => `<div>${ic(m.icon)}<span>${esc(m.title)}</span></div>`).join("")}</div>` +
      `<div class="center" style="justify-items:stretch;text-align:left"><h1 style="font-size:clamp(28px,3.6vw,64px)">Selesaikan ${b.mode === "line" ? "satu garis" : "seluruh papan"}!</h1><p class="sub">Foto misinya, unggah lewat PWA bingo di HP Anda.</p>` +
      (prog.length ? `<ol class="lb" style="margin:3vh 0 0">${prog.map((p, i) => `<li><em>${i + 1}</em><span>${esc(p.name)}</span><b>${p.done.length}/${n * n}</b></li>`).join("")}</ol>` : "") + `</div></div>`;
  }
  function lucky(g) {
    const l = g.lucky || { prizes: [], winners: [] };
    const live = l.live;
    if (live && live.spinning) {
      const pool = D.attendees.filter((a) => a.event === ev.id && window.AG_CHECKIN(a)).map((a) => a.name);
      $("#stage").innerHTML = `<div class="center"><span class="badge">${ic("i-gift")}</span><div class="reel is-spin" id="reel">…</div><span class="prize">${ic("i-gift")}${esc(live.prize)}</span></div>`;
      spin = setInterval(() => { $("#reel").textContent = pool[Math.floor(Math.random() * pool.length)] || "…"; }, 70);
      return;
    }
    if (live && live.winner) {
      const w = live.winner, fresh = lastWin !== w.at; lastWin = w.at;
      $("#stage").innerHTML = `<div class="center${fresh ? " win" : ""}"><p class="sub" style="margin:0">Selamat kepada</p><div class="reel">${esc(w.name)}</div><span class="prize">${ic("i-gift")}${esc(w.prize)}</span><p class="sub">${esc(w.code)}</p></div>`;
      return;
    }
    const left = (p) => p.qty - l.winners.filter((w) => w.prize === p.name).length;
    $("#stage").innerHTML = `<div class="center"><span class="badge">${ic("i-gift")}</span><h1>Lucky Draw</h1><p class="sub">Hanya untuk peserta yang sudah check-in.</p>${l.prizes.length ? `<ul class="prizes">${l.prizes.map((p) => `<li>${esc(p.name)}<small>${left(p)} hadiah tersisa</small></li>`).join("")}</ul>` : ""}</div>`;
  }
  function hunt(g) {
    const h = g.hunt; if (!h) return empty("Photo Hunt belum aktif");
    const ok = h.subs.filter((x) => x.status === "APPROVED");
    if (!h.on) return empty("Photo Hunt sedang ditutup");
    if (!ok.length) return empty("Foto pertama segera tampil", "Kirim foto terbaikmu lewat HP.");
    $("#stage").innerHTML = `<div class="mosaic">${ok.map((x, i) => `<figure class="tile" style="--h:${x.hue};animation-delay:${i * 90}ms;margin:0">${ic("i-image")}<figcaption>${esc(x.caption)}<small>${esc(x.name)}</small></figcaption></figure>`).join("")}</div>`;
  }
  const empty = (t, s = "") => { $("#stage").innerHTML = `<div class="center"><span class="badge">${ic("i-camera")}</span><h1>${esc(t)}</h1>${s ? `<p class="sub">${esc(s)}</p>` : ""}</div>`; };

  function render() {
    clearInterval(timer); clearInterval(spin);
    const k = location.hash.slice(1) || "quiz";
    $("#mode").textContent = "· " + (LABEL[k] || "Layar");
    document.title = `${LABEL[k] || "Layar"} — ${ev.name}`;
    const g = games();
    ({ quiz, bingo, luckydraw: lucky, photohunt: hunt }[k] || quiz)(g);
  }
  ST.on((k) => { if (k === "games" || k === "checkins") render(); });
  addEventListener("hashchange", render);
  const fs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); };
  $("#fs").addEventListener("click", fs);
  addEventListener("keydown", (e) => { if (e.key === "f" || e.key === "F") fs(); });
  render();
})();
