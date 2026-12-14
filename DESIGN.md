---
name: Antigravity Ticketing
description: Daytime-sky B2B landing for an event ticketing platform. Deep-to-pale blue gradients, drifting cloud banks, soft white surfaces, one vivid blue action, Plus Jakarta Sans.
colors:
  ink: "#0a1a33"
  ink-2: "#3d4f6b"
  ink-3: "#5a6b85"
  blue: "#1366f0"
  blue-ink: "#0c54d1"
  blue-soft: "#e8f1fe"
  blue-tint: "#f4f8fe"
  sky-deep: "#1a62cf"
  sky: "#2573dd"
  sky-mid: "#78baf3"
  sky-pale: "#d6ecfd"
  white: "#ffffff"
  line: "#e4ecf7"
  ok: "#067a52"
  ok-bg: "#e3f6ee"
  warn: "#a8420a"
  warn-bg: "#fff0e3"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  headline:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  sm: "12px"
  md: "16px"
  lg: "24px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "28px"
  section: "clamp(64px, 8vw, 104px)"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.blue-ink}"
  button-light:
    backgroundColor: "{colors.white}"
    textColor: "{colors.blue}"
    rounded: "{rounded.pill}"
    height: "46px"
  button-soft:
    backgroundColor: "{colors.blue-soft}"
    textColor: "{colors.blue-ink}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.lg}"
    padding: "28px"
  input:
    backgroundColor: "{colors.blue-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "50px"
  chip:
    backgroundColor: "{colors.blue-soft}"
    textColor: "{colors.blue-ink}"
    rounded: "{rounded.pill}"
---

# Design System: Antigravity Ticketing

## Overview

A daytime sky. The page opens on a deep blue gradient that lifts toward white as the visitor scrolls, with cloud banks drifting at the edges and product UI floating on top. Surfaces are white, rounded, and separated by soft blue-tinted shadow rather than borders. The product demos (dashboard, e-ticket, gate scanner, price slider, lucky-draw wheel) are the imagery; there are no stock photos. Mood: calm, trustworthy, quick to operate.

## Colors

- **Action blue** (`#1366f0`): the only saturated action color; primary buttons, slider, active states.
- **Sky ramp** (`#1a62cf` → `#2573dd` → `#78baf3` → `#d6ecfd`): ground for the hero and the two sky panels (pricing, closing). White text sits only on `sky-deep` to `sky`; keep text out of the lighter stops.
- **Ink** (`#0a1a33`, `#3d4f6b`, `#5a6b85`): navy text on white, three steps.
- **Tints** (`blue-soft`, `blue-tint`): inner rows, inputs, chips. Text on `blue-soft` uses `blue-ink` (`#0c54d1`) to hold 4.5:1.
- **Status**: green for valid/entered, orange for pending/duplicate. Always paired with a text label.

## Typography

Plus Jakarta Sans only (400–800), loaded from Google Fonts. Display and headlines are 700 with tight tracking (-0.028 to -0.03em), balanced wrapping. Body is 400 at 1rem/1.6 with `text-wrap: pretty`. Small labels and chips are 700 at 0.6875–0.8125rem. Numerals in tables and prices use tabular figures.

## Layout

12-wide container at 1160px with a fluid 16–32px gutter. Sections breathe at `clamp(64px, 8vw, 104px)`. Bento grids vary column spans (4/2 then 2/4; 7/5 then 5/7) instead of equal tiles. Pricing and the closing CTA sit in rounded sky panels inset from the viewport edge. Breakpoints: 1080, 960, 640.

## Elevation & Depth

One soft, blue-tinted shadow for cards (`0 14px 36px -10px rgb(19 102 240 / .16)`) and a deeper one for floating objects (hero ticket, plans, sizer). No borders on cards. Inputs use an inset 1px line. The hero dashboard fades into the page with a bottom mask rather than a hard edge.

### Depth and motion layer (motion.css, motion.js)

Depth is real 3D (CSS `perspective`, `preserve-3d`, `translateZ`), never a drop-shadow trick, and always one gesture per object:

- **Hero scene**: the dashboard lies back (`rotateX` 15deg) and flattens as the page scrolls; the e-ticket and scan chip sit at `translateZ` 90px and 56px, so pointer movement shifts them against the dashboard.
- **Extruded objects**: wheel and closing tickets are stacked layers 3–5px apart, darker toward the back (`#0d4fc4 → #072d73` for the wheel, `#cfe0f8 → #9fc0ee` for tickets). Shades are derived from `blue` and `sky-pale`, not new brand colors.
- **3D bars**: each bar has a lighter top face and a darker side face (skew 45deg, depth 10px).
- **Icon tiles**: a soft gradient with a 2px edge and a lifted shadow; they tilt on hover.
- **Photo wall**: a tilted plane (`rotateX` 16deg, `rotateY` -14deg) with tiles at 0–24px depth.
- **Reveal**: elements rise 36px and fade in with an exponential ease-out, staggered 90ms by column; section headings also resolve from an 8px blur. Reveals use the `translate`, `scale` and `opacity` properties so they never fight the tilt, which owns `transform`.
- **Tilt**: cards tilt at most 3–4deg toward a mouse pointer. Not on touch, never on forms.
- **Gating**: everything above sits behind `.motion`, which `motion.js` sets unless `prefers-reduced-motion: reduce`. Without it the page is flat, static and complete.

### CMS console (cms.html): Tiketo Ops

