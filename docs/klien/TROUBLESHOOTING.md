# AnimasiKita Studio: mengatasi masalah

Pesan di tabel ini muncul persis seperti di aplikasi.

## Instalasi dan pertama kali dibuka

| Gejala / pesan | Penyebab | Solusi |
|---|---|---|
| "Windows protected your PC" | Installer belum ditandatangani sertifikat | **More info → Run anyway** |
| "Bukan folder repo AnimasiKita (butuh …)" | Folder yang dipilih bukan repo, atau repo tidak lengkap | Pilih folder yang berisi `core/render/video.mjs`, `styles/` dan `tools/with_el_key.sh` |
| Layar setup muncul lagi setiap kali dibuka | Folder repo dipindah atau dihapus | Pilih folder baru. Pengaturan lain tetap tersimpan. |
| Aplikasi tidak bisa dipasang di folder perusahaan | Kebijakan IT memblokir exe tanpa tanda tangan | Pakai versi portable, atau minta IT mengizinkan installer |

## Settings dan alat

| Gejala / pesan | Penyebab | Solusi |
|---|---|---|
| "Git Bash not found: set its path in Settings" | Git for Windows belum terpasang, atau terpasang di lokasi lain | Pasang Git for Windows, atau isi path `bash.exe` di **Settings** |
| "Claude Code CLI tidak ditemukan: isi path-nya di Settings" | CLI belum terpasang | `npm i -g @anthropic-ai/claude-code`, lalu buka ulang aplikasi. Bila masih gagal, isi path `claude` di **Settings**. |
| "CLI belum login dengan langganan Pro" | CLI belum login, atau login dengan API key | Di terminal: `claude auth login` dengan akun langganan Claude. Cek dengan `claude auth status`. Login dengan API key sengaja ditolak, supaya tidak ada tagihan API. |
| Kunci ElevenLabs "tidak ada" padahal sudah diisi | Aplikasi dibuka sebelum variabel lingkungan disimpan | Tutup semua jendela aplikasi, lalu buka lagi |

## Membuat film (wizard)

| Gejala / pesan | Penyebab | Solusi |
|---|---|---|
| "Isi judul dulu (2–120 karakter)." | Judul kosong atau terlalu panjang | Isi judul |
| "Batas waktu N dtk tercapai." | Model terlalu lama menjawab | **Coba lagi**. Untuk agent, naikkan **Batas waktu** di Settings. |
| "Model hanya memberi 2 opsi (diminta 3)." / "Jawaban model tidak berisi opsi topik yang bisa dibaca." | Jawaban model tidak lengkap | **Coba lagi** |
| Agent berhenti dengan pesan batas kuota | Kuota langganan Claude habis untuk sementara | Tunggu kuota pulih, lalu klik **Lanjutkan agent**. Pekerjaan sebelumnya tidak hilang. |

## Build dan hasil

| Gejala | Penyebab | Solusi |
|---|---|---|
| Badge coverage **FAIL** atau **WARN** | Narasi terlalu tipis dibanding durasi film, atau suara tidak pas dengan adegannya | Perbaikannya di naskah: buka film lewat agent, minta naskah dipadatkan atau ditambah, lalu build ulang |
| Build gagal di cek ASR (Whisper salah dengar) | Kata asing, singkatan atau angka sulit diucapkan | Tulis ulang kata itu sesuai cara mengucapkannya, lalu build ulang |
| Build gagal karena ada baris suara yang belum di-cache dan kunci tidak tersedia | ElevenLabs tidak bisa dipanggil | Isi kunci ElevenLabs (lihat panduan instalasi). Tanpa kunci, build memakai suara cadangan bila tersedia. |
| **Run build** tidak bisa diklik | Build lain untuk film ini masih berjalan | Tunggu, atau klik **Stop** |
| Preview kosong atau berputar terus | Film belum mendukung preview, atau GPU tidak mendukung WebGL 2 | Preview tersedia untuk film bergaya KafeKita Flat dan Doodle Cerita. Perbarui driver GPU. |
| Thumbnail Aset Library tidak muncul | Render thumbnail pertama sedang berjalan (bisa 1–2 menit) | Tunggu. Sesudah itu thumbnail disimpan dan langsung tampil. |
| Perubahan slider preview tidak tersimpan | Film sedang di-build | Simpan ditolak selama build. Ubah lagi sesudah build selesai. |

## Data pendukung bila meminta bantuan

Kirim hal-hal berikut:

- versi aplikasi (**Settings → Tentang**);
- tangkapan layar pesan;
- log build: salin dari panel log.

Log tidak pernah berisi kunci. **Jangan** mengirim kunci ElevenLabs atau isi `settings.json` yang Anda ubah sendiri.
