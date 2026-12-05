# DESIGN.md — antiCPNS

Arah desain untuk semua pekerjaan UI. Diterapkan di `src/app/globals.css`.

## Arah

Alat pencari formasi CPNS untuk lulusan baru, **mobile first** (mayoritas pengguna memakai ponsel).
Bahasa visual "showroom" full-bleed (referensi gaya tesla.com, komposisi saja, tanpa aset):
angka kursi raksasa menggantikan foto produk.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Identitas

- **Motif:** warna biru laut khas portal SSCASN BKN (`#1270a0` / `#269dd8`), garis aksen biru langit di bawah judul utama, dan angka tabular raksasa untuk kuota serta rasio persaingan.
- **Huruf:** Poppins (400 sampai 700), selaras dengan portal SSCASN, dengan `tabular-nums` untuk keterbacaan angka.
- **Palet:** biru laut SSCASN + biru langit untuk penanda aktif + rose `#be124b` untuk peringatan/sangat ketat + netral slate dingin.

| Token | Terang | Gelap |
|---|---|---|
| `--bg` | #ffffff | #081521 |
| `--surface` (section `.alt`) | #f1f6fa | #0f2233 |
| `--ink` | #0f2537 | #eef5fb |
| `--muted` | #4a6075 (6,52:1) | #9eb4c8 (8,61:1) |
| `--accent` | #1270a0 (putih di atasnya 5,45:1) | #5bc0f0 |
| `--accent-bright` | #269dd8 | #38a8df |
| `--danger` | #be124b (6,22:1) | #ff82ab |
| `--panel` (pita gelap & footer) | #0a314d | #0d263d |

Semua pasangan teks diukur >= 4,5:1 (WCAG AA) dengan `.claude/skills/antislop-human/contrast-check.py`.

## Aturan tata letak

- Section bergantian latar: hero biru SSCASN, permukaan `#f1f6fa` (`.alt`), panel navy `#0a314d`, putih. Judul halaman boleh menyatu dengan section pertamanya.
- Dua tingkat radius konsisten: `8px` untuk tombol/input/kontrol, `12px` untuk kartu/panel. Bayangan hanya pada kartu pencarian hero dan combobox melayang.
- Tanpa titik tengah (·) sebagai pemisah dan tanpa em dash; pisahkan dengan baris, jarak, atau kata.
- Tanpa keterangan dalam kurung di teks antarmuka; tulis sebagai kalimat (misalnya "8,6% dari 154.052 kursi", "Nama" + placeholder "Boleh dikosongkan"). Teks resmi SSCASN (persyaratan dokumen, nama instansi dan jabatan) tidak diubah karena kurungnya memuat syarat penting.
- Ponsel: baris hasil ringkas (judul maks. 2 baris, satu baris instansi, gaji dan usia), lokasi lengkap di halaman detail.
- Hanya CPNS (tanpa PPPK). Semua angka dari data SSCASN atau sumber resmi yang dicantumkan.
- Target sentuh ≥ 44px; input ≥ 16px (mencegah zoom otomatis iOS).
- Gerak: muncul saat digulir hanya untuk elemen di bawah layar; mati bila pengguna memilih kurangi gerak.

## Alasan keputusan utama

- **Halaman per tugas pelamar:** Beranda (mulai cepat), Cari formasi (menyaring), Detail (memutuskan), Instansi (membandingkan), Jadwal (merencanakan), SKD (berlatih), Kontak.
- **Filter di URL:** pencarian bisa dibagikan; tombol kembali dari detail memulihkan hasil yang sama.
- **Cek kecocokan di detail:** pertanyaan utama pelamar di halaman detail adalah "apakah saya memenuhi syarat".
- **Kalkulator SKD:** mengubah ambang batas abstrak menjadi jawaban personal (lolos atau kurang berapa poin).
- **Tema terang bawaan:** pengguna banyak membaca di siang hari di ponsel; tema gelap lewat tombol.
