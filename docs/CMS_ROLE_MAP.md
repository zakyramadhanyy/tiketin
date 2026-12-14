# CMS Tiketo: pemetaan fitur per role

Pemetaan isi `CMS_Feature_List_By_Role.pdf` ke prototipe di folder ini. Semua halaman memakai design system landing (lihat `../DESIGN.md`). Data organizer adalah **data contoh**; data superadmin disalin dari CMS asli pada 12 Nov 2026.

## File

| File | Isi |
|---|---|
| `cms.html` + `css/cms.css` + `js/cms.js` | Shell CMS: login, sidebar per role, header, router, guard UI, seluruh halaman Superadmin |
| `js/cms-organizer.js` | Seluruh halaman Organizer, paywall, modal upgrade & add-on |
| `js/cms-data.js` | Data contoh organizer + penyimpanan bersama (localStorage) untuk sinkron antar-tab |
| `scan.html` | Standalone Scanner PWA (`/scan`): Barcode gun, Kamera QR, Face recognition |
| `screen.html` | Layar panggung / TV: `#quiz`, `#bingo`, `#luckydraw`, `#photohunt` |

Daftar akun demo disembunyikan dari layar login. Ketik manual (kata sandi apa pun, min. 6 karakter): `admin@platform.id` (Superadmin), `rian@techfest2026.id` (Organizer), `sarah@apexevents.id` (Organizer tanpa event), `budi@cloudsummit.id` (belum diverifikasi).

## 1. Fitur global

| Fitur di PDF | Implementasi |
|---|---|
| Login + toggle password + error khusus | `cms.html` layar login: tombol mata, validasi email/sandi, error "belum diverifikasi finance" (budi@cloudsummit.id) dan "akun diblokir" (tenant yang diblokir superadmin) |
| Sidebar desktop & drawer mobile, grup per role, badge dinamis, user card & logout | Menu dibangun dari konfigurasi `NAV` per role; badge tenant, event, peserta, transaksi pending, log audit; grup "Layar Panggung (TV)" bisa dilipat |
| Header: judul aktif, status sesi, ID/EN | Breadcrumb grup / halaman, pill "Platform aktif" / "Sesi organizer", switch ID/EN (navigasi, header, login) |
| URL slug routing | Hash route per role: `#overview`, `#events`, `#events/ev1`, `#form-builder`, `#attendees`, `#games/quiz`, dst. Route milik role lain dialihkan ke beranda role |
| Toast, dialog konfirmasi, loading & empty state | Toast success/error/warning/info, `confirmDlg` generik, skeleton saat halaman pertama dibuka, empty state di setiap daftar |

## 2. Superadmin

Struktur menu dan fitur mengikuti admin live di admin.tiketo.id (disurvei 14 Des 2026). Tampilan memakai dunia visual Tiketo (lihat `DESIGN.md`, bagian CMS console).

