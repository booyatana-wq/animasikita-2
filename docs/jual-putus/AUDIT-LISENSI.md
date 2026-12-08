# Audit kepemilikan & lisensi: persiapan "jual putus" AnimasiKita 2.0

Status: draf untuk owner, 8 Desember 2026. Dasar audit: repo pada commit `6f4b05c` (main), dibandingkan dengan upstream Lemo-Opuscar pada `439b98a` (titik fork), dan `LICENSE` upstream.

> **Ini bukan nasihat hukum.** Dokumen ini memetakan fakta di repo dan apa yang tertulis di `LICENSE`. Keputusan final, terutama untuk kontrak jual putus, perlu dicek dengan LemoLab (lihat `EMAIL-LEMOLAB.md`) dan dengan konsultan hukum.

## Ringkasan

1. **Hambatan utama: docs upstream berlisensi CC BY-NC 4.0 (non-komersial).** Docs ini mencakup semua `*.md`: `AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `STYLE.md`/`DEMO.md` ke-99 gaya, dan README.
   - Aplikasi bergantung pada docs ini saat dipakai. Wizard **New Film** menyuruh agent membaca `AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md` dan `STYLE.md` (`app/electron/lib/brief.cjs`).
   - `LICENSE` upstream menyebut contoh "selling them, or putting them … into a product or service run for commercial advantage" sebagai pemakaian yang perlu **lisensi komersial** dari LemoLab.
2. **Kode upstream berlisensi MIT.** Kode ini boleh dipakai, diubah dan dijual. Syaratnya, pemberitahuan hak cipta dan teks MIT ikut. Namun hak ciptanya tetap milik LemoLab. Yang bisa "dijual putus" hanya hak atas bagian yang Anda tulis sendiri. Bagian MIT diteruskan ke pembeli dengan lisensi MIT, bukan dialihkan.
3. **Bagian milik Anda cukup besar dan jelas batasnya:** aplikasi `app/`, alat `tools/`, `core/tts/elevenlabs.py`, bagian baru di engine dua gaya pribadi, dan kode film. Rinciannya ada di tabel di bawah.
4. **Hal yang perlu dibereskan sebelum menjual:**
   - `docs/ref-doodle-cerita.jpg` (asalnya belum tercatat);
   - nama merek "KafeKita";
   - versi pertama film KafeKita yang memakai suara Edge TTS;
   - syarat layanan ElevenLabs dan Claude Code.

## Inventaris: siapa pemilik apa

| Bagian | Path | Pemilik hak cipta | Lisensi saat ini | Bisa dijual putus? |
|---|---|---|---|---|
| Aplikasi Render Studio | `app/` (electron, src, preview, e2e, test, scripts, build/icon.svg) | **Anda** (ditulis di repo ini: 49 file baru di `app/` sejak fork, dari 159 file baru di seluruh repo) | belum dinyatakan | **Ya.** Semuanya milik Anda. Dependensinya (Electron, React, Vite) MIT dan ikut dengan lisensinya. |
| Alat pipeline baru | `tools/narration_coverage.py`, `tools/with_el_key.sh` | **Anda** | belum dinyatakan | **Ya** |
| Mesin suara ElevenLabs | `core/tts/elevenlabs.py` | **Anda** | belum dinyatakan (letaknya di `core/`, folder upstream) | **Ya.** Sebaiknya ditandai sebagai milik Anda. |
| Engine KafeKita Flat | `styles/kafekita-flat/engine/` | **Campuran.** `anim.js` dan `post.js` identik dengan demo Tabletop App Flythrough (`styles/desktop-flythrough/demo/src/`). `camera.js`, `world.js`, `cards.js` dan `main.js` sebagian besar sama (39/45, 100/114, 53/65, 52/68 baris). `people.js` dan `voxel.js` baru. | MIT (bagian upstream) + milik Anda | Bagian baru: **ya**. Bagian upstream: diteruskan dengan MIT. |
| Engine Doodle Cerita | `styles/doodle-cerita/engine/` | **Campuran.** `anim.js` dan `post.js` identik dengan upstream. `camera.js`, `world.js` dan `main.js` diadaptasi dari engine KafeKita Flat. `people-doodle.js` dan `scenes.js` baru. | MIT + milik Anda | sama seperti di atas |
| `STYLE.md` / `DEMO.md` dua gaya pribadi | `styles/kafekita-flat/`, `styles/doodle-cerita/` | Teks sebagian besar baru (hanya 11 baris sama dengan `desktop-flythrough/STYLE.md`, kebanyakan judul bagian). Strukturnya mengikuti template `MY-STYLES.md`. | Menurut aturan 2 `LICENSE`, semua `*.md` di repo adalah CC BY-NC. Bagian yang Anda tulis sendiri tetap hak Anda. | **Perlu dikonfirmasi LemoLab**, karena berupa adaptasi template docs. |
| Docs yang Anda ubah | `DIRECTOR.md` (+16 baris), `TECHNIQUE.md` (+1), `core/README.md` (+2) | Docs LemoLab dengan tambahan Anda | CC BY-NC 4.0 | **Tidak**, tanpa lisensi komersial |
| Panduan AnimasiKita | `ANIMASIKITA.md` | **Anda** | belum dinyatakan (aturan 2 `LICENSE` menangkap semua `*.md`) | **Ya** untuk isi Anda. Sebaiknya dinyatakan eksplisit. |
| Kode film | `films/kafekita`, `films/kenapa-petani-miskin`, `films/kopi-kurang-sedap-v2` (`src/`, `audio/*.py`, `build.sh`) | Campuran. `anim.js` dan `post.js` identik dengan upstream, sisanya milik Anda. | MIT + milik Anda | Bagian Anda: **ya** |
| Film (MP4) yang Anda buat | `films/*/out/` (tidak di-commit) | **Anda** ("Films you make with the library are yours, commercial films included") | milik Anda | **Ya**, kecuali materi pihak ketiga di dalamnya (lihat risiko). |
| Library upstream | `core/`, `tools/` lain, `styleboard/`, `plugin/`, kode demo 99 gaya | LemoLab | MIT | Diteruskan dengan MIT, tidak dialihkan |
| Docs upstream | semua `*.md` upstream, `styles/*/demo/prompts/` | LemoLab | CC BY-NC 4.0 + izin tambahan untuk membuat film sendiri | **Tidak**, tanpa lisensi komersial |
| Film demo, poster, gambar `docs/` upstream | `styles/*/poster.jpg`, `docs/*.jpg` dll. | LemoLab (+ pihak ketiga) | CC BY 4.0 (kecuali 6 narasi TTS dan Clawd) | Boleh dipakai dengan kredit, tidak dialihkan |

Dependensi aplikasi yang ikut di installer: Electron (MIT; electron-builder menyertakan `LICENSE.electron.txt` dan `LICENSES.chromium.html`), React dan React DOM (MIT). three.js (MIT) dimuat dari repo saat preview. Alat build dan tes (Vite, Vitest, Playwright, electron-builder) tidak ikut dikirim.

## Risiko yang perlu dibereskan

| Risiko | Di mana | Tindakan |
|---|---|---|
| Docs CC BY-NC dipakai sebagai bagian dari produk yang dijual | `brief.cjs` menyuruh agent membaca `AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `STYLE.md` | Minta lisensi komersial (email terlampir), **atau** pakai Model 2 di bawah |
| Lisensi komersial mungkin tidak bisa dialihkan ke pembeli | Jual putus = pembeli menjadi pemilik | Tanyakan ke LemoLab apakah lisensi bisa dialihkan atau di-sublisensikan (pertanyaan 3 di email) |
| Gambar referensi tanpa asal tercatat | `docs/ref-doodle-cerita.jpg` (di-commit di `0992c33`) | Catat asalnya. Bila dari internet atau alat AI pihak ketiga, keluarkan dari paket jual. |
| Nama merek "KafeKita" | nama gaya `kafekita-flat`, film `kafekita`, `CREDITS`: "the product name given by the client" | Pastikan siapa pemilik nama itu. Bila milik klien, ganti nama gaya dan keluarkan film itu dari paket jual. |
| Suara Edge TTS di versi pertama film KafeKita | `films/kafekita/CREDITS`: `kafekita.mp4` memakai Microsoft id-ID-GadisNeural | Jangan pakai `kafekita.mp4` sebagai contoh jualan. Pakai `kafekita_el.mp4` (ElevenLabs). |
| Syarat ElevenLabs | suara semua film | Hak komersial atas audio bergantung pada paket langganan akun yang membuatnya. Pembeli memakai akunnya sendiri. Cantumkan di dokumen klien. |
| Claude Code CLI dengan langganan Pro | wizard dan agent | Pembeli memakai akun Claude-nya sendiri. Cek syarat layanan Anthropic yang berlaku sebelum menjual produk yang menjalankan CLI ini secara otomatis. |
| Hak cipta milik Anda belum dinyatakan | `app/`, `tools/` baru, `core/tts/elevenlabs.py`, `ANIMASIKITA.md` | Tambahkan pernyataan hak cipta dan lisensi untuk file Anda (mis. `NOTICE` atau entri `REUSE.toml`). Tanpa itu, aturan 2 dan 4 `LICENSE` upstream terbaca seolah menutup file Anda juga. |
| Font | `films/*/fonts/` (Manrope, DM Mono: OFL 1.1; ada di disk, tidak di-commit) | Boleh dibundel dengan perangkat lunak yang dijual, asal teks OFL ikut. Tidak boleh dijual sebagai font tersendiri. |

## Tiga model penjualan

1. **Dengan lisensi komersial LemoLab.** Produk dijual seperti sekarang (aplikasi, repo, docs), dengan lisensi yang menyebut versi library dan, idealnya, hak untuk mengalihkan atau men-sublisensikan ke pembeli. Paling sederhana bila LemoLab setuju.
2. **Tanpa docs LemoLab di paket.** Yang dijual hanya bagian milik Anda: `app/`, `tools/` baru, `core/tts/elevenlabs.py`, dua gaya pribadi (dengan kode MIT upstream beserta pemberitahuannya), dan panduan AnimasiKita yang ditulis ulang sendiri. Pembeli mengambil Lemo-Opuscar sendiri dari GitHub dan memakai docs-nya di bawah izin tambahan `LICENSE` ("to make your own films, commercial and client films included").
   - Perlu konfirmasi LemoLab bahwa model ini memang termasuk izin itu.
   - Perubahan Anda di `DIRECTOR.md`, `TECHNIQUE.md` dan `core/README.md` harus dikeluarkan atau ditulis ulang sebagai file Anda sendiri.
3. **Lisensi pakai, bukan jual putus.** Anda tetap pemilik dan menjual hak pakai kepada klien. Ini lebih dekat dengan izin tambahan untuk "client films" daripada pengalihan hak. Hal ini tetap perlu ditanyakan.

Rekomendasi: kirim email ke LemoLab dulu. Sambil menunggu, siapkan Model 2 sebagai cadangan.

## Langkah berikutnya (urut)

1. Owner mengirim `EMAIL-LEMOLAB.md` (alamat dari `LICENSE`: lemomo.studio@gmail.com).
2. Owner memastikan asal `docs/ref-doodle-cerita.jpg` dan pemilik nama "KafeKita".
3. Setelah ada jawaban: tambahkan `NOTICE` untuk file milik Anda, lalu susun paket jual (Model 1 atau 2).
4. Draf kontrak jual putus dan EULA disusun konsultan hukum berdasarkan tabel inventaris di atas.
