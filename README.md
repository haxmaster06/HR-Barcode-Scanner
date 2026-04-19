<p align="center">
  <img src="content/logo/Logo-HBM-CORP-1.png" alt="HBM Corp Logo" width="220"/>
</p>

<h1 align="center">HR QR-Talent Screening System</h1>

<p align="center">
  <b>Platform Rekrutmen Digital Terintegrasi — Dikembangkan oleh HBM Corporation</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Next.js_16-black?style=for-the-badge&logo=next.js" alt="Next.js"/>
  <img src="https://img.shields.io/badge/Backend-Laravel_13-FF2D20?style=for-the-badge&logo=laravel&logoColor=white" alt="Laravel"/>
  <img src="https://img.shields.io/badge/Realtime-Laravel_Reverb-6366f1?style=for-the-badge" alt="Reverb"/>
  <img src="https://img.shields.io/badge/Auth-Sanctum_4-3b82f6?style=for-the-badge" alt="Sanctum"/>
  <img src="https://img.shields.io/badge/DB-MySQL_8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL"/>
</p>

---

## 📋 Daftar Isi

- [Tentang Proyek](#-tentang-proyek)
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Tech Stack](#-tech-stack)
- [Fitur Utama](#-fitur-utama)
- [Alur Kerja Sistem (End-to-End)](#-alur-kerja-sistem-end-to-end)
- [Struktur Folder](#-struktur-folder)
- [Skema Database](#-skema-database)
- [API Reference](#-api-reference)
- [Prasyarat](#-prasyarat)
- [Instalasi & Menjalankan Lokal](#-instalasi--menjalankan-lokal)
- [Konfigurasi Environment](#-konfigurasi-environment)
- [Deployment (Staging)](#-deployment-staging)
- [Logika Auto-Scoring](#-logika-auto-scoring)
- [Roadmap](#-roadmap)

---

## 🎯 Tentang Proyek

**HR QR-Talent Screening System** adalah platform rekrutmen digital end-to-end yang memungkinkan tim HR untuk:

1. **Membuat Kampanye Rekrutmen** — Setiap lowongan menghasilkan QR Code unik.
2. **Menyebarkan QR Code** — Pelamar cukup scan QR, mengisi formulir digital multi-step, dan mengunggah dokumen.
3. **Menyaring Kandidat Otomatis** — Sistem menghitung skor pelamar secara otomatis berdasarkan bobot yang dikonfigurasi oleh HR.
4. **Mengelola Pipeline Rekrutmen** — Dashboard admin memberikan visualisasi lengkap: statistik, grafik tren, dan manajemen data pelamar.
5. **Menerima Notifikasi Realtime** — Setiap kali pelamar baru mendaftar, admin langsung mendapat notifikasi di dashboard.

Sistem ini dirancang dengan arsitektur **decoupled** (Frontend dan Backend terpisah) untuk memberikan fleksibilitas, skalabilitas, dan performa optimal.

---

## 🏗 Arsitektur Sistem

```mermaid
graph TD
    subgraph Pelamar
        A["📱 Scan QR Code"] --> B["🌐 Form Lamaran<br/>(Next.js)"]
    end

    subgraph Server
        B -- "POST /api/apply" --> C["⚙️ Laravel API"]
        C --> D[("🗄️ MySQL Database")]
        C -- "Broadcast Event" --> E["📡 Laravel Reverb<br/>(WebSocket)"]
    end

    subgraph Admin / HR
        E -- "Realtime Push" --> F["📊 Dashboard HR<br/>(Next.js)"]
        F -- "REST API" --> C
    end

    style A fill:#f0fdf4,stroke:#22c55e
    style F fill:#eff6ff,stroke:#3b82f6
```

### Alur Data Utama

```
Pelamar Scan QR ➜ Formulir Digital (4 Step) ➜ Submit Data + Dokumen
     ↓
Laravel API Menerima ➜ Validasi ➜ Auto-Scoring ➜ Simpan ke DB
     ↓
Broadcast Event (Reverb) ➜ Dashboard HR Menerima Notifikasi Realtime
     ↓
HR Review di Dashboard ➜ Ubah Status (Qualified/Rejected/Interviewing)
```

---

## 🔧 Tech Stack

| Layer | Teknologi | Versi | Keterangan |
|:------|:----------|:------|:-----------|
| **Frontend** | Next.js (React) | 16.2 | App Router, Server/Client Components |
| **Styling** | Tailwind CSS | 4.x | Utility-first CSS framework |
| **Charting** | Recharts | 3.8 | Area, Bar, Pie charts di dashboard |
| **Backend** | Laravel | 13.x | REST API Mode (tanpa Blade views) |
| **Autentikasi** | Laravel Sanctum | 4.x | Token-based API authentication |
| **Realtime** | Laravel Reverb | 1.x | WebSocket server native Laravel |
| **Client WS** | Laravel Echo + Pusher.js | 2.x / 8.x | Frontend WebSocket client |
| **Database** | MySQL | 8.x | Relational data management |
| **QR Generator** | SimpleQRCode | 4.2 | Server-side QR code generation |
| **PDF Export** | jsPDF + html2canvas | - | Client-side PDF generation |
| **Image Crop** | react-easy-crop | 5.x | Crop foto KTP/selfie pelamar |
| **Alerts** | SweetAlert2 | 11.x | Beautiful interactive dialogs |

---

## ✨ Fitur Utama

### 🏢 Sisi Admin (HR Dashboard)

| Modul | Deskripsi |
|:------|:----------|
| **Beranda (Dashboard)** | Statistik agregat, grafik tren pelamar harian/bulanan, distribusi skor, dan daftar kandidat potensial teratas. |
| **Manajemen Kampanye** | CRUD kampanye rekrutmen lengkap dengan konfigurasi departemen, lokasi, gaji, seniority, skill yang dibutuhkan, pendidikan minimal, dan masa berlaku QR Code. |
| **QR Code Generator** | Generate QR Code unik per kampanye dengan token yang dapat dilacak. Mendukung mode kedaluwarsa (terbatas/tanpa batas). |
| **Manajemen Pelamar** | Lihat, filter, ubah status, dan hapus data pelamar. Mendukung bulk-delete, download dokumen (KTP, CV, Ijazah, Sertifikat), dan detail profil lengkap. |
| **Question Builder** | Editor pertanyaan visual dengan dukungan: Text, Multiple Choice, Dropdown, Date, Time, Rating, File Upload. Mendukung *branching logic* (pertanyaan bersyarat) dan pembobotan skor per pertanyaan. |
| **Template Kuisioner** | Simpan set pertanyaan sebagai template yang dapat digunakan ulang di kampanye berbeda. Mendukung import dari kampanye lain dan ekspor ke kampanye baru. |
| **Master Data** | Manajemen data referensi: Pendidikan, Jabatan, Posisi, Skill (dengan kategori & level), dan Departemen. Mendukung bulk-delete dan autocomplete di form terkait. |
| **Konfigurasi Scoring** | Atur bobot penilaian (pengalaman, pendidikan, skill match, jawaban kuesioner) dan threshold (Qualified/Review/Rejected). Bisa recalculate skor seluruh pelamar. |
| **Notifikasi Realtime** | Push notification langsung di dashboard setiap ada pelamar baru mendaftar. Mendukung mark as read, hapus satuan, dan hapus semua. |
| **Preferensi Notifikasi** | Konfigurasi channel notifikasi (Push, Email, Browser), event trigger, mode senyap (Quiet Hours), dan efek suara. Disimpan di localStorage. |
| **Keamanan & Akses** | Ganti katasandi admin, lihat daftar sesi aktif (perangkat yang login), dan revoke/logout sesi tertentu secara remote. |
| **Manajemen Pengguna** | CRUD admin users dengan role-based access. |

### 👤 Sisi Pelamar (Public Form)

| Step | Deskripsi |
|:-----|:----------|
| **Landing Page** | Halaman sambutan dengan informasi kampanye dan tombol "Mulai Melamar". |
| **Step 1 — Data Diri** | Nama, email, telepon, tempat/tanggal lahir, alamat domisili, upload foto KTP & selfie (dengan fitur crop). |
| **Step 2 — Riwayat & Kualifikasi** | Pendidikan terakhir, jurusan, pengalaman kerja, jabatan saat ini, lokasi, upload CV, ijazah, dan sertifikat (multiple file). |
| **Step 3 — Penilaian Skill** | Self-assessment skill dari master data yang dikategorikan (Technical, Soft Skill, Language, dll) dengan level (Beginner → Expert). |
| **Step 4 — Kuesioner** | Menjawab pertanyaan screening spesifik kampanye. Mendukung berbagai tipe input dan *branching logic*. |
| **Halaman Sukses** | Konfirmasi visual bahwa lamaran berhasil dikirim beserta ringkasan skor awal. |

---

## 🔄 Alur Kerja Sistem (End-to-End)

### Fase A — Inisialisasi (HR)

```
1. HR login ke Dashboard
2. Buat Kampanye Baru → isi judul, departemen, lokasi, gaji, dsb.
3. Tambahkan pertanyaan screening (atau gunakan template)
4. Sistem generate token unik + QR Code
5. HR cetak/sebar QR Code (banner, poster, media sosial)
```

### Fase B — Pengisian (Pelamar)

```
1. Pelamar scan QR Code dengan smartphone
2. Redirect ke form lamaran digital (4 step)
3. Isi data diri, riwayat, skill, dan kuesioner
4. Upload dokumen (KTP, CV, Ijazah, Sertifikat)
5. Submit → Data dikirim ke Backend API
```

### Fase C — Pemrosesan Otomatis

```
1. Backend menerima data → Validasi
2. Auto-Scoring berdasarkan bobot konfigurasi
3. Simpan ke database
4. Broadcast event "ApplicantApplied" via Reverb
5. Dashboard HR menerima notifikasi realtime
```

### Fase D — Review (HR)

```
1. HR melihat notifikasi di dashboard
2. Review profil dan skor pelamar
3. Ubah status: Qualified / Interviewing / Rejected
4. Download dokumen pelamar jika diperlukan
```

---

## 📁 Struktur Folder

```
HR-Barcode-Scanner/
├── backend/                          # Laravel 13 API
│   ├── app/
│   │   ├── Events/                   # Broadcast events (ApplicantApplied)
│   │   ├── Http/Controllers/         # 12 API Controllers
│   │   │   ├── ApplicationController # Logika submit & manajemen pelamar
│   │   │   ├── AuthController        # Login, logout, password, sessions
│   │   │   ├── CampaignController    # CRUD kampanye rekrutmen
│   │   │   ├── DashboardController   # Agregasi statistik dashboard
│   │   │   ├── MasterDataController  # CRUD master data (5 entitas)
│   │   │   ├── NotificationController# CRUD notifikasi realtime
│   │   │   ├── QrCodeController      # Generate QR Code per kampanye
│   │   │   ├── QuestionController    # CRUD pertanyaan per kampanye
│   │   │   ├── QuestionnaireTemplate # Manajemen template kuisioner
│   │   │   ├── ScoringConfigController# Konfigurasi & recalculate skor
│   │   │   └── UserController        # CRUD admin users
│   │   └── Models/                   # 14 Eloquent Models
│   ├── database/
│   │   ├── migrations/               # 25 migration files
│   │   └── seeders/                  # Demo data seeders
│   ├── routes/
│   │   └── api.php                   # Definisi semua API endpoint
│   └── config/
│       └── reverb.php                # Konfigurasi WebSocket
│
├── frontend/                         # Next.js 16 (React 19)
│   └── src/
│       ├── app/
│       │   ├── (dashboard)/          # Route group: Dashboard admin
│       │   │   └── dashboard/
│       │   │       ├── page.tsx          # Beranda (statistik & grafik)
│       │   │       ├── campaigns/        # Manajemen kampanye
│       │   │       ├── applicants/       # Manajemen pelamar
│       │   │       ├── templates/        # Template kuisioner
│       │   │       ├── master-data/      # Master data management
│       │   │       └── settings/         # Pengaturan sistem
│       │   ├── [token]/              # Route dinamis: Form pelamar
│       │   │   ├── page.tsx              # Landing page kampanye
│       │   │   └── apply/page.tsx        # Form multi-step
│       │   ├── login/                # Halaman login admin
│       │   └── page.tsx              # Homepage / Landing marketing
│       ├── components/
│       │   ├── application/          # Komponen form pelamar (Step 1-4)
│       │   └── dashboard/            # Komponen dashboard admin
│       │       ├── settings/             # Tab pengaturan
│       │       └── shared/               # Komponen reusable (Autocomplete)
│       ├── hooks/                    # Custom hooks (useMultiStepForm)
│       └── lib/                      # Library (Echo/WebSocket client)
│
├── content/                          # Aset gambar & logo
├── preparation-to-production/        # Dokumen strategi deployment
└── .gitignore                        # Root gitignore
```

---

## 🗄 Skema Database

Sistem menggunakan **25 tabel migrasi** dengan model relasional berikut:

### Tabel Inti

| Tabel | Deskripsi | Relasi |
|:------|:----------|:-------|
| `users` | Admin/HR yang mengakses dashboard | — |
| `campaigns` | Kampanye rekrutmen (lowongan) | hasMany questions, applicants |
| `questions` | Pertanyaan screening per kampanye | belongsTo campaign, hasMany answers |
| `applicants` | Data pelamar yang mendaftar | belongsTo campaign, hasMany answers |
| `answers` | Jawaban pelamar per pertanyaan | belongsTo applicant, question |

### Tabel Master Data

| Tabel | Deskripsi |
|:------|:----------|
| `education_levels` | Tingkat pendidikan (SMA, D3, S1, S2, dst) |
| `job_titles` | Jabatan/Title (Staff, Manager, Director, dst) |
| `positions` | Posisi lowongan dengan relasi ke department |
| `departments` | Departemen organisasi |
| `skills` | Skill dengan kategori dan level |

### Tabel Pendukung

| Tabel | Deskripsi |
|:------|:----------|
| `scoring_configs` | Konfigurasi bobot & threshold scoring |
| `questionnaire_templates` | Template kuisioner yang dapat digunakan ulang |
| `questionnaire_template_items` | Item pertanyaan dalam template |
| `notifications` | Notifikasi realtime di dashboard |
| `personal_access_tokens` | Token autentikasi Sanctum |

### Entity Relationship Diagram

```mermaid
erDiagram
    CAMPAIGNS ||--o{ QUESTIONS : "memiliki"
    CAMPAIGNS ||--o{ APPLICANTS : "memiliki"
    CAMPAIGNS }o--|| EDUCATION_LEVELS : "min pendidikan"
    APPLICANTS ||--o{ ANSWERS : "menjawab"
    QUESTIONS ||--o{ ANSWERS : "dijawab oleh"
    APPLICANTS }o--|| EDUCATION_LEVELS : "tingkat pendidikan"
    POSITIONS }o--|| DEPARTMENTS : "bagian dari"
    QUESTIONNAIRE_TEMPLATES ||--o{ TEMPLATE_ITEMS : "berisi"
    USERS ||--o{ PERSONAL_ACCESS_TOKENS : "memiliki sesi"
```

---

## 📡 API Reference

### Endpoint Publik (Tanpa Autentikasi)

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `GET` | `/api/campaigns/{token}` | Detail kampanye berdasarkan token QR |
| `POST` | `/api/campaigns/{token}/apply` | Submit lamaran pelamar |
| `GET` | `/api/master/education-levels` | Daftar tingkat pendidikan |
| `GET` | `/api/master/job-titles` | Daftar jabatan |
| `GET` | `/api/master/positions` | Daftar posisi |
| `GET` | `/api/master/skills` | Daftar skill |
| `GET` | `/api/master/departments` | Daftar departemen |

### Endpoint Terproteksi (Sanctum Token)

<details>
<summary><b>Autentikasi</b></summary>

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `POST` | `/api/login` | Login admin (return token) |
| `POST` | `/api/logout` | Logout (revoke current token) |
| `GET` | `/api/user` | Data user yang sedang login |
| `POST` | `/api/change-password` | Ganti katasandi |
| `GET` | `/api/sessions` | Daftar sesi aktif |
| `DELETE` | `/api/sessions/{id}` | Hapus/revoke sesi tertentu |

</details>

<details>
<summary><b>Dashboard & Kampanye</b></summary>

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `GET` | `/api/dashboard` | Statistik agregat untuk dashboard |
| `GET` | `/api/campaigns` | Daftar semua kampanye |
| `POST` | `/api/campaigns` | Buat kampanye baru |
| `PUT` | `/api/campaigns/{id}` | Update kampanye |
| `DELETE` | `/api/campaigns/{id}` | Hapus kampanye |
| `GET` | `/api/campaigns/{id}/qr` | Generate QR Code kampanye |

</details>

<details>
<summary><b>Pelamar</b></summary>

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `GET` | `/api/applicants` | Daftar semua pelamar |
| `GET` | `/api/applicants/{id}` | Detail pelamar |
| `PUT` | `/api/applicants/{id}/status` | Update status pelamar |
| `PUT` | `/api/applicants/{id}` | Update data pelamar |
| `DELETE` | `/api/applicants/{id}` | Hapus pelamar |
| `POST` | `/api/applicants/bulk-delete` | Hapus banyak pelamar sekaligus |
| `GET` | `/api/applicants/{id}/documents/{type}` | Download dokumen pelamar |

</details>

<details>
<summary><b>Pertanyaan & Template</b></summary>

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `GET` | `/api/campaigns/{id}/questions` | Daftar pertanyaan kampanye |
| `POST` | `/api/campaigns/{id}/questions` | Tambah pertanyaan |
| `PUT` | `/api/campaigns/{id}/questions/{qId}` | Update pertanyaan |
| `DELETE` | `/api/campaigns/{id}/questions/{qId}` | Hapus pertanyaan |
| `GET` | `/api/questionnaire-templates` | Daftar template |
| `POST` | `/api/questionnaire-templates` | Buat template baru |
| `POST` | `/api/questionnaire-templates/from-campaign/{id}` | Buat template dari kampanye |
| `POST` | `/api/questionnaire-templates/{id}/apply/{campaignId}` | Terapkan template ke kampanye |

</details>

<details>
<summary><b>Notifikasi & Scoring</b></summary>

| Method | Endpoint | Keterangan |
|:-------|:---------|:-----------|
| `GET` | `/api/notifications` | Daftar notifikasi |
| `PATCH` | `/api/notifications/{id}/read` | Tandai sudah dibaca |
| `POST` | `/api/notifications/mark-all-read` | Tandai semua sudah dibaca |
| `DELETE` | `/api/notifications/{id}` | Hapus notifikasi |
| `GET` | `/api/scoring-config` | Lihat konfigurasi scoring |
| `PUT` | `/api/scoring-config` | Update konfigurasi scoring |
| `POST` | `/api/scoring-config/recalculate` | Hitung ulang skor semua pelamar |

</details>

---

## 📦 Prasyarat

Pastikan perangkat Anda sudah terinstal:

| Software | Versi Minimum | Cek Versi |
|:---------|:-------------|:----------|
| PHP | 8.3+ | `php -v` |
| Composer | 2.x | `composer -V` |
| Node.js | 20+ | `node -v` |
| NPM | 10+ | `npm -v` |
| MySQL | 8.0+ | `mysql --version` |
| Git | 2.x | `git --version` |

---

## 🚀 Instalasi & Menjalankan Lokal

### 1. Clone Repositori

```bash
git clone https://github.com/haxmaster06/HR-Barcode-Scanner.git
cd HR-Barcode-Scanner
```

### 2. Setup Backend (Laravel)

```bash
cd backend

# Install dependensi PHP
composer install

# Salin file environment
cp .env.example .env

# Generate application key
php artisan key:generate

# Buat database MySQL bernama 'hr_recruit_db' lalu:
php artisan migrate

# (Opsional) Isi data demo
php artisan db:seed

# Jalankan backend (port 7100 default)
php artisan serve --port=7100
```

### 3. Setup Frontend (Next.js)

```bash
cd frontend

# Install dependensi Node
npm install

# Salin file environment
cp .env.local.example .env.local
# Pastikan NEXT_PUBLIC_API_URL mengarah ke backend

# Jalankan frontend (port 3001 default)
npm run dev
```

### 4. Jalankan Realtime Server (Laravel Reverb)

```bash
cd backend

# Jalankan Reverb WebSocket server
php artisan reverb:start --debug
```

### 5. Akses Aplikasi

| Layanan | URL |
|:--------|:----|
| Frontend (Dashboard + Form Pelamar) | `http://localhost:3001` |
| Backend API | `http://localhost:7100` |
| WebSocket (Reverb) | `ws://localhost:6001` |

> 💡 **Shortcut**: Jalankan semua layanan sekaligus dari folder `backend/`:
> ```bash
> composer dev
> ```
> Perintah ini menjalankan server Laravel, Reverb, Vite, queue, dan log viewer secara bersamaan.

---

## ⚙️ Konfigurasi Environment

### Backend (`backend/.env`)

```env
APP_NAME="HBM Recruitement System"
APP_ENV=local
APP_URL=http://localhost:7100
FRONTEND_URL=http://localhost:3001

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=hr_recruit_db
DB_USERNAME=root
DB_PASSWORD=

# Autentikasi
SANCTUM_STATEFUL_DOMAINS="localhost:3001,127.0.0.1:3001"

# Realtime (Reverb)
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=856357
REVERB_APP_KEY=hbm_talent_v1_key
REVERB_APP_SECRET=hbm_talent_v1_secret
REVERB_HOST="127.0.0.1"
REVERB_PORT=6001
REVERB_SCHEME=http
```

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:7100
NEXT_PUBLIC_REVERB_APP_KEY=hbm_talent_v1_key
NEXT_PUBLIC_REVERB_HOST=127.0.0.1
NEXT_PUBLIC_REVERB_PORT=6001
NEXT_PUBLIC_REVERB_SCHEME=http
```

---

## 🌐 Deployment (Staging)

Untuk deployment ke server staging menggunakan Docker, lihat dokumen:
📄 [`preparation-to-production/deployment.md`](preparation-to-production/deployment.md)

### Ringkasan Infrastruktur Staging

| Komponen | Detail |
|:---------|:-------|
| **IP Public** | `36.92.42.135` (Cloudflare Proxied) |
| **IP Server** | `10.10.10.201` |
| **OS** | Ubuntu 22.04 LTS |
| **Domain** | `hbm-careers.site` |
| **Arsitektur** | Docker Containerization |
| **Gateway** | Apache2 Reverse Proxy |

### Port Mapping (Staging Mode)

| Layanan | Port Akses |
|:--------|:-----------|
| Frontend | `http://36.92.42.135:9080` |
| Backend API | `http://36.92.42.135:9090` |
| Reverb WebSocket | `ws://36.92.42.135:9091` |

---

## 🧮 Logika Auto-Scoring

Sistem menggunakan pembobotan otomatis yang **dapat dikonfigurasi** melalui menu Pengaturan → Konfigurasi Scoring.

### Komponen Penilaian (Default)

| Komponen | Bobot Default | Keterangan |
|:---------|:-------------|:-----------|
| Pengalaman Kerja | 30% | Semakin lama pengalaman, semakin tinggi skor |
| Tingkat Pendidikan | 20% | Bobot berdasarkan jenjang pendidikan |
| Kesesuaian Skill | 30% | Persentase kecocokan skill pelamar vs yang dibutuhkan |
| Jawaban Kuesioner | 20% | Skor dari jawaban pertanyaan screening |

### Threshold Status

| Status | Kondisi |
|:-------|:--------|
| ✅ **Qualified** | Skor ≥ 70 (konfigurable) |
| 🔍 **Review** | Skor 40–69 |
| ❌ **Rejected** | Skor < 40 (konfigurable) |

> Semua nilai bobot dan threshold dapat diubah oleh admin melalui dashboard. Skor seluruh pelamar dapat dihitung ulang setelah perubahan konfigurasi.

---

## 🛣 Roadmap

### ✅ Phase 1 — Core Platform (Saat Ini)
- [x] Kampanye rekrutmen dengan QR Code
- [x] Formulir pelamar multi-step
- [x] Auto-scoring & threshold
- [x] Dashboard statistik & analytics
- [x] Notifikasi realtime (Reverb WebSocket)
- [x] Master data management
- [x] Question builder dengan branching logic
- [x] Template kuisioner reusable
- [x] Sistem keamanan (password, session management)
- [x] Konfigurasi scoring fleksibel

### 🔜 Phase 2 — Advanced Features
- [ ] CV Parsing — Integrasi OCR untuk membaca data dari PDF
- [ ] WhatsApp API — Notifikasi langsung ke pelamar/HR
- [ ] Export Engine — Rekapitulasi data ke format Excel/PDF
- [ ] Auto Matching — Pencocokan kandidat antar kampanye berbeda
- [ ] Integrasi API — Koneksi ke sistem HRIS eksternal
- [ ] Activity Log — Riwayat aktivitas admin

---

## 📝 Lisensi

Hak Cipta © 2026 **HBM Corporation**. Seluruh hak dilindungi.

Proyek ini bersifat privat dan hanya untuk penggunaan internal HBM Corporation. Dilarang menyalin, mendistribusikan, atau menggunakan kode sumber ini tanpa izin tertulis dari pemilik.

---

<p align="center">
  <sub>Dibuat dengan ❤️ oleh Tim Engineering HBM Corporation</sub>
</p>
