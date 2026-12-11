---
version: alpha
name: KIREI
description: Sistem reservasi ruangan, kendaraan, dan GOR kampus Universitas Dian Nuswantoro.

colors:
  primary: "#1e3a8a"
  primary-hover: "#1e40af"
  primary-soft: "#f0f5fe"
  on-primary: "#ffffff"
  primary-tint: "#e2ecff"
  primary-tint-border: "#b7cfff"
  secondary: "#ffd23f"
  secondary-strong: "#ffd23f"
  secondary-soft: "#fff9e0"
  secondary-ink: "#8a6400"
  on-secondary: "#1e3a8a"
  page: "#f4f6fb"
  surface: "#ffffff"
  border: "#dedfe1"
  border-focus: "#3c82f6"
  ink: "#000000"
  muted: "#5f6368"
  danger: "#8e1b2a"
  danger-strong: "#8e1b2a"
  danger-soft: "rgb(142 27 42 / 0.15)"
  info: "#3c82f6"
  info-soft: "rgb(60 130 246 / 0.15)"
  success: "#037a3f"
  success-strong: "#037a3f"
  success-soft: "rgb(3 122 63 / 0.12)"
  warning: "#e06902"
  warning-strong: "#e06902"
  warning-soft: "rgb(224 105 2 / 0.15)"
  stat-accent: "#1462e8"
  stat-accent-soft: "#70acf8"
  stat-teal: "#0f766e"
  stat-teal-soft: "rgb(27 167 148 / 0.15)"
  stat-yellow: "#b88a00"
  schedule: "#0080ff"
  schedule-soft: "#d9ecff"
  booked: "#ff7700"
  booked-soft: "#ffebd9"
  neutral-soft: "rgb(222 223 225 / 0.5)"
  chip: "#eaeaea"
  plan-available: "#d9d9d9"
  plan-selected: "#2563eb"
  plan-booked: "#8e1b2a"
  plan-filtered: "#c4c7cc"
  hero-start: "rgb(30 50 105 / 0.85)"
  hero-end: "rgb(15 14 127 / 0.85)"

typography:
  display:
    fontFamily: DM Sans
    fontSize: 48px
    fontWeight: 700
    lineHeight: 1.25
  headline-lg:
    fontFamily: DM Sans
    fontSize: 30px
    fontWeight: 600
    lineHeight: 38px
  headline-md:
    fontFamily: DM Sans
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  title:
    fontFamily: DM Sans
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-md:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: DM Sans
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-lg:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-md:
    fontFamily: DM Sans
    fontSize: 12px
    fontWeight: 600
    lineHeight: 20px
  label-sm:
    fontFamily: DM Sans
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
  micro:
    fontFamily: DM Sans
    fontSize: 10px
    fontWeight: 500
    lineHeight: 14px
  stat-value:
    fontFamily: DM Sans
    fontSize: 32px
    fontWeight: 600
    lineHeight: 25px
  brand-name:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
  brand-tagline:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px

rounded:
  sm: 4px
  inner: 6px
  md: 8px
  lg: 10px
  xl: 14px
  full: 9999px

spacing:
  "2xs": 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  "2xl": 24px
  touch-target: 44px
  header-height: 69px
  sidebar-width: 250px
  drawer-width: 288px

motion:
  state-change:
    duration: 150ms
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)"
  hover-lift:
    duration: 300ms
    timingFunction: ease-out
  landing-reveal:
    duration: 800ms
    timingFunction: ease-out