Redesigned 14 Dec 2026. Features and page structure follow the live admin at admin.tiketo.id (Superadmin menu: MENU, ORGANIZER, TRANSACTION, KEAMANAN & AUDIT, PENGATURAN); the look is Tiketo's own and replaces the old blue floating-frame clone. Operate mode: the tool disappears into the task, and brand lives in the sidebar, the action color and the status dots.

- **Frame**: full-bleed, no floating card. Navy sidebar (`#08143e`, 280px, collapses to 76px) beside a neutral lavender canvas (`#f7f6fb`) of white 16px cards. Header is white, 64px, with a 1px `#e8e6f1` hairline.
- **Sidebar**: Tiketo ticket mark + "Tıketo" wordmark (mint dot on the i) + `CMS`. Group labels `#8c93b8` at 0.65rem/800, items `#c9cde3`. Active item is a filled violet pill (`#5405f3`, white text, no edge marker). Counts sit in translucent white badges; pending work (Antrean Mutasi) uses amber `#ffd9a8` on `#6b2e00`. Role chip and live dots are mint (`#2de696` / `#70f9ab`).
- **Color roles**: violet `#5405f3` for primary buttons, selection, segmented thumbs and focus; `accent-soft #f1eaff` + `accent-ink #4704d3` for neutral chips; mint-ink `#0a6a44` on `#e2fbef` for success; `#a8420a` on `#fff0e3` for pending/warn; `#b42318` on `#fde8e8` for rejected/suspended. Status chips always carry text.
- **Surfaces**: one card shadow (`0 1px 2px rgb(8 20 62/.05), 0 10px 28px -16px rgb(8 20 62/.18)`), no borders on cards. Table heads `#f4f2fa`, uppercase 0.6875rem/800. Inner rows (read-only settings, bank rows, assets) use the canvas tint, never a nested card.
- **Login**: navy field with one violet glow at the top right; white card, violet submit.
- **Motion**: unchanged from the previous console: sliding segment thumbs, count-up KPIs, 260ms skeleton on first visit, toasts on a navy pill (mint check icon). All yields to `prefers-reduced-motion`.
- **Scanner kiosk (`scan.html`)** shares the violet action color. **Stage screen (`screen.html`)** is untouched: attendee-facing, its own dark sky world.

### CMS per role (cms.html + js/cms.js + js/cms-organizer.js + js/cms-data.js) and field surfaces

The CMS is one shell with a login screen; the role of the signed-in account decides the menu (see `CMS_ROLE_MAP.md`). Shared rules added for the role build:

- **Paywall / locked state**: a locked feature stays visible and navigable (amber lock chip in the nav, tab, or mode card) and opens a lock panel that says what is missing, which plans or add-ons unlock it, and one primary CTA (upgrade or buy add-on). Never hide a paid feature silently, never disable it without an explanation.
- **Guard UI**: toasts come in four kinds (success mint, error red, warning amber, info violet icon on the navy pill); destructive or session-ending actions use the confirm dialog with a red alert tile; editors (event editor, form builder) mark unsaved state (amber dot + sticky ink save bar) and intercept navigation with a three-way dialog (stay / discard / save and continue).
- **Loading and empty**: the first visit to a page shows a shimmer skeleton for ~260ms; every list has an empty state that names the next step.
- **Support mode**: a Superadmin can enter an organizer's CMS from Direktori Event or tenant Detail. The header swaps the session pill for a navy bar ("Mode dukungan · tenant") with a white "Kembali ke Superadmin" button; entry and exit are audited.
- **Platform announcements**: published from Pengumuman Platform, shown as a dismissible banner at the top of every organizer page (INFO violet, WARNING amber, MAINTENANCE red).
- **Scanner kiosk (`scan.html`)**: Operate mode outdoors. Light high-contrast surfaces, 56–60px targets, full-bleed result panel in solid ok `#05603f` / warn `#8a3a00` / bad `#9b1c1c` with the verdict in 2–3.5rem type, plus sound and vibration.
- **Stage screen (`screen.html`)**: projector in a dim hall, so it is the only dark surface: the landing's deep sky (`#1a5cc4 → #0b3f9e → #071f52`) with display type up to 6rem. Quiz answer tiles keep four fixed hues (red, blue, amber, green) because players match them by colour from their phones.

## Shapes

Cards 24px, inner rows 12–16px, controls and chips are pills. QR tiles 12px.

## Components

- **Nav**: floating pill; transparent white-on-sky at top, white frosted bar after scrolling. Collapses to a menu panel under 960px.
- **Buttons**: primary (blue), light (white on sky), ghost (translucent on sky), soft (blue-soft). Min height 46px, 38px for small.
- **Cards**: white, 24px radius, no border. Inner content uses tinted rows, never a second card.
- **Plan cards**: the recommended plan lifts 10px with a white ring and shows a "Direkomendasikan" chip.
- **Interactive demos**: registration form → ticket with QR; gate scanner with valid/duplicate simulation and history; capacity slider; lucky-draw wheel. All use demo data labelled as such.

## Do's and Don'ts

- Do keep white text on `sky-deep`/`sky` only; clouds stay below text.
- Do label illustrative data ("data contoh", "tampilan contoh").
- Do use `blue-ink` for text on `blue-soft`.
- Don't add customer logos, testimonials, or metrics the product does not state.
- Don't put cards inside cards, or add kickers above headings.
- Don't use gradient text, hard offset shadows, or emoji as icons.
- Don't add motion beyond the layer above: one reveal style, one tilt, one scroll-driven hero, cloud drift, floating cards, and demo state changes.
- Don't tilt or reveal interactive forms; keep 3D objects out of the text column.
- Do honor `prefers-reduced-motion`, and keep `html { overflow-x: clip }` so staged elements never widen the mobile viewport.
