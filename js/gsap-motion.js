/* Tiketo — scroll and hover motion with GSAP + ScrollTrigger.
   Loaded after app.js and story.js (the desktop hero story keeps its own scroll engine).
   1. Reveals: section content animates in when it enters and out when it leaves, both ways.
   2. Card hover: lift, a small tilt toward the pointer, icon pop; springs back on leave.
   3. Games (#modul): wheel spins in, photo wall pops, quiz bars and scores count up, quest checks land.
   4. Attendance (#fitur): progress line fills with scroll and lights each stage; report bars grow
      and the attendance numbers count up; gate rows slide in.
   Everything runs only with `prefers-reduced-motion: no-preference`. If GSAP fails to load,
   nothing was hidden, so the page stays complete and static. */
(() => {
  "use strict";
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const fmt = new Intl.NumberFormat("id-ID");
  const mm = gsap.matchMedia();

  // Count an element's number up from 0, keeping its format ("8.240", "79%", "980").
  function countUp(tl, el, at) {
    const raw = el.textContent.trim();
    const target = parseInt(raw.replace(/[^\d]/g, ""), 10);
    if (!target) return;
    const suffix = raw.endsWith("%") ? "%" : "";
    const o = { v: 0 };
    el.textContent = "0" + suffix;
    tl.fromTo(o, { v: 0 }, {
      v: target, duration: 1.4, ease: "power2.out",
      onUpdate: () => { el.textContent = fmt.format(Math.round(o.v)) + suffix; },
    }, at);
  }

  // A timeline that plays when `trigger` enters and reverses when scrolled back above it.
  const section = (trigger, start = "top 78%") => gsap.timeline({
    scrollTrigger: { trigger, start, toggleActions: "play none none reverse" },
  });

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* ── 1. Reveal in / out ─────────────────────────────────── */
    const reveal = $$([
      ".head > *", ".stepper", ".demo > .card", ".stage", ".trust li", ".sizer", ".plan > *",
      ".mods > .mod", ".faq__intro > *", ".qa", ".closing__copy > *", ".foot__grid > *",
    ].join(","));
    gsap.set(reveal, { autoAlpha: 0, y: 48 });
    ScrollTrigger.batch(reveal, {
      start: "top 90%",
      end: "bottom 12%",
      onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, y: -36, duration: 0.5, ease: "power2.in", stagger: 0.04, overwrite: true }),
      onEnterBack: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.06, overwrite: true }),
      onLeaveBack: (els) => gsap.to(els, { autoAlpha: 0, y: 48, duration: 0.5, ease: "power2.in", stagger: 0.03, overwrite: true }),
    });

    /* ── 3. Games ───────────────────────────────────────────── */
    const draw = document.querySelector(".mod--draw");
    if (draw) {
      section(draw)
        .from(".mod--draw .draw__copy > *", { x: -40, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.08 }, 0)
        .from(".wheel__disc", { scale: 0.4, rotation: -300, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, 0.1)
        .from(".wheel__pin", { y: -80, autoAlpha: 0, duration: 0.9, ease: "bounce.out" }, 0.9);
    }

    const [wallCard, quizCard, questCard] = $$(".mods > .mod:not(.mod--draw)");
    const pop = (card) => card && section(card).from($$(".mod__ic", card), { scale: 0, rotation: -120, duration: 0.7, ease: "back.out(2.5)" }, 0.1);

    if (wallCard) {
      pop(wallCard).from($$(".wall div", wallCard), {
        scale: 0.3, rotation: () => gsap.utils.random(-28, 28), autoAlpha: 0,
        duration: 0.7, ease: "back.out(1.8)", stagger: { each: 0.08, from: "center", grid: "auto" },
      }, 0.2);
    }

    if (quizCard) {
      const rows = $$(".board li", quizCard);
      rows.forEach((li) => (li.dataset.w = li.style.getPropertyValue("--w")));
      const tl = pop(quizCard)
        .from(rows, { x: -50, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.12 }, 0.2)
        .fromTo(rows, { "--w": "0%" }, { "--w": (i, li) => li.dataset.w, duration: 1.2, ease: "power2.out", stagger: 0.12 }, 0.4)
        .from($$(".board__rank", quizCard), { scale: 0, duration: 0.5, ease: "back.out(3)", stagger: 0.12 }, 0.5);
      $$(".board .num", quizCard).forEach((el) => countUp(tl, el, 0.4));
    }

    if (questCard) {
      pop(questCard)
        .from($$(".quest li", questCard), { x: 50, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.12 }, 0.2)
        .from($$(".quest__ic.is-done", questCard), { scale: 0, rotation: -90, duration: 0.6, ease: "back.out(3)", stagger: 0.15 }, 0.6);
    }

    // Idle game loops run only while the games section is on screen
    const idle = gsap.timeline({ paused: true });
    idle.to(".wheel", { y: -10, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0)
      .to(".quest__ic:not(.is-done)", { scale: 1.14, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0)
      .to(".board li:first-child .board__rank", { rotation: 12, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, repeatDelay: 1.2 }, 0);
    ScrollTrigger.create({
      trigger: "#modul", start: "top bottom", end: "bottom top",
      onToggle: (self) => (self.isActive ? idle.play() : idle.pause()),
    });

    /* ── 4. Attendance ──────────────────────────────────────── */
    const arts = $$(".flow .stage__art");
    const [builder, mailbox, gates, report] = arts;
    if (builder) section(builder, "top 85%").from(builder.children, { x: -30, autoAlpha: 0, duration: 0.55, ease: "power3.out", stagger: 0.1 });
    if (mailbox) {
      section(mailbox, "top 85%")
        .from(".mailbox__row", { y: -20, autoAlpha: 0, duration: 0.5, ease: "power3.out" })
        .from(".mailbox__tk", { y: -50, rotation: -8, autoAlpha: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.25);
    }
    if (gates) section(gates, "top 85%").from(gates.children, { x: 36, autoAlpha: 0, duration: 0.5, ease: "power3.out", stagger: 0.1 });
    if (report) {
      const tl = section(report, "top 85%")
        .from($$(".bars i", report), { scaleY: 0, duration: 0.9, ease: "power3.out", stagger: 0.06 })
        .from($$(".bars-axis span", report), { autoAlpha: 0, y: 6, duration: 0.4, stagger: 0.08 }, 0.4);
      $$(".stat3 dd", report).forEach((dd) => countUp(tl, dd, 0.3));
    }
    section(".trust", "top 85%").from(".trust__ic", { scale: 0, rotation: -140, duration: 0.8, ease: "back.out(2)", stagger: 0.12 });

    // Stage dots: the dashed line fills with scroll on wide screens; one by one on narrow ones
    const flow = document.querySelector(".flow");
    const stages = $$(".flow > .stage");
    const light = (stage, on) => {
      if (stage.classList.contains("is-on") === on) return;
      stage.classList.toggle("is-on", on);
      if (on) gsap.fromTo(stage.querySelector(".stage__dot"), { scale: 1.6 }, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.4)" });
    };
    const lineMM = gsap.matchMedia();
    lineMM.add({ wide: "(min-width: 1101px)", narrow: "(max-width: 1100px)" }, (ctx) => {
      if (!flow) return;
      if (ctx.conditions.wide) {
        const line = document.createElement("div");
        line.className = "flow__progress";
        flow.prepend(line);
        let marks = [];
        const measure = () => {
          const w = flow.clientWidth - 30;
          marks = stages.map((s) => (s.offsetLeft + 16 - 15) / w);
        };
        gsap.to(line, {
          scaleX: 1, ease: "none",
          scrollTrigger: {
            trigger: flow, start: "top 75%", end: "bottom 55%", scrub: 0.6,
            onRefresh: measure,
            onUpdate: (self) => stages.forEach((s, i) => light(s, self.progress >= marks[i] - 0.001)),
          },
        });
        return () => { line.remove(); stages.forEach((s) => s.classList.remove("is-on")); };
      }
      stages.forEach((s) => ScrollTrigger.create({
        trigger: s, start: "top 70%",
        onEnter: () => light(s, true), onLeaveBack: () => light(s, false),
      }));
      return () => stages.forEach((s) => s.classList.remove("is-on"));
    });
  });

  /* ── 2. Card hover in / out (mouse only) ────────────────── */
  mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
    // Tilt toward the pointer; cards with forms only lift (forms never tilt)
    const tilt = $$(".mod:not(.mod--draw), .plan__card, .stage__art, .trust li");
    const lift = $$(".demo > .card, .sizer");
    const icon = (card) => card.querySelector(".mod__ic, .trust__ic");
    const off = [];

    [...tilt, ...lift].forEach((card) => {
      const canTilt = tilt.includes(card);
      card.classList.add("hov");
      gsap.set(card, { transformPerspective: 900 });
      const rx = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3.out" });
      const ry = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3.out" });
      const max = card.matches(".trust li") ? 2 : 4;

      const enter = () => {
        gsap.to(card, { "--lift": canTilt ? "-8px" : "-4px", scale: canTilt ? 1.015 : 1, duration: 0.45, ease: "power3.out", overwrite: "auto" });
        const ic = icon(card);
        if (ic) gsap.fromTo(ic, { rotation: -16, scale: 0.86 }, { rotation: 0, scale: 1, duration: 0.7, ease: "back.out(3)", overwrite: "auto" });
      };
      const move = (e) => {
        if (!canTilt) return;
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rx(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      };
      const leave = () => {
        rx(0); ry(0);
        gsap.to(card, { "--lift": "0px", scale: 1, duration: 0.8, ease: "elastic.out(1, 0.55)", overwrite: "auto" });
      };
      card.addEventListener("pointerenter", enter);
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerleave", leave);
      off.push(() => {
        card.removeEventListener("pointerenter", enter);
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerleave", leave);
        card.classList.remove("hov");
      });
    });
    return () => off.forEach((f) => f());
  });

  // Fonts and the hero story change heights after load; re-measure the triggers
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