components:
  page:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: 16px
    height: "{spacing.touch-target}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-danger:
    backgroundColor: "{colors.danger-strong}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    height: "{spacing.touch-target}"
  button-danger-hover:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "{spacing.touch-target}"
  button-outline-hover:
    backgroundColor: "{colors.page}"
  button-primary-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  button-primary-outline-hover:
    backgroundColor: "{colors.primary-soft}"
  button-primary-outline-active:
    backgroundColor: "{colors.primary-tint}"
  button-success-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.success}"
  button-success-outline-hover:
    backgroundColor: "{colors.success-soft}"
  button-danger-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger-strong}"
  button-danger-outline-hover:
    backgroundColor: "{colors.danger-soft}"
  badge-primary:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  badge-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
  badge-success:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    rounded: "{rounded.sm}"
  badge-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    rounded: "{rounded.sm}"
  badge-neutral:
    backgroundColor: "{colors.neutral-soft}"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
  status-pill:
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    width: 96px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
    height: "{spacing.touch-target}"
  input-disabled:
    backgroundColor: "{colors.page}"
  chip-radio:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    height: "{spacing.touch-target}"
  chip-radio-selected:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
  nav-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: "{spacing.touch-target}"
  nav-item-hover:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
  nav-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  segmented-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.inner}"
    height: "{spacing.touch-target}"
  modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
    width: 464px
  popover:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.xl}"
    width: 310px
  stat-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  booking-card-lecture:
    backgroundColor: "{colors.schedule-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
  booking-card-booked:
    backgroundColor: "{colors.booked-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
  plan-room-available:
    backgroundColor: "{colors.plan-available}"
    textColor: "{colors.ink}"
  plan-room-selected:
    backgroundColor: "{colors.plan-selected}"
    textColor: "{colors.on-primary}"
  plan-room-booked:
    backgroundColor: "{colors.plan-booked}"
    textColor: "{colors.on-primary}"
---

# KIREI Design System

## Overview

KIREI adalah aplikasi reservasi fasilitas kampus Udinus: ruangan, GOR, dan kendaraan. Penggunanya dosen, organisasi (Ormawa/UKM), operator, admin fakultas, dan admin universitas. Ada dua wajah antarmuka:

- **Aplikasi (setelah login):** alat kerja yang padat dan tenang. Latar abu sangat muda, kartu putih berbingkai tipis, satu warna biru tua untuk aksi dan posisi aktif. Informasi (jadwal, status, kode ruangan) lebih penting daripada dekorasi.
- **Publik (landing dan login):** lebih lapang dan ekspresif, dengan foto kampus, overlay biru, heading besar, bayangan, dan animasi masuk.

Gaya ekspresif halaman publik tidak dibawa ke halaman aplikasi.

Sumber nilai: `src/styles/tokens.css` (dari Figma "KIREI - RESERVASI" halaman V3) dan komponen di `src/components/`. Jika dokumen ini berbeda dengan `tokens.css`, `tokens.css` yang benar dan dokumen ini diperbarui.

## Colors

### Inti

- **primary** `#1e3a8a`: biru tua. Tombol utama, menu aktif, label field, heading beraksen. `primary-hover` untuk hover.
- **primary-soft** `#f0f5fe`: hover netral, pilihan terpilih, avatar tanpa foto.
- **primary-tint** dan **primary-tint-border**: drop zone, time picker, state active tombol primary-outline.
- **secondary** `#ffd23f` (kuning terang): pendamping `primary`, dipakai **hanya sebagai isian**: item aktif sidebar, segmen aktif, chip terpilih, hari terpilih, halaman aktif paginasi, nomor tahapan, slot dipilih. Teks dan ikon di atasnya memakai **`on-secondary`** (saat ini `primary` navy, ~7,6:1; ganti nilainya di `tokens.css` untuk kembali ke `ink`); teks putih di atas kuning ~1,4:1, jangan. **secondary-strong** bernilai sama, dipertahankan sebagai nama untuk isian terpilih. Kuning di atas putih terlalu pudar, jadi ikon, garis grafik, panah, dan teks aksen memakai **secondary-ink** `#8a6400` (~5,6:1 di atas putih). **secondary-soft** `#fff9e0` untuk hover dan tint. Kuning bukan warna status.
- **page** / **surface**: latar halaman / kartu, sidebar, dialog. Header aplikasi memakai `page` 90% dengan blur supaya menyatu dengan latar.
- **border** `#dedfe1`: satu-satunya garis pemisah. **border-focus** `#3c82f6` khusus outline fokus.
- **ink** / **muted**: teks utama / teks sekunder.

