# AnimasiKita Studio: panduan instalasi (untuk klien)

AnimasiKita Studio membuat film penjelas dan promosi pendek (vertikal 1080×1920) dalam bahasa Indonesia. Anda memberi topik, lalu agent menulis naskah dan menyiapkan film. Studio membuat suara, musik dan gambarnya, lalu memeriksa hasilnya: cakupan narasi, keterbacaan dan loudness.

Versi dokumen ini: aplikasi **0.2.0**. Lihat versi yang terpasang di **Settings → Tentang**.

## 1. Yang dibutuhkan

| Kebutuhan | Keterangan |
|---|---|
| Windows 10/11 64-bit | GPU apa saja yang mendukung WebGL 2. RAM 16 GB disarankan. |
| Folder repo AnimasiKita | Diberikan bersama aplikasi (atau lewat `git clone`). Berisi pipeline, gaya dan film. Contoh: `C:\Project\AnimasiKita-2.0` |
| Git for Windows (Git Bash) | Untuk menjalankan `build.sh`. https://git-scm.com |
| Node.js 20+ | Untuk render. https://nodejs.org |
| ffmpeg | Untuk menggabung gambar dan suara. Harus ada di PATH. |
| Python + `.venv` di repo | Untuk musik, cek suara dan coverage. Di Git Bash, jalankan sekali dari folder repo: `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps` |
| Claude Code CLI dengan akun Claude **Anda sendiri** | Untuk wizard **New Film**. Pasang: `npm i -g @anthropic-ai/claude-code`, lalu login sekali: `claude auth login` |
| Akun ElevenLabs **Anda sendiri** (opsional) | Untuk suara narasi. Hak komersial atas audio mengikuti paket langganan akun Anda. Tanpa akun ini, film tetap bisa dibuat dengan suara cadangan. |

## 2. Memasang aplikasi

1. Jalankan `AnimasiKita-Studio-Setup-0.2.0-x64.exe`. Instalasinya per pengguna, tanpa hak admin.
2. Bila muncul **"Windows protected your PC"**, pilih **More info → Run anyway**. Ini muncul selama installer belum ditandatangani dengan sertifikat.
3. Pilih folder instalasi (default `%LOCALAPPDATA%\Programs\AnimasiKita Studio\`). Shortcut dibuat di Desktop dan Start Menu.

Tanpa instalasi: `AnimasiKita-Studio-0.2.0-portable-x64.exe` bisa langsung dijalankan.

## 3. Pertama kali dibuka

1. Layar **Selamat datang** meminta folder repo. Pilih folder repo AnimasiKita, lalu klik **Cek**.
2. Tabel pemeriksaan menampilkan Claude Code CLI dan status login-nya, kunci ElevenLabs (hanya ada/tidak ada), Git Bash, Node.js, ffmpeg dan `.venv`. Hanya folder repo yang wajib; yang lain bisa dilengkapi kemudian.
3. Klik **Simpan & mulai**.

## 4. Kunci ElevenLabs

Kunci **tidak pernah** dimasukkan ke aplikasi. Simpan sebagai variabel lingkungan pengguna Windows:

```powershell
[Environment]::SetEnvironmentVariable('ELEVENLABS_API_KEY', '<kunci Anda>', 'User')
```

Tutup lalu buka lagi aplikasinya. **Settings** akan menampilkan "ada". Aplikasi hanya meneruskan kunci ke proses build: kunci tidak ditampilkan, tidak disimpan ke file dan tidak masuk log.

## 5. Membuat film

1. **New Film**: isi judul dan pilih gaya serta tujuan (Marketing / Edukasi / Storytelling). **Buatkan 3 topik** memberi tiga usulan, lalu klik **Create**. Agent menulis naskah dan menyiapkan film; log tampil langsung.
2. Pilih film di daftar, lalu klik **Run build**. **Draft** lebih cepat, **Final** lebih halus.
3. **Preview** di detail film menampilkan frame film dan slider kamera dan cahaya. Tab **Aset** di sidebar berisi pustaka props, orang dan dunia. Klik aset untuk memasukkannya ke film.
4. Sesudah build: badge coverage, loudness, tombol **Open MP4** dan **Open folder**.

## 6. Pembaruan dan uninstall

- Pasang installer versi baru di atas versi lama. Pengaturan tetap tersimpan di `%APPDATA%\animasikita-render-studio\settings.json`.
- Uninstall lewat Windows **Settings → Apps → AnimasiKita Studio**. File `settings.json` tidak ikut terhapus. Hapus manual bila perlu.

Bila ada masalah, lihat `TROUBLESHOOTING.md`.

## Lisensi dan kredit

- Pipeline film dibangun di atas **Lemo-Opuscar oleh Lemomo (LemoLab)**, https://github.com/lemomo-ai/lemo-opuscar. Kodenya MIT dan docs-nya CC BY-NC 4.0; teks lengkapnya ada di `LICENSE` di folder repo.
- Film yang Anda buat adalah milik Anda. Materi pihak ketiga di dalamnya (font, sampel musik, suara) mengikuti lisensinya masing-masing, seperti tercatat di `CREDITS` setiap film.
- Aplikasi memakai Electron, React dan three.js (MIT). Teks lisensinya ada di folder instalasi.
