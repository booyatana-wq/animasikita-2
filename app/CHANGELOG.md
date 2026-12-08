# AnimasiKita Studio: catatan versi

## 0.2.0 (8 Desember 2026)

- **Preview real-time:**
  - Halaman film tampil di panel detail.
  - Slider waktu, kamera (zoom, azimut, elevasi) dan cahaya (matahari, langit, warna).
  - Perubahan kamera dan cahaya dirender dalam ±43 ms, tanpa memuat ulang halaman.
  - Nilai disimpan ke `films/<id>/studio/scene.json`; render final membaca file yang sama.
- **Aset Library:** tab **Aset** di sidebar.
  - Thumbnail props, orang dan dunia dari gaya KafeKita Flat dan Doodle Cerita, dengan filter gaya dan kategori.
  - Klik aset untuk memasukkannya ke film. Aset bisa digeser, diputar, diskalakan dan dihapus.
- **Settings → Tentang:** versi aplikasi, versi Electron, dan kredit lisensi.
- **Siap untuk code signing:**
  - Hook `scripts/sign.cjs` dipilih lewat env (`SIGN_MODE` = `store` atau `command`).
  - `npm run sign:verify` memeriksa tanda tangan.
  - Installer 0.2.0 sendiri **belum ditandatangani**, karena sertifikatnya belum ada.
- Pipeline (di repo, bukan di aplikasi):
  - suara ElevenLabs otomatis dengan suara cadangan;
  - cek sinkron suara terhadap adegan di `narration_coverage.py`.
- Perbaikan: laporan film lama tidak lagi muncul di film yang sedang dipilih.

## 0.1.0 (8 Desember 2026)

- Installer Windows (NSIS per pengguna) dan exe portable; layar setup pertama kali (folder repo, pemeriksaan alat).
- Daftar film, **Run build** dengan log langsung, badge coverage, ffprobe, loudness, **Open MP4**.
- Wizard **New Film**:
  - agent Claude Code memakai langganan Pro, bukan API key berbayar;
  - **Buatkan 3 topik**;
  - pilihan Model dan Tujuan konten (Marketing, Edukasi, Storytelling);
  - agent yang terhenti bisa dilanjutkan.
- Kunci ElevenLabs hanya dibaca dari env dan hanya diteruskan ke proses build. Kunci tidak pernah tampil di jendela, tidak disimpan ke file dan tidak masuk log.