### Status

`danger`, `success`, `warning`, dan `info` punya pasangan `-soft` transparan untuk latar badge. Varian `-strong` dipakai untuk isi tombol dan garis; saat ini nilainya sama dengan warna dasarnya.

### Warna domain (jangan dipakai di luar konteksnya)

- **Kalender ruangan:** `schedule` (biru) untuk jadwal kuliah, `booked` (oranye) untuk reservasi. Isi memakai `-soft`, bingkai memakai warna penuh, teks `ink`. Slot dan ruangan yang **dipilih** memakai `secondary-strong` dengan teks `ink`; hover slot kosong bergaris putus `secondary-ink` di atas `secondary-soft`.
- **Tahapan reservasi:** tanpa latar; nomor bulat `secondary-strong` dengan angka putih, dihubungkan panah `secondary` (ke kanan dari `sm`, ke bawah di mobile).
- **Denah lantai:** `plan-available`, `plan-selected`, `plan-booked`, `plan-filtered`.
- **Log Reservasi dashboard:** tanggal yang ada reservasinya (lewat maupun mendatang) memakai `primary-soft` dengan teks `primary`; hari ini ditandai titik.
- **Stat tile dashboard:** soft card putih; angka `ink` di sub-kotak `page`, label `muted`. Hue per metrik hanya mewarnai ikon polos 24px di kiri judul (tanpa kotak latar), tidak pernah teks atau latar kartu: Ruangan `primary`, Kendaraan `stat-yellow`, GOR `stat-violet` `#7c6cf0` di Admin Universitas (GOR tidak kuning supaya tidak tertukar dengan aksen). Kartu ringkasan Ruangan di Admin Universitas disorot: latar `primary`, teks putih, label `primary-tint`, sub-kotak putih 10%.
- **Grafik tren reservasi:** Berhasil `primary`, Dibatalkan `secondary-ink`.
- **Overlay login:** gradien `hero-start` ke `hero-end`, atas ke bawah.

### Kontras (WCAG AA, teks normal 4.5:1)

Pasangan inti lolos: putih di `primary` 10.4:1, `muted` di `surface` 6.1:1, `primary` di `primary-soft` 9.5:1, `danger` di `danger-soft` 6.9:1. `success` di `success-soft` lolos tipis (4.6:1).

**Belum lolos** (nilai dicatat apa adanya dari kode; rasio dihitung di atas putih):

| Pasangan | Rasio | Dipakai di |
|---|---|---|
| `warning` di `warning-soft` | 2.8:1 | badge warning |
| `info` di `info-soft` | 3.1:1 | pasangan info |
| `warning` di `surface` | 3.4:1 | teks warning |

Komentar di kepala `tokens.css` menyebut warna pengganti yang lolos AA (mis. warning `#b03a0a`), tetapi nilai token di bawahnya berbeda. Jangan menambah pemakaian pasangan di tabel untuk teks kecil sampai ini diputuskan.

**Catatan linter** (`npx @google/design.md lint DESIGN.md`): linter tidak memperhitungkan transparansi warna `-soft`, sehingga badge danger, success, dan warning dilaporkan 1.0:1 atau 1.8:1. Rasio sebenarnya di atas putih: danger 6.9:1, success 4.6:1, warning 2.8:1 (tidak lolos). Peringatan untuk token `motion` muncul karena versi linter yang terbit belum mengenali kunci itu, walau spesifikasi mencantumkannya.

Jangan menyampaikan status hanya dengan warna: sertakan teks (label badge, legenda kalender).

## Typography

- **DM Sans** (`font-sans`) untuk seluruh UI, bobot 400, 500, 600, 700. Italic tersedia. Dipilih karena lebih rapat dari Poppins, jadi teks kecil (tabel, badge, sidebar, placeholder) lebih banyak yang muat tanpa dikecilkan.
- **Inter** (`font-brand`) hanya untuk nama brand dan nama hari di kalender.