| Grup | Halaman | Fitur → implementasi |
|---|---|---|
| Menu | Overview & KPI `#overview` | KPI GMV/tenant/tiket/check-in, distribusi paket, statistik add-on, pintasan (antrean, tenant, SMTP, sistem), aktivitas terkini |
| | Kelola Harga & Paket `#pricing` | Buat/edit paket (modal 2 kolom), toggle entitlement `canCustomForm`, `canScanQR`, `canFaceCheckin`, `canExportExcel`; hapus paket, atau nonaktifkan bila masih dipakai tenant; tarif sewa modul |
| | Modul & Add-on `#addons` | Add-on termasuk `PHOTO_HUNT` dan `FACE_RECOGNITION` (tarif "Belum diatur" sampai diisi), modal ubah tarif, aktif/nonaktif |
| | Pengumuman Platform `#announcements` | Form judul, kategori banner INFO/WARNING/MAINTENANCE, isi, opsi email broadcast (butuh SMTP aktif); riwayat dengan arsipkan/tayangkan lagi/hapus. Pengumuman tayang jadi banner di CMS organizer |
| Organizer | Direktori Tenant `#tenants` | Cari, **Tambah organizer** (nama, slug, email, paket; langsung aktif), **Detail** (kuota, hak akses, event, transaksi), Atur akses (paket, entitlement, add-on), sakelar ACTIVE/INACTIVE, tautan publik |
| | Direktori Event `#all-events` | Semua event lintas tenant, filter Semua/Terbit/Draf/Ditangguhkan + cari, Buat event platform (untuk tenant terpilih, cek kuota paket), aksi Publik, **Support** (masuk ke dasbor organizer), Suspend/Pulihkan |
| Transaction | Antrean Mutasi `#transactions` | Filter PENDING/VERIFIED/REJECTED, **Ekspor CSV** (mengikuti filter), badge pending di sidebar, pratinjau bukti dengan verifikasi/tolak |
| Keamanan & Audit | Tim & Akses Internal `#staff` | Penjelasan peran SUPERADMIN/FINANCE_ADMIN/MODERATOR_ADMIN, tambah staff, ubah peran, aktif/nonaktif (akun sendiri terkunci) |
| | Log Audit `#audit` | Waktu relatif + absolut WIB, filter aktor, kode aksi termasuk `CREATE_TENANT`, `SUSPEND_EVENT`, `SUPPORT_IMPERSONATE`, `BUAT_PENGUMUMAN`, `UPDATE_PLATFORM_SETTINGS`, `EXPORT_MUTASI` |
| | Status & Kendala Sistem `#system-health` | Komponen, diagnostik, riwayat insiden, badge SLA |
| Pengaturan | Platform & Pembayaran `#platform-settings` | Mode terkunci → Edit pengaturan: nama platform, WhatsApp CS, logo, favicon (langsung dipakai tab CMS), rekening bank tujuan (tambah/hapus), QRIS, instruksi pembayaran. Rekening tampil di modal upgrade organizer dan pratinjau bukti transfer |
| | Pengaturan SMTP `#smtp` | Mode server SMTP / API key relay, identitas pengirim, simpan → kirim email uji → aktif; titik mint di sidebar saat aktif |

**Mode dukungan.** Tombol Support (Direktori Event) atau "Masuk mode dukungan" (Detail tenant) membuka CMS organizer tenant itu. Header menampilkan "Mode dukungan · nama tenant" dan tombol "Kembali ke Superadmin". Masuk dan keluar tercatat di log audit; mode ini bertahan saat halaman dimuat ulang.

## 3. Organizer

| Grup | Halaman | Fitur PDF → implementasi |
|---|---|---|
| Kelola Event | Event Saya `#events` | Daftar event: progres kapasitas, status, jadwal, lokasi, checklist "siap terbit"; kuota paket + CTA upgrade/add-on; onboarding 4 langkah bila belum ada event |
| | Editor event `#events/new`, `#events/:id` | Nama, slug `/e/:slug` (otomatis dari nama), deskripsi, mulai–selesai, kapasitas (dibatasi paket), toggle Publish, toggle Face Check-In (terkunci tanpa entitlement/add-on); peta Leaflet + pemilih lokasi (Nominatim) + tautan Google Maps; modal QR pendaftaran (salin & unduh PNG); guard perubahan belum tersimpan |
| | Form Builder `#form-builder` | Lock state bila `canCustomForm` mati; tata letak Kiri/Split, Atas/Hero, Disembunyikan; unggah poster (auto-WebP); halaman wizard (tambah, urutkan, hapus); field editor 12 tipe (wajib, placeholder, deskripsi, gambar, opsi, seret/urutkan); pratinjau langsung desktop/ponsel; guard perubahan belum tersimpan |
| | Peserta `#attendees` | Ringkasan, filter hadir/belum/menunggu, cari, modal detail (profil + seluruh jawaban form, setujui/tolak, check-in manual), ekspor .xlsx (terkunci bila `canExportExcel` mati) |
| | Scanner `#scanner` | Pilih gerbang & mode (Gun / Kamera / Face terkunci), buka PWA layar penuh, salin tautan petugas, check-in cepat, riwayat scan langsung |
| | Games & Interaksi `#games/*` | Speed Quiz (soal, kontrol live, leaderboard, reset skor), Photo Bingo/Wall (pengaturan grid 3×3–5×5, mode menang, misi per kotak + preset, pemain, pemenang, reset), Lucky Draw (hadiah, peserta eligible, putar, riwayat, reset), Photo Hunt (toggle & moderasi; terkunci sampai add-on dibeli) |
| Operasional Lapangan | Radar Gerbang `#radar` | KPI hadir, arus per 15 menit, per gerbang, aliran langsung; ikut bergerak saat `scan.html` dipakai di tab lain; tombol simulasi arus |
| | Scan QR (pintasan) | Popover peluncur di sidebar (gerbang + mode) → `scan.html`; terkunci bila `canScanQR` mati |
| Layar Panggung (TV) | Tautan eksternal | Hanya untuk add-on aktif → `screen.html#quiz`, `#bingo`, `#luckydraw`, `#photohunt` |

