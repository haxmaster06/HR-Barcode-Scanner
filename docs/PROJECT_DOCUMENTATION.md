# HBM Talent Screening System — Dokumentasi Proyek

> **Nama Proyek:** HR-Barcode-Scanner (HBM Talent Screening System)
> **Organisasi:** CV. Hasil Barokah Mandiri (HBM Corporation)
> **Versi Dokumen:** 1.0 — 19 Mei 2026
> **Domain Produksi:**
> - Admin Dashboard: `https://hrqr.hbmnet.co.id`
> - Area Pelamar: `https://hbm-careers.site`

---

## 1. Ringkasan Proyek

Sistem rekrutmen digital berbasis QR Code yang memungkinkan tim HR membuat kampanye lowongan, mencetak QR Code, dan menerima lamaran secara otomatis melalui formulir multi-step yang diakses pelamar via smartphone. Seluruh proses — dari pemindaian QR hingga penilaian kandidat — dikelola dalam satu platform terpadu.

### Alur Utama

```
Admin buat Kampanye → Generate QR Code → Pelamar scan QR → Isi formulir 4 tahap
→ Submit → Scoring otomatis → Admin review di Dashboard → Interview/Tolak via WhatsApp
```

---

## 2. Arsitektur & Teknologi

### 2.1 Stack Teknologi

| Layer | Teknologi | Versi |
|-------|-----------|-------|
| **Frontend** | Next.js (React) + TypeScript | Next 16.2, React 19.2 |
| **Styling** | Tailwind CSS v4 | ^4 |
| **Backend API** | Laravel (PHP) | Laravel 13, PHP 8.3 |
| **Database** | MySQL | 8.0 |
| **Realtime** | Laravel Reverb (WebSocket) | ^1.0 |
| **Auth** | Laravel Sanctum (Token-based) | ^4.0 |
| **QR Generator** | SimpleSoftwareIO QR Code | ^4.2 |
| **Charts** | Recharts | ^3.8 |
| **Containerization** | Docker Compose | — |

### 2.2 Arsitektur Container (Docker Compose)

```
┌──────────────────────────────────────────────────┐
│                Docker Compose                     │
├──────────────┬──────────────┬──────────┬──────────┤
│   frontend   │   backend    │  reverb  │  mysql   │
│  (Next.js)   │  (Laravel)   │ (Reverb) │ (MySQL)  │
│  Port: 9280  │  Port: 9290  │  Port:   │ Port:    │
│  → 3000      │  → 80        │  9291    │ 9236     │
│              │              │  → 6001  │ → 3306   │
└──────────────┴──────────────┴──────────┴──────────┘
```

- **frontend** — Next.js SSR/CSR, melayani halaman admin & pelamar
- **backend** — Laravel API + Nginx, menangani semua business logic
- **reverb** — WebSocket server untuk notifikasi realtime
- **mysql** — Database utama, volume persisten `mysql_data`
- **Storage** — File upload di-mount ke `/mnt/raw-backup/app_data_storage/hbm-hr-system`

### 2.3 Domain Routing

| Domain | Fungsi |
|--------|--------|
| `hrqr.hbmnet.co.id` | Backend API + Admin Dashboard |
| `hbm-careers.site` | Area Pelamar (Landing & Form) |

Frontend mendeteksi domain di `page.tsx` root: jika `hbm-careers.site` → tampilkan landing pelamar, selain itu → redirect ke `/login`.

---

## 3. Struktur Direktori

### 3.1 Backend (`/backend`)

```
backend/
├── app/
│   ├── Console/               # Artisan commands
│   ├── Events/                # Broadcast events
│   │   ├── ApplicantApplied.php      # Realtime: pelamar baru masuk
│   │   ├── ApplicantSubmitted.php    # Realtime: submission selesai
│   │   └── AuditLogCreated.php       # Realtime: audit log event
│   ├── Http/Controllers/
│   │   ├── ApplicationController.php  # CRUD pelamar & submission
│   │   ├── AuditLogController.php     # Audit trail & analytics
│   │   ├── AuthController.php         # Login, logout, session
│   │   ├── CampaignController.php     # CRUD kampanye
│   │   ├── DashboardController.php    # Statistik dashboard
│   │   ├── MasterDataController.php   # Master data (pendidikan, posisi, dll)
│   │   ├── NotificationController.php # Notifikasi in-app
│   │   ├── QrCodeController.php       # Generate QR Code SVG
│   │   ├── QuestionController.php     # CRUD pertanyaan per kampanye
│   │   ├── QuestionnaireTemplateController.php # Template kuesioner
│   │   ├── ScoringConfigController.php # Konfigurasi bobot scoring
│   │   └── UserController.php         # Manajemen user admin
│   ├── Models/                # 15 Eloquent Models
│   ├── Providers/
│   └── Services/
│       └── ScoringService.php  # Engine scoring otomatis
├── config/
├── database/migrations/       # 28 migration files
├── routes/
│   └── api.php                # Semua endpoint API
├── Dockerfile
└── docker-compose.yml (root)
```