Skala aplikasi kecil dan padat: `body-sm` 12px dan `body-md` 14px adalah teks harian, `label-sm` 11px untuk badge, error field, dan label caps. `micro` 10px hanya untuk grid yang sangat padat; jangan dipakai untuk teks yang harus dibaca agar bisa bertindak.

- Hierarki dibangun dari bobot (500/600) lebih dulu, baru ukuran.
- Label field: 12px `primary`. Label ringkasan/detail: 11px uppercase `primary` dengan tracking lebar.
- Tabel: 12px dengan tracking lebar; header bobot 500 warna `muted` di atas `page` 60%, sel ber-padding vertikal 12px.
- Angka yang dibandingkan secara vertikal (jam, slot) memakai `tabular-nums`.
- `display` hanya untuk landing dan login (30px di mobile, 36px di tablet, 48px di desktop). Bobot 700 di landing memakai DM Sans 700 yang dimuat sungguhan.

## Layout

Basis spasi 4px (skala Tailwind). Jarak yang dominan: 4, 8, 12, dan 16px. 20px untuk padding dialog, 24px untuk gutter desktop dan padding sel tepi tabel.

**Shell aplikasi**

- Desktop (mulai `md`, 768px): sidebar tetap 250px di kiri, header sticky 69px, konten fleksibel.
- Di bawah `md`: sidebar menjadi drawer 288px (maksimum 85vw) dengan backdrop `ink` 40%.
- Padding konten: 16px horizontal (24px dari `md`), 20px atas, 24px bawah.
- Header berisi breadcrumb satu baris yang bisa digeser; judul halaman ada sebagai `h1` khusus pembaca layar. Tombol menu mobile berupa kotak `surface` dengan `shadow-card`.
- Item menu: radius `xl`, teks `muted` bobot 500, hover latar `page`. Item aktif `secondary-strong` (kuning) dengan teks `on-secondary` bobot 600 dan `shadow-segment`; induk yang anaknya aktif berteks `secondary-ink` bobot 600 tanpa latar. Hover `secondary-soft` dengan teks `secondary-ink`. Submenu bergaris kiri 2px `border`.

**Responsif:** mobile-first. Kelas tanpa prefix untuk 375px; `sm` dan `lg` adalah breakpoint utama; `xl` untuk grid kartu lebar. Dialog selalu menyisakan 16px di tiap sisi. Tabel dan kalender yang lebar menggulir di dalam wadahnya, dengan kolom ruangan dan aksi dibuat sticky; tabel daftar diganti daftar `dl` di bawah `lg`.

