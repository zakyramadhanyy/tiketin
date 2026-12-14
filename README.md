# Tiketo

Prototipe statis platform tiket event. Tanpa build step.

Live: https://tiketinaja-three.vercel.app

## Halaman

| Halaman | Isi |
|---|---|
| `index.html` | Landing page |
| `cms.html` | CMS Superadmin dan Organizer |
| `scan.html` | Scanner gerbang |
| `screen.html` | Layar panggung / TV |

## Struktur

```
.
├── index.html, cms.html, scan.html, screen.html
├── css/
│   ├── landing.css, story.css          landing page
│   └── cms.css, scan.css, screen.css   satu file per halaman
├── js/
│   ├── app.js, story.js, gsap-motion.js   landing page
│   ├── cms.js, cms-organizer.js           CMS
│   ├── cms-data.js                        data contoh, dipakai CMS, scanner, dan layar
│   └── scan.js, screen.js
├── docs/CMS_ROLE_MAP.md                pemetaan fitur CMS per role
├── PRODUCT.md                          produk dan pengguna
└── DESIGN.md                           design system
```

## Menjalankan lokal

```sh
python3 -m http.server 8765
```

Buka http://127.0.0.1:8765