### 3.2 Frontend (`/frontend`)

```
frontend/src/
├── app/
│   ├── page.tsx                    # Root: routing berdasarkan domain
│   ├── login/page.tsx              # Halaman login admin
│   ├── not-found.tsx               # Halaman 404
│   ├── globals.css                 # Design system & CSS tokens
│   ├── layout.tsx                  # Root layout
│   ├── (dashboard)/                # Route group: admin panel
│   │   ├── layout.tsx              # Layout: Sidebar + TopNav + Auth guard
│   │   └── dashboard/
│   │       ├── page.tsx            # Beranda (charts & statistik)
│   │       ├── campaigns/page.tsx  # Manajemen kampanye
│   │       ├── applicants/page.tsx # Manajemen pelamar
│   │       ├── templates/          # Template kuesioner
│   │       ├── master-data/        # Master data
│   │       ├── audit-logs/         # Audit trail
│   │       └── settings/           # Pengaturan sistem
│   └── [token]/                    # Dynamic route: area pelamar
│       ├── page.tsx                # Landing page kampanye
│       └── apply/page.tsx          # Form lamaran multi-step
├── components/
│   ├── application/                # Komponen form pelamar
│   │   ├── Step1.tsx               # Data Pribadi
│   │   ├── Step2.tsx               # Dokumen & Upload
│   │   ├── Step3.tsx               # Keahlian & Keterampilan (kuesioner)
│   │   ├── Step4.tsx               # Review & Submit
│   │   ├── SuccessPage.tsx         # Halaman sukses
│   │   └── ImageCropModal.tsx      # Cropping foto
│   └── dashboard/                  # Komponen admin panel
│       ├── Sidebar.tsx             # Navigasi samping
│       ├── TopNav.tsx              # Navigasi atas
│       ├── MobileNav.tsx           # Navigasi mobile
│       ├── StatCard.tsx            # Kartu statistik
│       ├── CampaignCreateModal.tsx # Modal buat kampanye
│       ├── QuestionBuilder.tsx     # Builder pertanyaan bercabang
│       ├── RealtimeNotifications.tsx # Toast notifikasi WebSocket
│       ├── SessionTimeline.tsx     # Timeline audit per sesi
│       ├── settings/              # Tab-tab halaman pengaturan
│       │   ├── UserManagementTab.tsx
│       │   ├── ScoringConfigTab.tsx
│       │   ├── SecurityAccessTab.tsx
│       │   └── NotificationPreferencesTab.tsx
│       └── shared/
│           └── SmartAutocomplete.tsx # Autocomplete reusable
├── hooks/
│   ├── useAuditTracker.ts          # Hook tracking aktivitas pelamar
│   └── useMultiStepForm.ts         # Hook form multi-step + localStorage
└── lib/
    └── echo.ts                     # Laravel Echo WebSocket client
```

---

## 4. Database Schema (Model & Relasi)

### 4.1 Entity Relationship

```
Campaign (1) ──── (N) Question
Campaign (1) ──── (N) Applicant
Applicant (1) ──── (N) Answer
Question (1) ──── (N) Answer
Question (self) ── parent_id → Question (logika bercabang)
Campaign (N) ──── (1) EducationLevel (min_education_id)
Applicant (N) ──── (1) EducationLevel
QuestionnaireTemplate (1) ──── (N) QuestionnaireTemplateItem
AuditLog (N) ──── (1) Campaign
AuditLog (N) ──── (1) Applicant
ScoringConfig ── key-value store (singleton pattern)
```

### 4.2 Model Utama

