# antiCPNS

Cari formasi CPNS & PPPK berdasarkan jurusan, instansi, lokasi, dan umur. Data dari SSCASN BKN, diperbarui otomatis.

## Dev lokal

```bash
cp .env.example .env            # isi POSTGRES_PASSWORD, DATABASE_URL, CRON_SECRET
docker compose up -d db         # Postgres di 127.0.0.1:5432 (via compose.override.yml)
pnpm install
pnpm dev                        # migrasi DB jalan otomatis saat server start

# isi data dari SSCASN
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/internal/scrape
```

| Perintah | Fungsi |
|---|---|
| `pnpm test` | Test parser dengan fixture asli SSCASN (`node --test`) |
| `pnpm lint` | ESLint |
| `pnpm db:generate` | Buat file migrasi baru setelah mengubah `src/db/schema.ts` |

## Struktur

```
src/app/                      halaman: / formasi formasi/[id] instansi jadwal skd tentang kontak
src/app/globals.css           sistem desain mobile first (arah & alasan: DESIGN.md)
src/components/               header, footer, combobox, filter, cek kecocokan, kalkulator SKD, formulir
src/lib/data.ts               semua query DB (hanya CPNS aktif), di-cache ("use cache") + tag "formasi"
src/lib/cpns.ts               jadwal CASN 2026 & aturan SKD (KepmenPANRB 674/2026), dites
src/scraper/normalize.ts      validasi (zod) + normalisasi response SSCASN, dites
src/scraper/run.ts            fetch → validasi → pengaman 50% → upsert → nonaktifkan yang hilang
src/app/api/internal/scrape   endpoint scraper (Bearer CRON_SECRET, diblokir Caddy dari internet)
src/instrumentation*.ts       migrasi otomatis saat server start
ops/                          script cron scraper + backup untuk VPS
```

Dashboard admin ada di `/admin` dengan menu: Dashboard (grafik pengunjung, KPI, daftar teratas), Pengunjung,
Instansi, Klik, Pesan, serta Data dan scraper (kesehatan scraper, riwayat, tombol scrape manual).
Analitik bersifat pihak pertama: `src/components/analytics.tsx` mengirim tampilan halaman & klik ke `POST /api/track`,
disimpan di tabel `events` tanpa cookie dan tanpa IP (id pengunjung = hash harian). Do Not Track dihormati.
Hanya satu akun, dari env `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` (min. 32 karakter,
`openssl rand -hex 32`). Sesi berupa cookie httpOnly bertanda tangan HMAC selama 12 jam; login gagal
dibatasi 5 kali per 15 menit per IP. Tanpa ketiga variabel itu, dashboard nonaktif.
Tes E2E admin butuh env itu dimuat (`set -a; . ./.env; set +a; pnpm e2e`); tes tombol scrape manual
memanggil SSCASN sungguhan sehingga hanya jalan dengan `E2E_SCRAPE=1`.

Pesan dari formulir kontak disimpan di tabel `messages` dan dibaca di dashboard `/admin` bagian Pesan masuk
(balas lewat email, tandai selesai). Dilindungi kolom jebakan bot dan batas 5 pesan per 10 menit per IP.
Formulir langganan belum punya backend karena butuh penyedia email untuk konfirmasi; tanpa
`NEXT_PUBLIC_SUBSCRIBE_ENDPOINT` formulir itu menyatakan terus terang bahwa data belum disimpan.
Jangan jalankan `pnpm e2e` ke server produksi: tesnya mengirim pesan kontak sungguhan.

## Setup VPS (sekali)

1. Ubuntu LTS, user non-root dengan SSH key, `ufw allow 22,80,443/tcp`, install Docker + compose plugin.
2. `sudo mkdir -p /opt/ingpo-cpns /opt/backup && sudo chown $USER /opt/ingpo-cpns /opt/backup`
3. Buat `/opt/ingpo-cpns/.env` dari `.env.example` (password kuat, `CRON_SECRET=$(openssl rand -hex 32)`,
   `SITE_DOMAIN`, `NEXT_PUBLIC_SITE_URL`, `APP_IMAGE=ghcr.io/<owner>/ingpo-cpns:latest`). `DATABASE_URL` tidak perlu.
4. DNS A record domain (dan `www`) → IP VPS.
5. Jika package GHCR private: `echo <PAT read:packages> | docker login ghcr.io -u <user> --password-stdin`.
6. Di GitHub repo → Settings:
   - Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (private key khusus deploy)
   - Variables: `SITE_URL` (mis. `https://ingpo-cpns.id`)
7. Push ke `main` → Actions build image → GHCR → deploy ke VPS.
8. Crontab di VPS (`crontab -e`):
   ```
   */30 * * * * /opt/ingpo-cpns/ops/scrape.sh >> /opt/ingpo-cpns/scrape.log 2>&1
   0 3 * * *    /opt/ingpo-cpns/ops/backup.sh >> /opt/ingpo-cpns/backup.log 2>&1
   ```
9. Jalankan `ops/scrape.sh` sekali manual untuk isi data awal.

**Rollback:** `cd /opt/ingpo-cpns && APP_IMAGE=ghcr.io/<owner>/ingpo-cpns:<sha-lama> docker compose up -d app`

**Cek kesehatan scraper:**
`docker compose exec db psql -U ingpo -c "select id,status,fetched,inserted,deactivated,error,finished_at from scrape_runs order by id desc limit 5"`
