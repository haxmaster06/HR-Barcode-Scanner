# ISSUE: Optimasi Responsivitas, Toggle Scoring Kampanye & Email Opsional Pelamar

## Deskripsi
Implementasi pembaruan menyeluruh untuk meningkatkan pengalaman pengguna di perangkat mobile, memberikan kontrol fleksibel pada fitur scoring di level kampanye, serta menyederhanakan proses registrasi pelamar.

## Checklist Implementasi

### 1. Navigasi Mobile & UI Responsif
- [x] Implementasi `MobileNav.tsx` (Bottom Navigation & Drawer).
- [x] Sinkronisasi `TopNav.tsx` dengan hamburger menu dan perbaikan dropdown notifikasi.
- [x] Update `layout.tsx` untuk mendukung navigasi mobile.
- [x] Audit responsivitas pada halaman Beranda, Kampanye, dan Pelamar.

### 2. Fitur Scoring per Kampanye
- [x] Migrasi database: Penambahan field `is_scoring_enabled` pada tabel `campaigns`.
- [x] Update Model `Campaign.php` dan `CampaignController.php`.
- [x] Modifikasi `ScoringService.php` untuk mendukung skip kalkulasi jika scoring dinonaktifkan.
- [x] Update UI `campaigns/page.tsx` dengan toggle aktivasi scoring.
- [x] Update UI `applicants/page.tsx` untuk menyembunyikan elemen skor secara dinamis.
- [x] Integrasi `QuestionBuilder.tsx` agar menyembunyikan konfigurasi skor jika campaign scoring nonaktif.

### 3. Pendaftaran Pelamar (Email Opsional)
- [x] Update validasi backend di `ApplicationController.php` (Email menjadi `nullable`).
- [x] Update UI `Step1.tsx` dengan label "(Opsional)" dan penghapusan atribut `required`.

## Status Terakhir
- **Backend**: Migrasi selesai, service scoring diperbarui.
- **Frontend**: Semua komponen UI responsif dan fungsional.
- **Environment**: Container telah di-build ulang dan berjalan normal.

## Lampiran Dokumentasi
Detail teknis pengerjaan dapat dilihat pada file: `walkthrough.md`