| Model | Tabel | Deskripsi |
|-------|-------|-----------|
| `Campaign` | campaigns | Lowongan kerja dengan token unik, prioritas, expiry |
| `Question` | questions | Pertanyaan per kampanye, mendukung logika bercabang (parent_id) |
| `Applicant` | applicants | Data pelamar, skor, status, dokumen |
| `Answer` | answers | Jawaban pelamar terhadap pertanyaan |
| `AuditLog` | audit_logs | Log aktivitas pelamar (session-based) |
| `ScoringConfig` | scoring_configs | Konfigurasi bobot scoring (key-value + cache) |
| `QuestionnaireTemplate` | questionnaire_templates | Template kuesioner reusable |
| `QuestionnaireTemplateItem` | questionnaire_template_items | Item pertanyaan dalam template |
| `EducationLevel` | education_levels | Master data jenjang pendidikan |
| `JobTitle` | job_titles | Master data jabatan |
| `Position` | positions | Master data posisi |
| `Department` | departments | Master data departemen |
| `Skill` | skills | Master data keahlian |
| `Notification` | notifications | Notifikasi in-app |
| `User` | users | Admin/HR user |

---

## 5. Fitur-Fitur Sistem

### 5.1 Area Pelamar (Public)

#### 5.1.1 Landing Page Kampanye (`/[token]`)
- Menampilkan detail lowongan: posisi, departemen, lokasi, gaji, deskripsi, skill
- Badge prioritas (Urgent/Prioritas/Normal)
- Validasi: kampanye expired → halaman "Tautan Telah Kedaluwarsa"
- Validasi: kampanye tidak ditemukan → halaman "Tautan Tidak Ditemukan"
- Tombol "Mulai Lamaran" menuju form multi-step

#### 5.1.2 Form Lamaran Multi-Step (`/[token]/apply`)
4 tahap dengan progress bar visual:

| Step | Nama | Konten |
|------|------|--------|
| 1 | Data Pribadi | Nama, email (opsional), telepon, TTL, alamat, pendidikan, jurusan, pengalaman, posisi terakhir |
| 2 | Dokumen & Upload | Foto KTP (wajib), foto diri (wajib), CV, ijazah, sertifikat (multiple). Image cropping built-in |
| 3 | Keahlian & Keterampilan | Kuesioner dinamis per kampanye. Tipe: text, textarea, multiple_choice, checkbox, dropdown, rating, date, time, file. Logika bercabang (pertanyaan muncul berdasarkan jawaban sebelumnya). Anti-cheat: deteksi tab switching, blokir paste, blokir right-click |
| 4 | Review & Submit | Ringkasan seluruh data, konfirmasi, dan submit |

**Fitur Teknis Form:**
- Auto-save ke `localStorage` via `useMultiStepForm` hook
- File upload dengan validasi ukuran (5-20MB per file)
- Animasi transisi antar step
- Responsive design (mobile-first)

#### 5.1.3 Audit Tracking
- Setiap aksi pelamar di-track secara otomatis (fire-and-forget)
- Event types: `qr_scan`, `campaign_view`, `form_start`, `form_step_change`, `submission_success`, `submission_failed`, `file_upload_error`, `frontend_validation_error`
- Session-based tracking dengan UUID

### 5.2 Admin Dashboard (Protected)

#### 5.2.1 Beranda (`/dashboard`)
- **Kartu Statistik:** Total Pelamar, Kandidat Qualified, Rejected, Kampanye Aktif
- **Grafik Velocity:** Area chart 30 hari terakhir (daily) atau Bar chart 6 bulan (monthly)
- **Pipeline Status:** Pie chart distribusi status (Pending, Interviewing, Qualified, Rejected)
- **Device Breakdown:** Pie chart perangkat pelamar (Mobile/Desktop/Tablet)
- **Recent Applicants:** Daftar 5 pelamar terbaru
- **Priority Placements:** Kampanye dengan prioritas tinggi

#### 5.2.2 Manajemen Kampanye (`/dashboard/campaigns`)
- Tabel kampanye dengan filter (status, departemen, prioritas)
- **Buat Kampanye:** Modal form — judul, departemen, lokasi, seniority, gaji, deskripsi, skills, pendidikan minimum, expiry date, toggle scoring
- **Token Unik:** Auto-generate format `[DEPT]-[YEAR]-[HEX]` (contoh: `RAI-2026-FF32AB`)
- **QR Code:** Generate & download QR Code SVG per kampanye
- **Question Builder:** Arsitektur pertanyaan bercabang dengan scoring rules
- Bulk delete kampanye

