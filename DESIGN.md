# DESIGN.md — ingpo-cpns

Arah desain untuk semua pekerjaan UI. Diterapkan di `src/app/globals.css`.

## Arah

Alat pencari formasi CPNS untuk lulusan baru, **mobile first** (mayoritas pengguna memakai ponsel).
Bahasa visual "showroom" full-bleed (referensi gaya tesla.com, komposisi saja, tanpa aset):
angka kursi raksasa menggantikan foto produk.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Identitas

- **Motif:** angka tabular raksasa + kata "kursi" (hero, panel instansi, baris hasil).
- **Huruf:** Plus Jakarta Sans (400–700), dibuat studio Jakarta untuk identitas kota, punya angka tabular.
- **Palet:** netral + satu aksen teal (warisan situs awal). Aksen hanya di tombol utama, status aktif, tautan penting.

| Token | Terang | Gelap |
|---|---|---|
| `--bg` | #ffffff | #101114 |
| `--surface` (section `.alt`) | #f4f4f4 | #1b1d22 |
| `--ink` | #171a20 | #eeeeee |
| `--muted` | #5c5e62 (6,50:1) | #a2a5ab (7,65:1) |
| `--accent` | #0f766e (putih di atasnya 5,47:1) | #2dd4bf |
| `--danger` | #b42318 (6,57:1) | #ffa198 |
| `--panel` (pita gelap) | #171a20 | #1f2228 |

Semua pasangan teks diukur ≥ 4,5:1 (WCAG AA) dengan `.claude/skills/antislop-human/contrast-check.py`.

## Aturan tata letak

- Section bergantian latar: putih, abu (`.alt`), panel tinta. Judul halaman boleh menyatu dengan section pertamanya.
- Satu radius kontrol: 4px. Tanpa bayangan kecuali daftar combobox (melayang di atas konten).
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