## 4. Alur lintas role

1. Organizer membeli add-on atau mengajukan upgrade dengan bukti transfer, dan transaksi masuk Antrean Mutasi superadmin (badge +1).
2. Superadmin memverifikasi transaksi itu, lalu add-on atau paket tenant langsung aktif. Kunci di CMS organizer terbuka, dan scanner kiosk ikut membaca hak akses baru.
3. Superadmin memblokir tenant. Login organizer tenant itu ditolak dengan pesan "Akun diblokir".
4. Petugas melakukan scan di `scan.html`. Radar Gerbang, daftar Peserta, dan riwayat Scanner di CMS ikut berubah.
5. Organizer menjalankan kuis atau undian di CMS, dan `screen.html` di proyektor berganti tampilan secara langsung.

## 5. Laws of UX yang dipakai

- **Hick**: menu dipecah per role dan grup. Pilihan paket menandai satu opsi "Disarankan".
- **Miller (chunking)**: KPI dibatasi 4 angka per baris. Form dibagi per halaman wizard.
- **Jakob**: pola yang sudah dikenal dipakai: sidebar, tabel, drawer, dan dialog konfirmasi.
- **Fitts**: target di kiosk berukuran 56–60px. Tombol utama dibuat penuh lebar di layar sempit.
- **Von Restorff**: status terkunci memakai warna amber yang konsisten, dan status hasil scan memakai blok warna penuh.
- **Goal-gradient & Zeigarnik**: checklist "Siap terbit x/4", onboarding 4 langkah, dan status "Belum disimpan".
- **Doherty**: setiap aksi langsung memberi toast atau status. Skeleton hanya ~260ms.
- **Tesler**: slug terisi otomatis, kapasitas dibatasi paket, dan lokasi bisa dicari di peta.
- **Peak-end**: pengalaman ditutup dengan konfirmasi sukses yang jelas, misalnya "Silakan masuk" di kiosk dan pemenang undian di layar panggung.

## 6. Batasan prototipe

- Data organizer adalah data contoh. Statusnya tersimpan di memori dan localStorage, belum di API.
- Face recognition di `scan.html` masih simulasi. Kamera menyala, tetapi hasil cocok dipilih dari peserta terdaftar karena dataset wajah belum terhubung.
- Tarif `PHOTO_HUNT` dan `FACE_RECOGNITION` belum ada di CMS asli, jadi sengaja dibiarkan "Belum diatur".
- Bahasa EN baru mencakup navigasi, header, dan login. Isi halaman masih Bahasa Indonesia.
- Peran FINANCE_ADMIN dan MODERATOR_ADMIN bisa dibuat di Tim & Akses, tetapi belum ada akun demo yang login dengan menu terbatas.
- Data tenant dan transaksi tetap data contoh lama. Tenant nyata yang terlihat di admin live sengaja tidak disalin karena berisi email pribadi pelanggan.
- Peta, QR, dan Excel memakai library CDN (Leaflet, qrcodejs, SheetJS) yang dimuat saat dibutuhkan. Pencarian lokasi memakai Nominatim (OpenStreetMap).