- Di 375px tidak boleh ada konten terpotong atau scroll horizontal di level halaman.
- Toolbar kepala kartu (`ListToolbar`): di mobile, pencarian dan Filter berbagi baris pertama (Filter di tepi kanan), lalu tombol aksi di baris berikutnya, rata kanan supaya menu seperti Unduh Laporan tidak keluar layar; dari `lg` urutannya pencarian, Filter, aksi (aksi utama paling kanan) dalam satu baris bila muat, dan tetap membungkus rata kanan bila tidak. Kelola Reservasi (Persetujuan dan Riwayat, semua role) memakai toolbar yang sama di atas tabelnya: cari pemesan/ruangan/keperluan, Filter berisi Hard Copy + Pemesan di Persetujuan atau Status + Pemesan di Riwayat (kendaraan tanpa Pemesan), dan Unduh Laporan mengikuti hasil filter.
- Dua gaya filter saja: halaman kalender/jadwal (Buat Reservasi, Reservasi Internal, Kelola Jadwal) memakai kotak `FilterField` yang selalu terlihat karena gedung/lantai/tanggal wajib dipilih; halaman daftar/tabel memakai pencarian + tombol Filter karena filternya opsional.
  - `FilterField` punya dua varian. `card` (Buat Reservasi / Reservasi Internal ruangan): soft card putih sendiri di atas `page`, ikon `secondary-ink` 18px, label `muted` 12px, nilai `ink` 14px bobot 500; tiga kotak sama lebar dalam satu baris dari `sm`, bertumpuk di mobile, di bawah kartu Tahapan Reservasi. `inset` (default, filter di dalam kartu): kotak `page` radius `xl` tanpa bingkai.
  - Buat Reservasi GOR mengikuti susunan ruangan: kartu Tahapan Reservasi sendiri, lalu kartu filter `card` Lokasi GOR (ikon pin), lalu kartu strip hari + slot jam. Di `lg`, Tahapan dan Lokasi GOR selebar dua kolom; kalender dan kolom form kanan mulai di baris yang sama supaya tingginya sejajar. Dengan lebih dari satu GOR, langkah 1 berbunyi "Pilih GOR & tanggal"; dengan satu GOR, kartu lokasi menjadi teks statis berikon pin dan langkah 1 "Pilih tanggal".
  - Pilihan di filter `card` memakai `FilterSelect` (combobox select-only buatan sendiri, bukan `<select>` bawaan), supaya daftarnya tetap di dalam layar dan bergaya soft card: daftar menggantung di bawah kotak filter selebar kotaknya, radius `2xl`, `shadow-lg`, opsi 44px, opsi aktif berlatar `secondary-soft`, opsi terpilih teks `secondary-ink` dengan centang. Keyboard mengikuti pola WAI-ARIA: panah, Home/End, Enter/Spasi, Escape, dan huruf untuk melompat.
  - Tidak ada `<select>` bawaan yang terlihat. Dropdown di form memakai `SelectInput` (API sama dengan `<select>`, berisi `<option>`, bisa `register()`): pemicunya bergaya input (`min-h-11`, radius `xl`, bingkai `border`) dan daftarnya sama dengan `FilterSelect`. Varian `compact` untuk jumlah per halaman (daftarnya membuka ke atas). Select bawaan tetap ada tersembunyi untuk nilai form; di test, pilih lewat `getByLabelText(label, { selector: "select" })`.
  - Semua input tanggal memakai `DatePicker` (kalender bulan buatan sendiri, bukan `<input type="date">`). Varian `field` untuk formulir: pemicu berbingkai seperti `INPUT_CLASS`, panel menempel ke kiri field, placeholder "Pilih tanggal". Varian `filter` lewat `FilterDatePicker`: panel soft card radius `2xl` selebar maks. 320px yang menempel ke kanan kotak filter, minggu mulai Senin, sel hari 40px radius `xl`. Hari terpilih `secondary-strong` teks `ink`, hari ini teks `secondary-ink` dengan titik di bawah, hari sebelum `min` pudar dan tak bisa dipilih. Keyboard: panah per hari/minggu, Page Up/Down per bulan, Home/End awal/akhir minggu, Escape menutup.
  - Dipakai di filter Lokasi, Lantai, Tanggal reservasi ruangan, Lokasi GOR, serta Lantai dan Tanggal Kelola Jadwal. `DatePicker` varian `field` dipakai di tanggal Mulai/Selesai reservasi kendaraan dan semester di dialog Import Jadwal.
- `Popover` membuka ke kiri dari tepi kanan pemicunya (`right-0`, lebar `min(310px, 100vw - 2rem)`), jadi pemicunya harus berada di tepi kanan wadah di mobile.
- Target sentuh minimal 44px.

**Halaman publik:** kontainer `max-w-7xl` (FAQ `max-w-4xl`), hero setinggi layar, judul seksi di tengah dengan jarak bawah 48px (64px dari `lg`).

