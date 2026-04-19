# Project Initial: HR QR-Talent Screening System

Dokumen ini merinci inisialisasi project sistem QR Barcode Scanner untuk otomatisasi screening awal kandidat di HBM.

---

## 1. Objective Sistem
Aplikasi **QR Generator & Talent Screening** ini bertujuan untuk memfasilitasi HR dalam proses rekrutmen melalui:
*   **Generate QR Unik**: QR code per kebutuhan (lowongan, event, cabang, atau periode).
*   **Digital Questionnaire**: Mengarahkan pelamar ke form kuisioner berbasis web.
*   **Centralized Data**: Penyimpanan otomatis hasil kuisioner yang dapat difilter oleh HR.
*   **Auto-Screening**: Memberikan penilaian awal (Qualified/Not Qualified) secara otomatis berdasarkan scoring logic.

---

## 2. Arsitektur & Tech Stack
Sistem menggunakan arsitektur decoupled untuk fleksibilitas dan performa.

| Komponen | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Frontend** | React / Next.js | Modern UI, Responsive, SEO Friendly |
| **Backend** | Laravel (API Mode) | Robust business logic & security |
| **Database** | MySQL / PostgreSQL | Relational data management |
| **QR Generator** | Stateless Library | Efisiensi proses generation |
| **Storage** | Cloud Storage / Local | Penyimpanan berkas CV/Resume |

### High Level Architecture
```mermaid
graph TD
    A[QR Scan by Applicant] --> B[Public Form Page - Next.js]
    B --> C[Laravel API]
    C --> D[(Database)]
    D --> E[HR Dashboard - React]
    E --> F[Screening Results & Analytics]
```

---

## 3. Workflow Sistem (End-to-End)

### A. Phase Inisialisasi (HR Side)
1. HR membuat **Campaign** baru (Contoh: "Hiring Staff IT April").
2. Sistem men-generate `unique_token` dan URL: `https://yourapp.com/apply/{token}`.
3. Sistem membuat QR Code yang merujuk pada URL tersebut untuk dicetak/disebar.

### B. Phase Submission (Applicant Side)
1. Pelamar melakukan Scan QR.
2. Redirect ke form yang mencakup:
    *   Identitas & Data Diri.
    *   History Pengalaman Kerja.
    *   Self-Assessment Skill.
    *   Pertanyaan Screening spesifik campaign.
3. Submit Data -> Dikirim ke Backend API.

### C. Phase Processing & Screening
1. Backend melakukan validasi data.
2. Kalkulasi **Auto-Scoring** berdasarkan bobot pertanyaan.
3. Notifikasi ke HR (opsional) dan penyimpanan data ke DB.

---

## 4. Struktur Database (Data Modeling)

### Table: `campaigns`
| Field | Type | Keterangan |
| :--- | :--- | :--- |
| `id` | Bigint (PK) | Primary Key |
| `name` | String | Nama Campaign / Posisi Lowongan |
| `token` | String (Unique) | Identifier unik untuk URL QR |
| `created_at` | Timestamp | Waktu pembuatan |

### Table: `applicants`
| Field | Type | Keterangan |
| :--- | :--- | :--- |
| `id` | Bigint (PK) | Primary Key |
| `campaign_id` | Bigint (FK) | Relasi ke `campaigns` |
| `name` | String | Nama Lengkap |
| `email` | String | Alamat Email |
| `phone` | String | No. WhatsApp/Telepon |
| `score` | Integer | Total skor hasil screening |
| `status` | Enum | `pending`, `qualified`, `rejected` |

### Table: `questions`
| Field | Type | Keterangan |
| :--- | :--- | :--- |
| `id` | Bigint (PK) | Primary Key |
| `campaign_id` | Bigint (FK) | Relasi ke `campaigns` |
| `question` | Text | Isi pertanyaan |
| `type` | Enum | `text`, `multiple_choice`, `dropdown` |
| `weight` | Integer | Bobot nilai pertanyaan |

---

## 5. Logika Auto-Scoring
Sistem menggunakan pembobotan otomatis untuk efisiensi pemilihan kandidat.

**Contoh Logic:**
*   **Pengalaman >= 2 tahun**: +30 Point
*   **Pendidikan S1/D4**: +20 Point
*   **Skill Match (Hard Skill)**: +50 Point
*   **TOTAL MAX**: 100 Point

**Threshold:**
*   **Score >= 70**: Status `Qualified`
*   **Score < 70**: Status `Not Qualified`

---

## 6. QR Strategy & UX Guidelines

### QR Deployment Strategy
Jangan menggunakan single QR untuk semua kebutuhan. Gunakan variasi token untuk tracking yang lebih akurat:
*   **Per Posisi**: `/apply/it-dev-apr26`
*   **Per Lokasi**: `/apply/admin-bandung-mei26`
*   **Per Media**: (Opsional) untuk tracking asal pelamar (LinkedIn vs Offline banner).

### Mobile-First UX Strategy
*   **Scan Success**: Loading speed optimal di jaringan mobile.
*   **Step-Based Form**: Mengurangi kelelahan pengisian form panjang.
*   **Progress Indicator**: Memberikan kepastian posisi pengisian kepada user.
*   **Visual Feedback**: Konfirmasi jelas setelah berhasil submit.

---

## 7. Roadmap & Fitur Lanjutan (Phase 2)
*   **CV Parsing**: Integrasi OCR untuk membaca isi data dari file PDF.
*   **WhatsApp API**: Integrasi notifikasi langsung ke pelamar/HR.
*   **Export Engine**: Penarikan data rekapitulasi ke format Excel/PDF.
*   **Auto Matching**: Pencocokan kandidat antar campaign yang berbeda.