#### 5.2.3 Manajemen Pelamar (`/dashboard/applicants`)
- Tabel pelamar dengan search, filter (kampanye, status, prioritas, pendidikan, tanggal), sort multi-kolom
- **Panel Detail (sidebar kanan):**
  - Profil ringkas, kontak, pendidikan, pengalaman
  - Skor kandidat dengan breakdown visual (Technical, Experience, Education)
  - Dokumen & foto (lightbox viewer, download)
  - Status action buttons: Interview / Diterima / Tolak
- **Integrasi WhatsApp:**
  - Klik "Interview" → buka WhatsApp pelamar dengan template undangan interview
  - Klik "Tolak" → buka WhatsApp pelamar dengan template penolakan sopan
- **Biodata View:** Halaman cetak/PDF detail pelamar (print-optimized)
- **Modal Jawaban:** Tampilan tree jawaban kuesioner dengan indikator skor
- **Edit Data:** Modal edit data pelamar inline
- **Bulk Delete & Individual Delete**
- Paginasi server-side

#### 5.2.4 Template Kuesioner (`/dashboard/templates`)
- CRUD template kuesioner yang bisa digunakan ulang
- Simpan pertanyaan kampanye sebagai template
- Terapkan template ke kampanye (mode: replace / append)
- Question Builder yang sama dengan kampanye

#### 5.2.5 Master Data (`/dashboard/master-data`)
- CRUD untuk: Jenjang Pendidikan, Jabatan, Posisi, Departemen, Keahlian (Skills)
- Bulk delete per kategori
- Digunakan sebagai dropdown options di form pelamar dan kampanye

#### 5.2.6 Audit Log (`/dashboard/audit-logs`)
- Tabel log aktivitas pelamar
- Filter: kampanye, tipe event, rentang tanggal
- **Session Timeline:** Visualisasi timeline lengkap per sesi pelamar
- Statistik agregat (total events, unique sessions, dll)
- Bulk delete & individual delete

#### 5.2.7 Pengaturan (`/dashboard/settings`)

| Tab | Fungsi |
|-----|--------|
| **User Management** | CRUD user admin, assign role |
| **Scoring Config** | Konfigurasi bobot scoring (pendidikan, pengalaman, teknis), threshold qualified/rejected, recalculate semua skor |
| **Security & Access** | Ganti password, lihat active sessions, revoke token |
| **Notification Preferences** | Konfigurasi notifikasi |

### 5.3 Realtime Features

- **WebSocket (Laravel Reverb):** Notifikasi instan saat pelamar baru mendaftar
- **Toast Notifications:** Muncul di pojok kanan bawah dashboard dengan CTA "Cek Kandidat"
- **Channel:** `applicants` — event: `applicant.applied`

### 5.4 Scoring Engine

Algoritma penilaian otomatis 3 dimensi (total max 100):

| Dimensi | Default Weight | Sumber Data |
|---------|---------------|-------------|
| Education | 15 poin | Jenjang pendidikan (S3=15, S2=13, S1=10, D3=7, SMA=3, dst) |
| Experience | 25 poin | Lama pengalaman (15+=25, 11-15=20, 6-10=15, 3-5=10, 0-2=5) |
| Technical (Dynamic) | 60 poin | Jawaban kuesioner × scoring_rules per opsi |

- Bobot dapat dikonfigurasi admin melalui halaman Settings
- Toggle scoring on/off per kampanye
- Recalculate batch seluruh pelamar

### 5.5 Keamanan

- **Authentication:** Laravel Sanctum token-based
- **Anti-Cheat (Step 3):** Deteksi tab switching, blokir paste, blokir right-click, counter peringatan integritas
- **Campaign Expiry Enforcement:** Validasi backend — reject submission jika `expires_at` atau `closed_at` sudah lewat (HTTP 410)
- **Session Management:** Lihat dan revoke active sessions
- **File Upload Validation:** Tipe file (jpg, png, pdf, webp) dan ukuran max

---

## 6. API Endpoints

