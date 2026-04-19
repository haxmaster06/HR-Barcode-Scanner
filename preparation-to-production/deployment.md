# Dokumen Strategi Deployment - Fase Staging

Dokumen ini mendefinisikan infrastruktur dan prosedur deployment untuk platform **HR Barcode Scanner** pada lingkungan Staging.

## 1. Informasi Infrastruktur

- **IP Public**: 36.92.42.135 (Cloudflare Proxied)
- **IP Server (Internal)**: 10.10.10.201
- **Sistem Operasi**: Linux Ubuntu 22.04 LTS
- **Domain Utama**: `hbm-careers.site`
- **Arsitektur**: Docker Containerization
- **Gateway**: Apache2 Reverse Proxy (Port 80/443)

## 2. Arsitektur Docker (Containerization)

Sistem akan dijalankan dalam satu pintu (Gateway) menggunakan Docker Compose dengan layanan berikut:

- **Service Frontend**: Next.js (Node.js 20) ➔ Internal Port: 3000
- **Service Backend**: Laravel (PHP 8.3-FPM) ➔ Internal Port: 9000
- **Service Reverb**: Laravel Reverb (Websockets) ➔ Internal Port: 6001
- **Service Database**: MySQL 8.0 ➔ Internal Port: 3306

## 3. Konfigurasi Gateway (Apache2 Reverse Proxy)

Hanya satu pintu masuk yang digunakan dari Cloudflare ke server menggunakan modul `mod_proxy`.

### Strategi Akses (IP + Port Unik):
- **Frontend**: `http://36.92.42.135:9080` ➔ Langsung ke Container Frontend
- **API**: `http://36.92.42.135:9090` ➔ Langsung ke Container Backend
- **Websocket**: `ws://36.92.42.135:9091` ➔ Langsung ke Container Reverb

## 4. Rencana Langkah Deployment

1. **Persiapan Server**: Instalasi Docker, Docker Compose, dan Apache2 di Ubuntu.
2. **Dockerization**: Pembuatan `Dockerfile` untuk Backend dan Frontend.
3. **Environment Setup**: Konfigurasi `.env` khusus staging.
4. **Apache VirtualHost**: Konfigurasi `ProxyPass` untuk mengarahkan trafik dari domain ke container.
5. **SSL Setup**: Full/Strict melalui Cloudflare (Flexible juga dimungkinkan lewat Apache).

---

_Status: Menunggu Persetujuan Rencana_
