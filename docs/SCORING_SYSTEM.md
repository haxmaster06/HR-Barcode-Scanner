# Dokumentasi Sistem Perhitungan Skor (Scoring System v2.1)

Dokumen ini menjelaskan algoritma dan formula yang digunakan dalam modul **Scoring System v2.1** pada HBM Recruitment Portal. Sistem ini menggunakan 4 kategori utama dengan bobot dinamis yang dapat disesuaikan melalui halaman administrator.

---

## 1. Konsep Dasar & Bobot Dinamis

Setiap kategori memiliki bobot dalam bentuk persentase (%). Total dari seluruh bobot kategori harus selalu berjumlah **100%**.

Dalam basis data, konfigurasi bobot disimpan dalam tabel `scoring_configs` dengan kunci berikut:
* `weight_education` (Kategori Pendidikan)
* `weight_experience` (Kategori Pengalaman Kerja)
* `weight_document` (Kategori Kelengkapan Dokumen)
* `weight_certificate_portfolio` (Kategori Sertifikat & Portofolio)

---

## 2. Kategori Perhitungan

### Kategori 1: Pendidikan (Education)
* **Sumber Data:** Kolom `education` dari profil pelamar.
* **Poin Dasar (Base Points):** Setiap jenjang memiliki poin tetap dari skala **0 s.d 15**:
  * **S3 (Doctorate):** 15 poin
  * **S2 (Master):** 13 poin
  * **S1/D4 (Bachelor):** 10 poin
  * **D3 (Associate):** 7 poin
  * **D2:** 5 poin
  * **D1:** 4 poin
  * **SMA/SMK:** 3 poin
  * **SMP:** 1 poin
  * **SD:** 0 poin

* **Rumus:**
  $$\text{Skor Kategori} = \left( \frac{\text{Poin Jenjang Terpilih}}{15} \right) \times \text{Bobot Kategori}$$

---

### Kategori 2: Pengalaman Kerja (Experience)
* **Sumber Data:** Kolom `experience_years` dari profil pelamar.
* **Poin Dasar (Base Points):** Setiap kategori rentang waktu memiliki poin tetap dari skala **0 s.d 25**:
  * **15+ Tahun:** 25 poin
  * **11 - 15 Tahun:** 20 poin
  * **6 - 10 Tahun:** 15 poin
  * **3 - 5 Tahun:** 10 poin
  * **0 - 2 Tahun:** 5 poin
  * **Fresh Graduate:** 2 poin

* **Rumus:**
  $$\text{Skor Kategori} = \left( \frac{\text{Poin Rentang Terpilih}}{25} \right) \times \text{Bobot Kategori}$$

---

### Kategori 3: Kelengkapan Dokumen (Document Completeness)
* **Sumber Data:** File unggahan wajib pelamar.
* **Atribut yang Dinilai (Total 4 Dokumen):**
  1. Foto KTP (`photo_ktp`)
  2. Foto Diri (`photo_self`)
  3. Dokumen CV (`document_cv`)
  4. Dokumen Ijazah (`document_ijazah`)

* **Rumus:**
  $$\text{Skor Kategori} = \left( \frac{\text{Jumlah Dokumen yang Diunggah}}{4} \right) \times \text{Bobot Kategori}$$

---

### Kategori 4: Sertifikat & Portofolio (Certificate & Portfolio)
* **Sumber Data:** Kelengkapan tautan dan dokumen pendukung pelamar.
* **Atribut yang Dinilai (Total 5 Atribut):**
  1. Dokumen Sertifikat (`document_sertifikat` - dihitung 1 jika pelamar mengunggah minimal 1 sertifikat)
  2. Transkrip Nilai (`document_transcript`)
  3. Berkas Portofolio (`document_portfolio`)
  4. URL Portofolio (`portfolio_url`)
  5. URL GitHub (`github_url`)

* **Rumus:**
  $$\text{Skor Kategori} = \left( \frac{\text{Jumlah Atribut Terisi}}{5} \right) \times \text{Bobot Kategori}$$

---

## 3. Total Nilai Akhir (Total Score)

Nilai akhir pelamar dihitung dari akumulasi persentase masing-masing kategori:

$$\text{Total Skor} = \text{Skor Pendidikan} + \text{Skor Pengalaman} + \text{Skor Dokumen} + \text{Skor Sertifikat \& Portfolio}$$

---

## 4. Simulasi Perhitungan (Preset Balance / Keseimbangan)

Jika administrator memilih opsi **Preset Balance**, maka bobot untuk setiap kategori diset rata masing-masing sebesar **25%**.

### Profil Kandidat Contoh:
* **Pendidikan:** SMA/SMK (3 poin)
* **Pengalaman:** 3-5 Tahun (10 poin)
* **Dokumen Wajib:** Mengunggah lengkap KTP, Foto Diri, CV, dan Ijazah (4 dokumen)
* **Sertifikat & Portofolio:** Tidak mengisi tautan atau berkas pendukung sama sekali (0 atribut)

### Langkah Kalkulasi:
1. **Pendidikan:**
   $$\left( \frac{3}{15} \right) \times 25\% = 5.0\%$$
2. **Pengalaman:**
   $$\left( \frac{10}{25} \right) \times 25\% = 10.0\%$$
3. **Dokumen Wajib:**
   $$\left( \frac{4}{4} \right) \times 25\% = 25.0\%$$
4. **Sertifikat & Portofolio:**
   $$\left( \frac{0}{5} \right) \times 25\% = 0.0\%$$

### Nilai Akhir:
$$\text{Total Skor} = 5.0\% + 10.0\% + 25.0\% + 0.0\% = \mathbf{40.0\%}$$
