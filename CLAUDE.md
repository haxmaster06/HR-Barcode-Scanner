# HR QR-Talent Screening System — HBM Corporation

## ⚠️ STATUS: PRODUCTION — BACA SEBELUM EKSEKUSI APAPUN

Project ini **sedang berjalan di production** (`https://hrqr.hbmnet.co.id`, applicant portal `https://hbm-careers.site`).
Database `hr_recruit_db` berisi **data pelamar & campaign asli**. Tidak ada asumsi "ini cuma local".

### Aturan mutlak (jangan dilanggar tanpa izin eksplisit user)

**JANGAN PERNAH menjalankan perintah yang menghapus / mereset data**, termasuk tapi tidak terbatas pada:

- `php artisan migrate:fresh`, `migrate:refresh`, `migrate:reset`, `db:wipe`
- `php artisan migrate:rollback` (rollback = drop kolom/tabel = data hilang)
- `php artisan db:seed` di DB yang sudah berisi data
- `DROP TABLE` / `DROP DATABASE` / `TRUNCATE` / `DELETE FROM` tanpa `WHERE` lewat mysql client manapun
- `docker compose down -v` atau apapun yang menghapus volume `mysql_data`
- `rm -rf` pada `backend/storage/` atau mount `/mnt/raw-backup/app_data_storage/hbm-hr-system` (berisi upload CV/dokumen pelamar)
- `git reset --hard`, `git clean -fd`, force push ke `main`
- `php artisan test` **di dalam container `hbm-hrsc-backend`**: `DB_CONNECTION=mysql` dari
  docker-compose mengalahkan nilai sqlite di `phpunit.xml`, jadi test ber-`RefreshDatabase`
  akan mengosongkan DB produksi. Jalankan test hanya di container sekali pakai tanpa jaringan
  (`docker run --rm --network none -e DB_CONNECTION=sqlite -e DB_DATABASE=:memory: …`) dari
  salinan backend yang punya dependensi dev (image produksi tidak berisi phpunit).

Kalau sebuah task **kelihatannya butuh** salah satu di atas: **berhenti, jelaskan ke user kenapa, tawarkan alternatif non-destruktif, dan tunggu user bilang "ya"**. Jangan jalankan lalu minta maaf.

### Cara aman ubah skema database

1. Buat migration baru yang **additive** (`add_x_to_y_table`), jangan edit file migration lama yang sudah jalan di production.
2. Migration harus punya `down()` yang benar, tapi tetap **jangan** jalankan rollback di production.
3. Jalankan hanya `php artisan migrate` (forward-only).
4. Untuk kolom baru yang `NOT NULL`: kasih `->default(...)` atau `->nullable()`, karena baris lama sudah ada isinya.
5. Sebelum migration yang menyentuh tabel besar/penting, minta user backup dulu (`mysqldump`).

### Guard otomatis (bukan cuma imbauan)

`.claude/hooks/block-destructive.py` terpasang sebagai PreToolUse hook untuk **semua**
perintah Bash (lihat `.claude/settings.json`). Regex-nya dicocokkan ke seluruh string
perintah, jadi tetap kena walau dibungkus `docker exec`, `cd backend && ...`, atau
digabung dengan `&&` / `;` / pipe — beda dengan `permissions.deny` yang cuma cocok prefix.

Yang diblokir: semua varian destruktif `php artisan migrate:*` dan `db:*`, penghapusan
volume Docker, `rm -rf` ke folder storage, `git reset`/`clean`/force-push, DROP/TRUNCATE,
DELETE & UPDATE tanpa WHERE lewat mysql/tinker, dan overwrite `.env`. Daftar lengkapnya
ada di konstanta `RULES` dan `SQL_RULES` di file hook itu.

Kalau sebuah perintah kena blokir: **jangan cari jalan memutar** (ubah quoting, base64,
tulis ke file `.sh` lalu eksekusi, dsb). Jelaskan ke user kenapa perintah itu dibutuhkan,
tawarkan alternatif non-destruktif, dan biar user sendiri yang menonaktifkan hook kalau
memang mau. Efek samping yang wajar: menulis dokumentasi yang **menyebut** nama-nama
perintah itu lewat heredoc juga ikut terblokir — pakai tool Write/Edit untuk kasus itu.

Self-check hook: `python3 .claude/hooks/block-destructive.py --test`

### Perintah yang aman dipakai bebas

- Read-only: `php artisan route:list`, `tinker` untuk **query select saja**, `SELECT ...`, `SHOW TABLES`, `DESCRIBE`
- Cache: `config:clear`, `cache:clear`, `route:clear`, `view:clear`, `optimize:clear`
- Frontend: `npm run build`, `npm run lint`, `npm run dev`
- Docker: `docker compose ps`, `docker compose logs`, `docker compose restart <service>`, `docker compose up -d` (**tanpa** `-v`)

### Deploy / restart

