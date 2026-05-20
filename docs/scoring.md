# HBM Talent Screening System

## Recruitment Scoring Redesign Specification

### Version 2.1 — May 2026

---

# Background

HBM Talent Screening System saat ini telah memiliki fitur scoring otomatis untuk membantu HR melakukan screening kandidat.

Namun scoring existing masih menggunakan konsep lama:

- Education
- Experience
- Technical Questionnaire

Seiring berkembangnya sistem production dan adanya berbagai improvement:

- encrypted KTP
- transcript upload
- portfolio upload
- github URL
- realtime dashboard
- richer applicant profile
- configurable scoring
- position-based recruitment

maka diperlukan redesign scoring system agar:

- lebih objektif
- lebih fleksibel
- lebih relevan terhadap kebutuhan HR
- lebih aman secara legal
- lebih mudah di-maintain

---

# Main Objective

Scoring system bertujuan untuk:

- membantu HR melakukan screening awal
- membantu ranking kandidat
- membantu filtering kandidat potensial
- mempercepat proses recruitment

Scoring system bukan:

- AI auto rejection
- psychological diagnosis
- personality analysis
- penentu mutlak diterima/tidaknya kandidat

Final hiring decision tetap berada pada HR.

---

# Important Change

## Questionnaire Removed From Final Scoring

Mulai redesign versi terbaru:

- questionnaire tidak dimasukkan ke final scoring
- questionnaire hanya digunakan sebagai:
  - assessment material
  - HR review material
  - interview reference
  - competency observation

Hal ini dilakukan karena:

- jawaban questionnaire bersifat relatif
- behavioral answer tidak selalu objektif
- essay answer membutuhkan konteks manusia
- menghindari pseudo-psychology scoring

---

# New Scoring Architecture

## Final Scoring Dimensions

| Dimension               | Default Weight |
| ----------------------- | -------------- |
| Document Completeness   | 25%            |
| Education               | 25%            |
| Experience              | 35%            |
| Certificate & Portfolio | 15%            |

---

# Configurable Weight System

## Important Concept

Seluruh prosentase scoring:

- harus configurable
- tidak boleh hardcoded
- dapat diubah melalui menu:

```text
Settings → Scoring Config
```