**Ikon:** semua ikon dari [Lucide](https://lucide.dev/icons/) (ISC): garis 2px, viewBox 24, sudut membulat. File di `public/icons/` adalah SVG Lucide dengan nama file lama tetap; warna garisnya diset ke warna asli (untuk `<Image>`), sedangkan `MaskIcon` memakai warna teks. Ikon baru: ambil dari Lucide, jangan menggambar sendiri. Ikon inline (`<svg>` di kode, mis. X, menu, chevron, kendaraan) juga memakai path Lucide.

**Target sentuh:** minimum 44px untuk tombol, input, item navigasi, dan tombol ikon. Pengecualian hanya di dalam grid padat (mis. tombol "Detil" 32px, dengan seluruh kartu ikut bisa diklik).

## Elevation & Depth

Halaman aplikasi memakai **soft card**: `Card` putih bersudut `2xl` (18px) tanpa bingkai, dipisahkan dari `page` oleh `shadow-card`. Wadah lain yang masih ditulis manual dengan `border border-border` belum dipindahkan; ikuti `Card` untuk wadah baru.

Bayangan hanya untuk lapisan yang mengambang:

- `shadow-card` (`0 6px 24px` primary 6%): `Card`, wadah segmented picker, dan tombol menu mobile.
- `shadow-segment` (`0 2px 8px` kuning 50%): segmen aktif di segmented picker.
- `shadow-sm`: bar checkout sticky.
- `shadow-lg`: popover dan toast.
- Dialog: tanpa bayangan khusus, dipisahkan backdrop `ink` 40%.
- `shadow-xl` / `shadow-2xl`: terutama halaman publik.

Urutan z: header 20, popover dan sel sudut kalender yang sticky 30, daftar `FilterSelect` 40 (harus di atas sel sudut kalender di bawahnya), drawer dan toast 50. Dialog memakai top layer native.

## Shapes

- `sm` 4px: indikator kecil.
- `inner` 6px: tidak dipakai lagi di halaman aplikasi.
- `lg` 10px juga untuk segmen di dalam segmented picker; wadahnya `xl`.
- Penanda halaman aktif paginasi: kotak 32px `lg` berisi `secondary-strong` dengan angka putih. Tombol panah paginasi dan tombol aksi ikon di tabel memakai `xl`.
- `xl` 14px: semua kontrol yang bisa ditekan atau diisi: `Button`, `INPUT_CLASS`, `DatePicker`, chip pilihan, item menu, tombol ikon 44px, kotak info di dalam kartu, CTA hero, item menu sidebar.
- `2xl` 18px: permukaan: `Card`, `Modal`, `ResultDialog`, `Popover`, daftar `FilterSelect`, kalender `DatePicker`, `Toast`, panel halaman kosong/error. Permukaan tanpa bingkai, dibedakan dengan `shadow-card` (di atas `page`) atau `shadow-lg` (mengambang).
- `md` 8px tinggal untuk `Badge` kecil.
- Kotak info di dalam kartu atau dialog (ringkasan, aturan, daftar centang, pratinjau, kanal kontak Sarpras, reservasi hari ini di dashboard peminjam): latar `page` radius `xl` tanpa bingkai. Bingkai tetap untuk isian dan kotak baca-saja yang meniru isian. Kotak yang bisa diklik (kanal kontak, reservasi hari ini) ber-hover `primary-soft`.
- Panel yang berdiri di atas `page` (kerangka loading, panel operator, bar checkout): soft card `2xl` tanpa bingkai; bar checkout yang sticky memakai `shadow-lg`.
- Pilihan berupa kartu atau kotak (jenis fasilitas, jenis kendaraan, jenis perjalanan, akses gedung, hard copy): terpilih berbingkai `secondary-ink` di atas `secondary-soft`, hover `secondary-soft`; checkbox dan radio beraksen `secondary-ink`. Hari terpilih di GOR, slot GOR terpilih, dan nomor langkah di panel operator memakai isian `secondary-strong` dengan teks `ink`. Chip slot di bar checkout: bingkai `secondary`, latar `secondary-soft`, teks `secondary-ink`. Penanda status (Reservasi, Jadwal Kuliah, Disetujui) tetap memakai warna statusnya sendiri, bukan aksen.
- Chip pilihan (`ChipRadios`): pil `rounded-full` 44px dalam grid 2 kolom sama lebar, teks 13px. Belum terpilih: putih berbingkai `border`, hover `secondary-soft`. Terpilih: `secondary-strong` teks `ink` bobot 500 dengan centang 14px dan `shadow-segment`. Hover item menu juga `secondary-soft`.
- Popover filter: judul grup 12px `muted` bobot 500, jarak antar grup 16px, radio dan checkbox ber-aksen `secondary-strong`. Footer `FilterFormFooter` dipisah garis `border` selebar panel: Reset tombol teks `muted` di kiri, Terapkan `primary` di kanan. Tombol Filter menampilkan badge bulat putih berisi jumlah grup yang bukan default (`activeCount`), atau titik putih bila jumlahnya tidak dihitung.
- `full`: avatar dan indikator bulat.

Radius lebih besar (`rounded-3xl`, `rounded-4xl`) hanya di landing dan kartu login. Elemen anak memakai radius lebih kecil daripada induknya. Hindari garis aksen di sisi kiri kartu; bedakan dengan isi soft dan bingkai penuh.

## Motion & Micro-interaction

- **Aplikasi:** hanya perubahan state (`transition-colors`, 150ms), rotasi chevron submenu, dan `brightness` saat hover kartu kalender.
- **Landing:** Framer Motion, fade dan geser saat masuk (800ms, jeda bertahap 200ms), reveal sekali saat masuk viewport, CTA naik 2px saat hover (300ms).
- `prefers-reduced-motion` dihormati secara global di `globals.css`; animasi Framer Motion di landing diatur lewat `MotionConfig`.
- Jangan menambah animasi masuk pada halaman aplikasi, tabel, atau dashboard.

## Voice & Content Strategy

- Teks UI berbahasa **Indonesia**; kode berbahasa Inggris. Pengguna disapa **"Anda"**.
- Lugas: sebutkan apa yang terjadi dan langkah berikutnya.
- **Judul** dialog hasil memakai Title Case ("Surat Gagal Diunggah", "Pengaduan Terkirim"). Kalimat isi memakai sentence case.
- **Tombol:** kata kerja pendek ("Terapkan", "Detil", "Pilih", "Batalkan"). "Detil" adalah ejaan yang dipakai produk.
- **Empty state:** "Belum ada ..." bila data memang belum ada, "Tidak ada ... yang cocok dengan filter" bila tersaring. Tambahkan apa yang akan mengisinya atau apa yang bisa dilakukan. Contoh: "Belum ada laporan. Laporan dari peminjam akan muncul di sini."
- **Loading:** "Memuat ..." dibacakan pembaca layar lewat `PageSkeleton`.
- **Error:** "Gagal [aksi]. Coba lagi."
- **Waktu** selalu WIB, diformat lewat `src/lib/date.ts`: "Rabu, 18 Nov 2026", "18 November 2026", "09.30 - 10.20 WIB" (jam memakai titik), "25 Feb 13.45 WIB".
- Pemisah metadata sebaris: " · ".
- **Brand di UI:** nama dan tagline diambil dari `src/config/site.ts` (saat ini "Bengkel Koding", "Coworking Space"). Jangan menulisnya langsung di komponen.

## Components

Komponen generik ada di `src/components/` dan tidak boleh memuat istilah domain. Gunakan ulang sebelum membuat baru.

| Kebutuhan | Komponen | Catatan |
|---|---|---|
| Tombol | `ui/Button.tsx` | Varian: primary, danger, outline, primary-outline, success-outline, danger-outline. Disabled: opacity 50% |
| Badge status | `ui/Badge.tsx` | `size="md"` adalah pill status di tabel (lebar minimum 96px, `rounded-full`); `size="sm"` bersudut `md` |
| Kartu | `ui/Card.tsx` | Bingkai 1px, tanpa padding bawaan |
| Dialog | `ui/Modal.tsx` | `<dialog>` native. Lebar: default 464px, medium 640px, wide 896px. Footer rata kanan |
| Hasil aksi | `feedback/ResultDialog.tsx` | Sukses atau gagal, satu tombol, lebar 348px |
| Notifikasi | `ui/Toast.tsx` | Kanan bawah, hilang setelah 4 detik, `role="status"` |
| Popover | `ui/Popover.tsx`, `ui/FilterPopoverButton.tsx` | Tutup dengan Escape atau klik luar |
| Field | `form/Field.tsx` | `INPUT_CLASS`, `SelectInput`, label plain atau caps, error di bawah input |
| Filter halaman | `form/FilterField.tsx` | Label kiri, kontrol kanan, satu bingkai |
| Pilihan | `form/ChoiceGroups.tsx` | `RadioRow`, `ChipRadios`, `CheckboxGrid` |
| Navigasi | `layout/Shell.tsx`, `ui/Breadcrumb.tsx`, `ui/SegmentedNav.tsx` | Segmented picker menyimpan pilihan di URL. `SegmentedNav` dan `TypeViewSwitch` sama tampilannya: wadah `surface` + `shadow-card`, segmen aktif `secondary-strong` dengan teks `ink`, segmen lain `muted` |
| Switch tipe di kartu dashboard | `shared/admin-dashboard/TypeViewSwitch.tsx` | Tampilan segmented picker, tetapi pilihannya lokal di kartu: Semua + satu per tipe. Dipakai grafik Distribusi Reservasi serta kartu Permohonan dan Hari Ini Admin Universitas; tab satu tipe menyembunyikan kolom Tipe dan mengarahkan "Lihat/Tinjau semua" ke halaman tipe itu |
| Tabel | `ui/table.ts` | Konstanta kelas bersama untuk semua role. Pola halaman daftar mengikuti Riwayat Reservasi (`ReservationHistoryTable`): judul kartu di kiri; di kanan `ui/ListToolbar.tsx` (pencarian, `FilterPopoverButton` tepat di sebelahnya, lalu aksi dengan aksi utama `TOOLBAR_ACTION_CLASS` ber-ikon plus paling kanan; isi popover `form/ChoiceFilterForm.tsx` atau form khusus seperti `RoomFilterForm`), sel berisi teks biasa, kolom Status dan Aksi rata tengah, pagination menempel di bawah kartu, dan di bawah `lg` diganti daftar `dl` |
| Paginasi | `ui/Pagination.tsx`, `ui/LinkPagination.tsx` | Opsi 5, 10, 20 per halaman |
| Lainnya | `ui/Avatar.tsx`, `ui/MaskIcon.tsx`, `ui/MenuButton.tsx`, `charts/LineChart.tsx`, `brand/AppBrand.tsx` | |
| State halaman | `feedback/PageSkeleton.tsx`, `feedback/RouteError.tsx`, `feedback/ComingSoon.tsx` | |

**Interaksi**

- Fokus: outline 2px `border-focus`, offset 2px (global).
- Input: hover memberi bingkai `primary` 50%, fokus bingkai `primary`, `aria-invalid` bingkai `danger-strong`.
- Hover netral: latar `primary-soft`. Active: latar `border`.
- Ikon: SVG di `public/icons/`; tombol ikon wajib punya `aria-label` berbahasa Indonesia.

## Do's and Don'ts

**Lakukan**

- Pakai utility dari token (`bg-primary`, `text-muted`, `rounded-xl`).
- Pakai komponen di `src/components/` dan konstanta kelas bersama.
- Jaga target sentuh 44px dan fokus yang terlihat.
- Sediakan state loading, kosong, dan error untuk setiap daftar.
- Tambah token baru di `tokens.css`, lalu catat di dokumen ini.

**Jangan**

- Menulis hex atau nilai radius langsung di komponen. Pengecualian yang ada: HTML cetak di `ReportQrDialog.tsx`.
- Memberi bayangan pada kartu aplikasi.
- Memakai warna kalender, denah, atau stat tile untuk keperluan lain.
- Memakai Inter di luar brand dan nama hari kalender.
- Membawa gradien, radius besar, atau animasi landing ke halaman aplikasi.
- Memasang garis aksen dekoratif di sisi kiri kartu.
- Memakai teks `warning` atau `info` kecil di latar soft sebelum kontrasnya diperbaiki.
