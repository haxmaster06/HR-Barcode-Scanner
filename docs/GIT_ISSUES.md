claude prompt# Git Issues — HBM Talent Screening System

> Generated from Implementation Plan v2.1 — 19 Mei 2026
> Milestone: **v2.1 — Major Improvement Sprint**

---

## Issue #1 — Rich Text Editor untuk Jawaban Textarea

**Labels:** `enhancement` `frontend` `UX`
**Priority:** Medium
**Milestone:** v2.1

### Description

Jawaban pelamar yang menggunakan tipe textarea/paragraf saat ini ditampilkan sebagai plain text yang tidak rapi. Perlu diganti dengan rich text editor agar pelamar bisa memformat jawaban (bold, italic, list) dan hasilnya lebih mudah dibaca oleh HR saat review.

### Acceptance Criteria

- [ ] Install Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`)
- [ ] Pertanyaan tipe `textarea` di Step 3 menggunakan Tiptap editor
- [ ] Toolbar minimal: Bold, Italic, Bullet List, Numbered List
- [ ] Output disimpan sebagai HTML string
- [ ] Modal "Jawaban" di halaman Pelamar me-render HTML dengan sanitasi
- [ ] Container jawaban panjang memiliki max-height + scroll

### Files

- `frontend/src/components/application/Step3.tsx`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #2 — Bug: Navigasi dari Beranda ke Pelamar Gagal saat Pagination

**Labels:** `bug` `frontend` `critical`
**Priority:** High
**Milestone:** v2.1

### Description

Ketika admin mengklik salah satu pelamar di bagian "Pelamar Terbaru" pada halaman Beranda, sistem melakukan navigasi ke `/dashboard/applicants?focus={id}`. Namun jika pelamar tersebut berada di halaman pagination ke-2 atau seterusnya, detail pelamar tidak muncul dan navigasi sidebar menjadi tidak berfungsi.

### Root Cause

Halaman pelamar hanya memuat data page 1 saat load, kemudian mencari `focus` ID di data tersebut. Jika ID ada di page 2+, pelamar tidak ditemukan.

### Acceptance Criteria

- [ ] Saat ada query `?focus={id}`, fetch `/api/applicants/{id}` secara independen
- [ ] Detail pelamar tampil langsung tanpa bergantung data tabel pagination
- [ ] Navigasi sidebar tetap berfungsi normal setelah focus

### Files

- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #3 — Enkripsi KTP & Auto-Delete saat Penolakan

**Labels:** `security` `backend` `privacy` `legal`
**Priority:** High
**Milestone:** v2.1

### Description

Demi pertimbangan hukum (perlindungan data pribadi), foto KTP yang tersimpan di server harus dienkripsi menggunakan AES-256-CBC. KTP tetap bisa ditampilkan ke admin via endpoint decrypt. Ketika pelamar ditolak, foto KTP harus dihapus secara permanen dengan konfirmasi terlebih dahulu.

### Acceptance Criteria

- [ ] Backup storage sebelum migrasi enkripsi
- [ ] Buat `KtpEncryptionService.php` (encrypt, decrypt, delete)
- [ ] KTP baru langsung dienkripsi saat upload (`.enc` extension)
- [ ] Endpoint baru `GET /api/applicants/{id}/ktp-image` untuk serve KTP terdekripsi
- [ ] Artisan command `ktp:encrypt-existing` untuk migrasi data existing
- [ ] Saat status diubah ke `rejected`: dialog konfirmasi muncul dengan pesan _"Foto KTP pelamar ini akan dihapus permanen sesuai kebijakan privasi. Lanjutkan?"_
- [ ] Setelah konfirmasi: hapus file KTP + set `photo_ktp = null`
- [ ] Frontend KTP viewer menggunakan endpoint decrypt (bukan direct storage URL)

### Files

- `backend/app/Services/KtpEncryptionService.php` [NEW]
- `backend/app/Console/Commands/EncryptExistingKtp.php` [NEW]
- `backend/app/Http/Controllers/ApplicationController.php`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #4 — Audit Log: Traffic Heatmap (Hari × Jam)

**Labels:** `enhancement` `analytics` `backend` `frontend`
**Priority:** Medium
**Milestone:** v2.1

### Description

Admin memerlukan fitur untuk mengetahui di hari apa dan jam berapa traffic pelamar tinggi/rendah. Implementasi berupa heatmap grid 7 hari × 24 jam dengan gradasi warna berdasarkan density.

### Acceptance Criteria

- [ ] Endpoint baru `GET /api/audit-logs/heatmap` yang mengembalikan matrix `day_of_week × hour_of_day`
- [ ] Query: `SELECT DAYOFWEEK(created_at), HOUR(created_at), COUNT(*) GROUP BY 1,2`
- [ ] Frontend: section "Traffic Heatmap" di halaman Audit Log
- [ ] Grid visual 7×24 dengan gradasi warna (hijau muda → merah)
- [ ] Label hari: Senin–Minggu, label jam: 00–23
- [ ] Filter per kampanye dan rentang tanggal

### Files

- `backend/app/Http/Controllers/AuditLogController.php`
- `backend/routes/api.php`
- `frontend/src/app/(dashboard)/dashboard/audit-logs/page.tsx`

---

## Issue #5 — Form Pelamar: Tambah Gender (Step 1) & Upload Transkrip (Step 2)

**Labels:** `enhancement` `frontend` `backend` `form`
**Priority:** Medium
**Milestone:** v2.1

### Description

Menambahkan input gender (Laki-laki/Perempuan) di Step 1 dan upload transkrip nilai (opsional) di Step 2 area pelamar.

### Acceptance Criteria

- [ ] Migration: kolom `gender`, `document_transcript` di tabel `applicants`
- [ ] Step 1: radio button gender setelah field Nama Lengkap
- [ ] Step 2: upload slot transkrip di section "Dokumen Tambahan"
- [ ] Backend validasi: `gender` → `required|in:male,female`, `document_transcript` → `nullable|file`
- [ ] Model `Applicant`: field baru di `$fillable`
- [ ] Panel detail pelamar menampilkan gender dan transkrip

### Files

- `database/migrations/xxx_add_gender_transcript_portfolio_to_applicants.php` [NEW]
- `backend/app/Models/Applicant.php`
- `backend/app/Http/Controllers/ApplicationController.php`
- `frontend/src/components/application/Step1.tsx`
- `frontend/src/components/application/Step2.tsx`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #6 — Form Pelamar: Portfolio Upload + URL & GitHub URL

**Labels:** `enhancement` `frontend` `backend` `form`
**Priority:** Medium
**Milestone:** v2.1

### Description

Menambahkan field portfolio (upload file + URL, keduanya opsional) dan GitHub URL untuk pelamar yang merupakan developer. Semua field ini bersifat **optional**.

### Acceptance Criteria

- [ ] Migration: kolom `portfolio_url`, `github_url`, `document_portfolio` di tabel `applicants` (shared migration dengan Issue #5)
- [ ] Step 1: field `portfolio_url` dan `github_url` (text input, opsional) di bawah Jabatan Terakhir
- [ ] Step 2: upload slot `document_portfolio` (opsional) di section dokumen tambahan
- [ ] Backend validasi: `portfolio_url`, `github_url` → `nullable|url|max:500`
- [ ] Panel detail pelamar menampilkan portfolio link, GitHub link, dan file portfolio

### Files

- `frontend/src/components/application/Step1.tsx`
- `frontend/src/components/application/Step2.tsx`
- `backend/app/Http/Controllers/ApplicationController.php`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #7 — Realtime WebSocket: Dashboard, Pelamar, Audit Log

**Labels:** `enhancement` `realtime` `frontend` `backend`
**Priority:** High
**Milestone:** v2.1

### Description

Memastikan halaman Beranda, Pelamar, dan Audit Log sudah sepenuhnya realtime menggunakan WebSocket (Laravel Reverb + Echo).

### Acceptance Criteria

- [ ] **Beranda:** Subscribe channel `applicants` → update stat counters, recent_applicants, velocity chart tanpa refresh
- [ ] **Pelamar:** Verifikasi prepend pelamar baru ke tabel saat event `applicant.applied` diterima
- [ ] **Audit Log:** Subscribe channel `audit-logs` → prepend log entry baru + increment stat counters
- [ ] Backend: Dispatch `AuditLogCreated` event setelah store audit log
- [ ] Broadcast `AuditLogCreated` ke channel `audit-logs`

### Files

- `frontend/src/app/(dashboard)/dashboard/page.tsx`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`
- `frontend/src/app/(dashboard)/dashboard/audit-logs/page.tsx`
- `backend/app/Http/Controllers/AuditLogController.php`
- `backend/app/Events/AuditLogCreated.php`