### 6.1 Public (Tanpa Auth)

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| GET | `/api/campaigns/{token}` | Detail kampanye by token |
| POST | `/api/campaigns/{token}/apply` | Submit lamaran |
| POST | `/api/audit-log` | Catat audit event |
| GET | `/api/master/education-levels` | Daftar jenjang pendidikan |
| GET | `/api/master/job-titles` | Daftar jabatan |
| GET | `/api/master/positions` | Daftar posisi |
| GET | `/api/master/skills` | Daftar keahlian |
| GET | `/api/master/departments` | Daftar departemen |

### 6.2 Protected (Auth Required)

| Group | Endpoints | Fungsi |
|-------|-----------|--------|
| **Auth** | POST login, logout, change-password, GET user, sessions | Autentikasi |
| **Dashboard** | GET /dashboard | Statistik agregat |
| **Campaigns** | CRUD + bulk-delete, GET QR | Manajemen kampanye |
| **Questions** | CRUD per campaign | Pertanyaan per kampanye |
| **Applicants** | CRUD + status update + bulk-delete + document download | Manajemen pelamar |
| **Templates** | CRUD + from-campaign + apply-to-campaign + items CRUD | Template kuesioner |
| **Master Data** | CRUD + bulk-delete (education, job-titles, positions, departments, skills) | Data master |
| **Audit Logs** | GET list, stats, session-timeline + delete | Audit trail |
| **Notifications** | GET, mark-read, mark-all-read, delete, clear-all | Notifikasi |
| **Scoring** | GET config, PUT update, POST recalculate | Konfigurasi scoring |
| **Users** | apiResource (CRUD) | Manajemen admin |

---

## 7. Deployment

### 7.1 Docker Compose

```bash
# Build & start semua services
docker compose up -d --build

# Rebuild frontend saja (tanpa cache)
docker compose build --no-cache frontend && docker compose up -d --force-recreate frontend

# Rebuild backend saja
docker compose build --no-cache backend && docker compose up -d --force-recreate backend
```

### 7.2 Environment Variables Penting

**Backend (.env):**
- `DB_*` — Koneksi MySQL
- `REVERB_*` — WebSocket config
- `APP_URL`, `FRONTEND_URL`

**Frontend (docker-compose args):**
- `NEXT_PUBLIC_API_URL` — URL backend API
- `NEXT_PUBLIC_APPLICANT_URL` — URL area pelamar
- `NEXT_PUBLIC_REVERB_*` — WebSocket client config

### 7.3 Storage

File upload disimpan di volume mount:
```
Host: /mnt/raw-backup/app_data_storage/hbm-hr-system
Container: /var/www/storage/app/public
```

---

## 8. Dependensi Utama

### Frontend
| Package | Fungsi |
|---------|--------|
| `next` 16.2 | Framework React SSR |
| `recharts` | Grafik dashboard |
| `laravel-echo` + `pusher-js` | WebSocket client |
| `sweetalert2` | Dialog/alert premium |
| `react-easy-crop` | Image cropping |
| `qrcode.react` | Render QR Code di frontend |
| `html2canvas` + `jspdf` | Export PDF |
| `date-fns` | Utilitas tanggal |
| `uuid` | Generate session ID |

### Backend
| Package | Fungsi |
|---------|--------|
| `laravel/framework` 13 | Core framework |
| `laravel/reverb` | WebSocket server |
| `laravel/sanctum` | API token auth |
| `simplesoftwareio/simple-qrcode` | Generate QR Code SVG |

---

## 9. Konvensi & Pola Desain

- **Design System:** Material Design 3 tokens via CSS custom properties
- **Arsitektur Frontend:** Next.js App Router, Client Components (`'use client'`)
- **State Management:** React `useState` + URL search params untuk modal
- **Form Persistence:** `localStorage` via custom hook `useMultiStepForm`
- **API Pattern:** RESTful JSON API, `{ status, data/message }` response format
- **Realtime:** Laravel Broadcasting → Reverb WebSocket → Laravel Echo client
- **Scoring:** Database-driven config (ScoringConfig model dengan caching)
- **File Storage:** Laravel `Storage::disk('public')`, terstruktur per campaign ID

---

*Dokumen ini di-generate secara otomatis dari hasil scanning source code project pada 19 Mei 2026.*