Container: `hbm-hrsc-backend` (:9290), `hbm-hrsc-reverb` (:9291), `hbm-hrsc-frontend` (:9280), `hbm-hrsc-mysql` (:9236).
Restart service satu-satu (`docker compose restart backend`), jangan `down` seluruh stack tanpa izin — user bisa jadi sedang ada sesi scanning/interview berjalan.

---

## Tech Stack

- **Backend**: Laravel 13 + Sanctum 4 + Reverb (websocket realtime), MySQL 8 — folder `backend/`
- **Frontend**: Next.js 16 + React 19, Tailwind, Laravel Echo/Pusher-js — folder `frontend/`
- **Orkestrasi**: `docker-compose.yml` di root

## Konvensi kode

- Backend: controller di `backend/app/Http/Controllers/`, route API di `backend/routes/api.php`.
- Frontend: komponen dashboard di `frontend/src/components/dashboard/`.
- Ikuti gaya kode file di sekitarnya (naming, komentar, idiom) — jangan bawa gaya baru.

## Standar UI/UX (berlaku untuk Admin Panel & area Kandidat)

Prinsip: UX dulu baru UI, mobile-first, data terbaca tanpa usaha ekstra, tanpa "AI slop".

**Komponen** — pakai yang sudah ada di `frontend/src/components/ui/` (Button, Sheet,
Select, SegmentedControl, ChipGroup, StatusPill, BulkBar, EmptyState, Skeleton, CountUp,
`useConfirm`) + Headless UI + Framer Motion (preset di `src/lib/motion.ts`) + toast `sonner`.
Dilarang: `window.confirm/alert`, SweetAlert, overlay `fixed inset-0` buatan sendiri, toast buatan.

**Tata letak**
- Tulis gaya dasar untuk layar 360–390px; `md:`/`lg:` hanya menambah. Target sentuh ≥44px (`min-h-11`).
- Tidak ada **kartu kembar** (grid ≥3 kartu sama ukuran & struktur). KPI = satu hero + strip
  metrik sebaris; daftar = baris, bukan ubin; pengelompokan = bento berukuran beda.
- Permukaan putih melayang: `bg-white shadow-float` (hover `shadow-float-hover`). **Tidak ada
  fill abu-abu** di kartu maupun input (`bg-surface-container*` dilarang untuk itu); input pakai `.field`.
- Aksi baris selalu terlihat (bukan hover-only). Tabel desktop → baris 2–3 tingkat di HP.

**Tipografi** — selalu pakai utilitas `type-*` (didefinisikan di `globals.css`, ukuran px, tidak
ikut basis 12px desktop):

| Kelas | HP / desktop | Untuk |
|---|---|---|
| `type-kpi` | 48 / 48px, 800 | angka KPI |
| `type-stat` | 24 / 22px, 800 | angka di strip metrik / funnel |
| `type-display` | 30 / 28px, 800 | judul halaman (h1), satu per halaman |
| `type-title` | 19 / 18px, 800 | judul panel, kartu, sheet |
| `type-heading` | 16 / 15px, 700 | nama item di daftar |
| `type-body` | 15 / 14px, 400 | isi, nilai, input |
| `type-meta` | 13 / 13px, 400 | info sekunder (posisi, waktu, keterangan) |
| `type-overline` | 12 / 11px, 700, KAPITAL | label kolom & judul seksi kecil |

Jangan pakai ukuran acak (`text-[9px]`, `text-xs` untuk data). Angka pakai `tabular-nums`.

**Gaya teks**
- Tebal 700–800: judul, nama/identitas utama, angka. Semibold 600: label field, nilai label–nilai,
  tombol. Regular: isi & keterangan. Jangan menebalkan satu paragraf penuh.
- Miring: hanya keadaan kosong/placeholder ("Tidak dijawab") & kutipan.
- Garis bawah: hanya tautan & tombol teks ("Reset semua"). Coret: hanya status nonaktif.
- KAPITAL + tracking: hanya `type-overline`. Bahasa: Indonesia, kalimat biasa (bukan Title Case).
- **Tanpa emoji** di UI (sapaan, status, peringatan, tombol). Butuh penanda visual → ikon
  Material Symbols (`<span className="material-symbols-outlined">…</span>`).

**Kombinasi warna** (semua lolos kontras WCAG AA di atas putih/`surface`)
- Teks utama `text-on-surface`; sekunder `text-on-surface-variant`; tersier/waktu `text-outline`.
- `outline-variant` **hanya untuk garis/border**, tidak pernah untuk teks (kontras 1,7:1).
- `primary` untuk tautan, status aktif & aksi utama; teks putih hanya di atas `primary`/`error`/
  `inverse-surface`. Warna lain hanya bila bermakna: `success` (diterima/berhasil), `amber-800` di
  atas `amber-50` (interview/peringatan), `error` (ditolak/hapus). Bukan dekorasi; tanpa gradien pelangi.

**Motion** — Framer Motion, dramatis tapi bertujuan: shared/slide antar list→detail, sheet spring,
stagger masuk, indikator `layoutId`, count-up. Animasikan hanya `transform`/`opacity`.
`MotionConfig reducedMotion="user"` sudah global — jangan dimatikan.