---

## Issue #8 — Drag & Drop untuk Question Builder

**Labels:** `enhancement` `UX` `frontend` `backend`
**Priority:** Medium
**Milestone:** v2.1

### Description

Mempermudah user dalam mengelola urutan pertanyaan di menu Template maupun Kampanye dengan fitur drag & drop menggunakan @dnd-kit.

### Acceptance Criteria

- [ ] Install `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- [ ] Question list di-wrap dengan `DndContext` + `SortableContext`
- [ ] Setiap pertanyaan memiliki drag handle visual
- [ ] `onDragEnd`: reorder `sort_order` secara optimistic → panggil backend batch update
- [ ] Endpoint baru `PUT /api/campaigns/{id}/questions/reorder`
- [ ] Endpoint baru `PUT /api/questionnaire-templates/{id}/items/reorder`
- [ ] Berfungsi untuk kampanye dan template

### Files

- `frontend/src/components/dashboard/QuestionBuilder.tsx`
- `backend/app/Http/Controllers/QuestionController.php`
- `backend/app/Http/Controllers/QuestionnaireTemplateController.php`
- `backend/routes/api.php`

---

## Issue #9 — Foto Profil Pelamar di Card Detail

**Labels:** `enhancement` `UI` `frontend`
**Priority:** Low
**Milestone:** v2.1

### Description

Menambahkan foto profil (dari `photo_self`) di card detail panel kanan pada halaman Pelamar. Jika foto tidak tersedia, tampilkan inisial nama sebagai fallback.

### Acceptance Criteria

- [ ] Avatar circle di Profile Header section pada panel detail kanan
- [ ] Source: `photo_self` dari storage
- [ ] Fallback: inisial nama (2 huruf) dengan background gradient
- [ ] Ukuran proporsional dengan header

### Files

- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Issue #10 — Fitur Maintenance Mode untuk Area Pelamar

**Labels:** `enhancement` `feature` `backend` `frontend`
**Priority:** Medium
**Milestone:** v2.1

### Description

Menambahkan fitur maintenance mode yang hanya berlaku untuk area pelamar (bukan admin dashboard). Toggle on/off dari UI Settings dengan custom message.

### Acceptance Criteria

- [ ] Migration: tambah rows di `scoring_configs`: `maintenance_mode` (boolean), `maintenance_message` (text)
- [ ] `CampaignController::showByToken`: cek maintenance mode → return HTTP 503 + pesan
- [ ] Landing page pelamar: handle 503 → tampilkan halaman maintenance dengan pesan custom
- [ ] Settings page: toggle "Mode Maintenance" + textarea pesan maintenance
- [ ] Admin dashboard tidak terpengaruh oleh maintenance mode

### Files

- `database/migrations/xxx_add_maintenance_settings.php` [NEW]
- `backend/app/Http/Controllers/CampaignController.php`
- `frontend/src/app/[token]/page.tsx`
- `frontend/src/app/(dashboard)/dashboard/settings/page.tsx`

---

## Issue #11 — Scoring System Redesign (v2.1)

**Labels:** `enhancement` `breaking-change` `backend` `frontend` `scoring`
**Priority:** Critical
**Milestone:** v2.1

### Description

Redesign scoring system sesuai spesifikasi `docs/scoring.md`. Questionnaire dihapus dari final scoring (hanya sebagai assessment/review material). 4 dimensi baru dengan bobot configurable dan auto-balance agar total selalu 100%.

### Scoring Dimensions (Default)

| Dimension               | Default Weight |
| ----------------------- | -------------- |
| Document Completeness   | 25%            |
| Education               | 25%            |
| Experience              | 35%            |
| Certificate & Portfolio | 15%            |

### Acceptance Criteria

- [ ] Migration: scoring config keys baru (`weight_document`, `weight_certificate_portfolio`)
- [ ] `ScoringService.php`: hapus dimensi `dynamic_questions`, tambah Document Completeness & Certificate/Portfolio
- [ ] Semua weight di-fetch dari `ScoringConfig::get()` (tidak hardcoded)
- [ ] `ScoringConfigTab.tsx`: 4 slider dimensi baru
- [ ] **Auto-balance logic:** Saat user mengubah satu slider, slider lain menyesuaikan proporsional agar total = 100%
- [ ] Recalculate batch: command/endpoint untuk recalculate semua skor existing
- [ ] Questionnaire answers tetap tersimpan dan ditampilkan sebagai review material

### Files

- `backend/app/Services/ScoringService.php`
- `backend/app/Http/Controllers/ScoringConfigController.php`
- `frontend/src/components/dashboard/settings/ScoringConfigTab.tsx`
- `database/migrations/xxx_add_new_scoring_config_keys.php` [NEW]

---

## Issue #12 — Update Stat AVG Score & High Score di Dashboard

**Labels:** `enhancement` `frontend` `backend` `scoring`
**Priority:** Medium
**Milestone:** v2.1
**Depends on:** Issue #11

### Description

Sesuaikan statistik AVG Score dan High Score di dashboard Beranda dan panel detail Pelamar agar sesuai dengan konsep scoring baru (4 dimensi).

### Acceptance Criteria

- [ ] `DashboardController.php`: tambah `avg_score` dan `high_score` ke response
- [ ] Dashboard Beranda: tampilkan/update card stat AVG Score dan High Score
- [ ] Panel detail pelamar: update score breakdown dari 3 bar (Technical/Experience/Education) menjadi 4 bar sesuai dimensi baru
- [ ] Threshold qualified/rejected menyesuaikan dimensi baru

### Files

- `backend/app/Http/Controllers/DashboardController.php`
- `frontend/src/app/(dashboard)/dashboard/page.tsx`
- `frontend/src/app/(dashboard)/dashboard/applicants/page.tsx`

---

## Summary Table

| #   | Title                           | Priority     | Labels                   | Phase |
| --- | ------------------------------- | ------------ | ------------------------ | ----- |
| 1   | Rich Text Editor Textarea       | Medium       | enhancement, frontend    | 3     |
| 2   | Bug: Navigasi Beranda → Pelamar | **High**     | bug, critical            | 1     |
| 3   | Enkripsi KTP + Auto-Delete      | **High**     | security, privacy        | 4     |
| 4   | Audit Log Traffic Heatmap       | Medium       | enhancement, analytics   | 5     |
| 5   | Gender + Upload Transkrip       | Medium       | enhancement, form        | 2     |
| 6   | Portfolio + GitHub URL          | Medium       | enhancement, form        | 2     |
| 7   | Realtime WebSocket (3 halaman)  | **High**     | enhancement, realtime    | 6     |
| 8   | Drag & Drop Question Builder    | Medium       | enhancement, UX          | 7     |
| 9   | Foto Profil Card Detail         | Low          | enhancement, UI          | 1     |
| 10  | Maintenance Mode                | Medium       | enhancement, feature     | 8     |
| 11  | Scoring Redesign v2.1           | **Critical** | breaking-change, scoring | 9     |
| 12  | Stat AVG & High Score           | Medium       | enhancement, scoring     | 9     |
