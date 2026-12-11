# AnimasiKita 2.0

Fork dari [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) (remote `upstream`). Perubahan fork ini:

- `core/tts/elevenlabs.py`: suara ElevenLabs, sebagai opsi tambahan di samping Kokoro (`tts.py`) dan edge-tts (`tts_zh.py`). Antarmuka dan hasilnya sama: `lines.json` → `<id>.wav` (24 kHz mono, hening di awal/akhir dipotong) + `dur.json`, jadi `asr_check.py` dan mixer setiap film membacanya tanpa perubahan.
- `.gitignore`: `.env`, `.env.*`, `*.key` (kunci API tidak pernah masuk repo).
- `core/README.md`, `TECHNIQUE.md`: satu baris tentang adapter baru.
- `DIRECTOR.md` §4 "Narration density & duration" dan satu butir di §11, serta `tools/narration_coverage.py`: aturan narasi per durasi film (di bawah).
- `styles/kafekita-flat/`: style pribadi **KafeKita Flat** (di bawah), turunan Tabletop App Flythrough untuk pemakaian sendiri.

## Narasi & durasi

Seberapa banyak film diisi suara narator bergantung pada panjang film (DIRECTOR.md §4). Coverage adalah waktu ada narasi (gabungan rentang `t0`–`t1` setiap kalimat) dibagi durasi film.

| Tier | Durasi | Adegan | Coverage minimal | Jeda |
|---|---|---|---|---|
| T1 | ≤ 60 dtk | setiap adegan punya ≥ 1 kalimat narasi, tanpa adegan visual saja | 85 % | jeda tanpa narasi ≤ 1,5 dtk |
| T2 | 61–120 dtk | semua adegan dinarasikan, kecuali paling banyak satu adegan jeda ≤ 3 dtk | 75 % | |
| T3 | > 120 dtk | adegan visual saja boleh untuk tempo | 60 % | total hening ≤ 25 % |

Rencanakan panjang naskah di treatment, sebelum render: kira-kira 15 karakter per detik (terukur: bahasa Indonesia, Genesius kecepatan 1.1; ukur ulang sekali setiap suara atau kecepatan berganti, pemeriksa mencetak karakter/detik yang terucap). Film T1 40 detik butuh sekitar 34 detik ucapan, kira-kira 520 karakter. Pengecualian: `STYLE.md` yang menyatakan `narration: sparse` atau `silent`, hanya bila keheningan memang inti gayanya. Untuk film seperti itu, atur ambangnya dengan `NARR_MIN`.

Pemeriksa (Python standar saja, tanpa paket tambahan):

```sh
.venv/Scripts/python.exe tools/narration_coverage.py films/<nama> vo_el    # folder suara, bawaan vo
```

Pemeriksa membaca `<folder suara>/timeline.json`. Durasi film diambil dari `--dur`, lalu `out/events.json`, lalu `out/mix*.wav` terbaru, lalu `dur` di `timeline.json`. Hasil yang dicetak: durasi film, detik narasi, coverage, tier dan ambangnya, jeda terpanjang, lalu PASS atau WARN. Status PASS/WARN hanya ditentukan oleh coverage.

- Bawaan: selalu keluar dengan kode 0; WARN hanya dicetak ke log.
- `NARR_STRICT=1`: keluar dengan kode 1 (FAIL) bila coverage di bawah ambang, atau bila coverage tidak bisa diukur.
- `NARR_MIN=70` (atau `0.7`): ambang pengganti ambang tier.

`build.sh` KafeKita menjalankan pemeriksa ini setelah mix, sebelum render video. Contoh: `NARR_STRICT=1 TTS=elevenlabs sh films/kafekita/build.sh` berhenti di situ bila narasinya terlalu tipis.

**Durasi dari WAV dan sinkron suara–gambar.**
- Panjang tiap kalimat diambil dari WAV-nya sendiri (`<folder suara>/<id>.wav`), bukan dari `t1 − t0` di timeline. Timeline yang tidak cocok lagi dengan WAV dilaporkan sebagai `stale timeline`.
- Setiap kalimat dibandingkan dengan **slot visual**-nya: `slot` di `timeline.json`. Di KafeKita, `audio/vo_timeline.py` menulisnya dari anchor adegan (`src/shots.js`): dari anchor kalimat itu sampai anchor kalimat berikutnya. Film tanpa `slot` memakai awal kalimat sampai awal kalimat berikutnya.
- `delta = suara − slot`:
  - `delta > +1,5 dtk` → **ERROR**: suara melewati gambarnya. Build berhenti (exit 1).
  - `delta < −1,5 dtk` → **WARN**: gambar masih berjalan lama sesudah kalimatnya habis.
- Pengaturan:
  - `SYNC_MAX=1.5` mengubah batasnya.
  - `SYNC_STRICT=1` membuat WARN juga menghentikan build.
  - `SYNC_STRICT=0` hanya melapor, tanpa menghentikan build.
- Render Studio selalu membacanya tanpa strict.

**VO otomatis (KafeKita, `TTS=elevenlabs`).** `build.sh` menjalankan `audio/vo.py`:
- Membaca dan memeriksa `vo/lines.json`.
- Mengecek `ELEVENLABS_API_KEY`: ada atau tidak, dan formatnya. Nilainya tidak pernah dicetak.
- Memanggil `core/tts/elevenlabs.py` ke `vo_el/`. Kalimat yang sudah ada di `vo_el/.cache` tidak butuh kunci dan tidak memakai kredit.
- Mengekspor setiap kalimat ke `audio/vo/<id>.wav` (48 kHz, PCM 16-bit, mono) beserta `vo_status.json`.

Bila tidak ada kunci dan ada kalimat yang belum ter-cache, atau layanan ElevenLabs tidak terjangkau, `vo.py` membuat **suara dummy**:
- Hening sepanjang perkiraan durasi, memakai karakter/detik terukur dari `vo_el/dur.json`.
- Disimpan di `vo_dummy/`. Build tetap jalan dan menulis `kafekita_el_dummy.mp4`, tanpa ASR dan tanpa poster, sehingga film asli tidak pernah tertimpa.
- `VO_FALLBACK=off` mengembalikan perilaku lama: build berhenti.
- Kunci yang ditolak, voice yang tidak dikenal atau setting yang salah selalu menghentikan build.

## Style pribadi: KafeKita Flat

**KafeKita Flat** adalah turunan pribadi dari style library *Tabletop App Flythrough* (`styles/desktop-flythrough`), **untuk pemakaian sendiri** di fork ini. Style ini bukan bagian dari galeri library dan tidak dikirim ke upstream.

- **Look:** figur manusia flat-vector (outline tinta `#1c1612`, palet hangat, ekspresi wajah dan tangan yang meraih) berdiri di dunia tabletop 3D, dengan props RoundedBox/voxel di atas alas kertas bertitik di meja kayu, satu take dengan rig kamera, DOF/bloom ringan, dan subtitle ber-plate.
- **Aturan inti:** penyebab dan langkah resep harus berupa benda atau aksi di meja, bukan halaman tipografi abstrak.
- **Narasi:** tier T1 dengan suara Genesius (ElevenLabs) kecepatan 1.1.
- **Default rekomendasi untuk film marketing:** penjelasan produk, alur layanan, how-to dan promosi untuk usaha kecil (kafe, toko, aplikasi) mulai dari style ini, kecuali brief meminta lain.

| File | Isi |
|---|---|
| `styles/kafekita-flat/STYLE.md` | invarian style (11 bagian seperti `STYLE.md` library) |
| `styles/kafekita-flat/engine/` | salinan reusable: `people.js`, `world.js`, `post.js`, `camera.js`, `anim.js`, `captions.js`, plus `cards.js` (dibutuhkan `world.js`), `voxel.js` (props saja), `main.js`, `index.html`; lihat `engine/README.md` |
| `styles/kafekita-flat/DEMO.md` | demo rujukan: `films/kafekita` dan `films/kopi-kurang-sedap-v2` |
| `styles/kafekita-flat/my-style.json` | metadata (slug, turunan dari, suara, tier, demo) |

Cara pakai:

1. Salin `engine/*.js` ke `films/<nama>/src/` dan `engine/index.html` ke `films/<nama>/`.
2. Tulis sendiri `film.js`, `shots.js`, `props.js`, naskah, timeline, audio dan `build.sh`. Polanya ada di `films/kopi-kurang-sedap-v2/build.sh`.
3. Treatment tetap ditulis dulu, sebelum membuka demo (AGENTS.md).

Catatan:

- **Tidak masuk galeri:** metadata sengaja bernama `my-style.json`, bukan `style.json`. `styleboard/build.py` membaca setiap `styles/*/style.json` untuk galeri, `styles/README.md` dan daftar 99 style, jadi style ini tidak ikut ke sana.
- **Hitungan rilis plugin:** `tools/directory.py` (rilis plugin upstream) menghitung semua `STYLE.md`, jadi di fork ini hitungannya bertambah satu. Fork ini tidak merilis plugin, jadi hal itu tidak berpengaruh.
- **Lisensi:** `STYLE.md` ini meniru struktur `STYLE.md` upstream (CC BY-NC 4.0). Untuk film sendiri tidak masalah. Untuk dijual atau dipakai sebagai layanan berlaku catatan lisensi di bawah.

## Style pribadi kedua: Doodle Cerita

**Doodle Cerita** adalah style pribadi kedua di fork ini, **untuk edukasi, storytelling dan hiburan** (penjelasan topik sosial/ekonomi, informasi publik, fabel). **KafeKita Flat tetap default untuk film marketing.** Engine-nya tumbuh dari engine KafeKita Flat (post, helper gerak, rig), tetapi tokoh, set desa, kamera potong dan subtitle karaokenya baru.

- **Look:** tokoh doodle berkepala bola krem dengan garis tepi tinta, mata berpupil, alis dan mulut berupa garis, kemeja batik kawung/polos/garis, tangan dan kaki lidi hitam; set desa 3D (warung papan beratap seng, sawah, jalan kampung, rumah, gudang koperasi); palet earthy dengan langit biru.
- **Aturan inti (anti-abstrak):** sebab dan langkah berupa benda atau aksi di desa (papan harga yang berganti, karung yang berpindah tangan, uang yang diambil biaya), bukan tipografi melayang atau diagram.
- **Kamera:** dipotong wide / medium / close, setiap potongan mengikuti waktu kata pada suara (`src/beats.js`). Medium penutup minimal 2,2 detik.
- **Subtitle:** karaoke, potongan maksimal 4 kata; kata yang sedang diucapkan ada di kotak kuning.
- **Narasi:** tier T1, Genesius (ElevenLabs) kecepatan 1.1. **ASR wajib model `medium`** untuk Bahasa Indonesia (`asr_check.py --lang id --model medium`), harus 0 mismatch.

| File | Isi |
|---|---|
| `styles/doodle-cerita/STYLE.md` | invarian style (11 bagian) |
| `styles/doodle-cerita/engine/` | salinan reusable dari film demo: `people-doodle.js`, `scenes.js`, `world.js`, `camera.js` (cut), `captions.js` (karaoke + plate), `post.js`, `anim.js`, `cards.js`, `main.js`, `index.html`; lihat `engine/README.md` |
| `styles/doodle-cerita/DEMO.md` | demo rujukan: `films/kenapa-petani-miskin` |
| `styles/doodle-cerita/my-style.json` | metadata (slug, turunan dari, suara, tier, model ASR, demo) |

Cara pakai:

1. Salin `engine/*.js` ke `films/<nama>/src/` dan `engine/index.html` ke `films/<nama>/`.
2. Tulis sendiri `beats.js`, `film.js`, `shots.js`, naskah, timeline, audio dan `build.sh`. Polanya ada di `films/kenapa-petani-miskin/build.sh`.
3. Treatment tetap ditulis dulu, sebelum membuka demo (AGENTS.md).

Catatan *Tidak masuk galeri*, *Hitungan rilis plugin* dan *Lisensi* di bagian KafeKita Flat berlaku sama untuk style ini (metadata juga bernama `my-style.json`). Wizard Render Studio menampilkannya di grup "Style saya"; default wizard tetap `kafekita-flat`.

## Struktur

```
AnimasiKita-2.0/
  core/ tools/ styles/ plugin/ styleboard/ docs/   dari upstream (core/tts/elevenlabs.py ditambahkan)
  films/<nama>/       film Anda (diabaikan git, seperti di upstream)
  .venv/ node_modules/ core/tts/*.onnx core/audio/instruments/   dependensi lokal (diabaikan git)
  app/                Render Studio: UI desktop untuk produksi (package.json sendiri)
```

Sinkron dengan upstream: `git fetch upstream` lalu `git merge upstream/main` (atau rebase) di branch Anda. Tambahkan fork GitHub Anda sendiri sebagai `origin` bila sudah dibuat: `git remote add origin <url-fork-anda>`.

## Render Studio (`app/`)

Aplikasi desktop kecil (Electron + React, Windows) untuk langkah **produksi** film yang sudah ada: memilih film, menjalankan `build.sh`-nya, melihat log, lalu memeriksa hasilnya. `app/` punya `package.json` sendiri; dependensi root tidak disentuh.

```powershell
cd C:\Project\AnimasiKita-2.0\app
npm install          # sekali
npm run dev          # jendela + hot reload (Vite di http://localhost:5199)
npm start            # versi build, tanpa dev server
npm test             # unit: parsing coverage, discovery film, env build, ffprobe/loudness, settings
npm run e2e          # smoke: app terbuka, kafekita terdaftar, Run build VOICE_ONLY dari cache (0 kredit); screenshot di app/e2e/out/
npm run e2e:wizard   # wizard New Film dengan agent tiruan (e2e/fake-claude.mjs): tanpa Claude, tanpa ElevenLabs, 0 kredit; app/e2e/out/wizard/
npm run e2e:topics   # "Buatkan 3 topik" dengan CLI tiruan: 0 kredit; app/e2e/out/topics/
npm run e2e:preview  # preview real-time + Aset Library pada kafekita (tanpa build, 0 kredit); app/e2e/out/preview/
npm run dist         # installer + portable Windows (lihat "Install di laptop")
npm run e2e:installed  # sesudah dist: install senyap, first-run, daftar film, settings; app/e2e/out/installed/
npm run sign:verify  # sesudah dist: status tanda tangan tiap exe (docs/jual-putus/CODE-SIGNING.md)
```

- **Daftar film:** setiap folder di `films/` yang punya `build.sh`. Untuk tiap film ditampilkan judul (dari `TREATMENT.md`), durasi (`out/events.json`), coverage terakhir (lewat `tools/narration_coverage.py`, hanya membaca, tidak pernah strict) dan MP4 terbaru.
- **Detail film:**
  - Pilihan `voice` (elevenlabs/edge) dan sakelar `ASR_STRICT`, `NARR_STRICT`, `VOICE_ONLY`.
  - **Run build** menjalankan `sh films/<id>/build.sh` di Git Bash dan mengalirkan log langsung ke panel. Tombolnya mati selama build berjalan, dan ada tombol **Stop**. Exit code dan lama build ditampilkan.
  - Sesudah build muncul badge coverage (PASS/WARN dan %), ringkasan ffprobe, loudness (LUFS, LRA, true peak), serta tombol **Open MP4** dan **Open folder**.
- **Settings:** menampilkan status `ELEVENLABS_API_KEY` di env user, **hanya ada/tidak ada**. Voice ID dan speed (`EL_VOICE`, `EL_SPEED`) disimpan di `settings.json` dalam folder userData aplikasi. Path Git Bash terdeteksi otomatis (Program Files, lalu sebelah `git.exe` di PATH; bash WSL tidak pernah dipakai).
- **Keamanan:**
  - Kunci dibaca dari env proses atau `HKCU\Environment` dan hanya diteruskan sebagai env ke proses build, dan hanya untuk mesin elevenlabs. Kunci tidak pernah dikirim ke jendela, ditulis ke file, atau masuk log. Sebagai pengaman tambahan, log disaring dari nilai kunci.
  - Jendela memakai `contextIsolation`, `sandbox` dan CSP ketat. Jendela hanya mengirim id film dan nama aksi; semua path ditentukan di proses utama, dan id diperiksa dengan daftar film di disk.
  - `npm run e2e` memakai `STUDIO_NO_KEY=1`, jadi tes tidak bisa memakai kredit. Bila ada baris yang belum ada di cache, build gagal, bukan memanggil API.

**Catatan desain: langkah kreatif sengaja tetap dijalankan agent.** Brief, treatment, naskah, look, figur, storyboard dan perbaikan setelah review membutuhkan penilaian dan percakapan (AGENTS.md, DIRECTOR.md), jadi tidak dibuat tombolnya. Render Studio hanya mengulang apa yang sudah diputuskan: build ulang, ganti mesin suara, cek coverage, buka hasil. Bila sebuah build gagal karena keputusan kreatif (naskah terlalu tipis, Whisper salah dengar, timeline tidak muat), perbaikannya kembali ke agent.

### Preview real-time & Aset Library

Di detail film, tombol **Preview** membuka halaman film itu sendiri di dalam panel (iframe, server lokal `127.0.0.1` dari `core/render/serve.mjs`), lalu merender satu frame setiap kali ada perubahan. Halaman tidak pernah dimuat ulang.

- **Kontrol:** waktu (detik), kamera (zoom ×, azimut dan elevasi dalam derajat, mengorbit target kamera film) dan cahaya (intensitas matahari dan langit, warna matahari; **asli** mengembalikan warna film). **Reset** mengembalikan semuanya ke bawaan.
- **Alur input:** slider → debounce 50 ms → satu render; selama sebuah frame dirender, hanya permintaan terbaru yang menunggu (`app/src/debounce.js`). Spinner kecil tampil selama render, dan waktu render frame terakhir tampil di sebelahnya.
- **Tersimpan:** nilai disimpan ke `films/<id>/studio/scene.json` (debounce 400 ms, ditulis utuh lewat file sementara). Semua render membaca file yang sama: video, still dan readcheck. File bawaan tidak mengubah apa pun; still t=20 dengan dan tanpa hook identik (PSNR inf) untuk kafekita dan kenapa-petani-miskin. Penulisan ditolak selama film itu sedang di-build.
- **Aset Library** (tab **Aset** di sidebar): grid thumbnail props, people dan world dari `app/preview/catalog.json`, dengan filter gaya (KafeKita Flat / Doodle Cerita) dan kategori.
  - Setiap aset dibangun oleh factory di `styles/<gaya>/engine/`. Folder `styles/` tidak diubah.
  - Thumbnail dirender sekali per gaya di jendela tersembunyi (`app/preview/thumbs.html`) lalu disimpan di `<userData>/thumbs/`.
  - Klik aset → aset masuk ke film yang terbuka pada detik preview saat itu, di tanah di bawah target kamera.
  - Aset dari gaya lain diskalakan menurut tinggi orang di kedua gaya (`size` di katalog: KafeKita Flat 0.126, Doodle Cerita 1.6).
  - Aset bisa digeser (x, z), diputar, diskalakan dan dihapus dari panel preview.
- **Batas** (`app/electron/lib/scene.cjs`):

  | Nilai | Batas |
  |---|---|
  | zoom | 0.4–2.5 |
  | azimut | ±180° |
  | elevasi | ±60° |
  | matahari, langit | 0–3 |
  | putar | ±360° |
  | skala | 0.001–100 |
  | aset per film | 200 |

  Nilai di luar batas dipotong, dan aset yang tidak ada di katalog dibuang.
- **Film yang ikut:** film mengaktifkan preview dengan dua baris di `src/main.js`, sesudah `makePost`:
  ```js
  const studio = await import('/app/preview/studio-hook.js').then(m => m.attach({ world, ctx, rig, camera, sun, post, applyAt }));
  ```
  dan `studio.cam(tg, t);` di `applyAt`, tepat sesudah `rig.apply` (`t` = waktu film, dipakai timeline aset). Saat ini kafekita dan kenapa-petani-miskin sudah memakainya. Halaman yang memanggil `studio.cam(tg)` tanpa `t` tetap jalan: semua aset tampil sepanjang film dan diam.
- **Timeline aset** (`app/preview/timeline.js`, satu modul untuk hook, panel dan tes). Setiap aset di `studio/scene.json` boleh punya field berikut. Field yang tidak diisi berarti nilai default dan tidak ditulis ke file, jadi aset lama (dan semua film tanpa aset baru) dirender persis seperti sebelumnya:

  | Field | Isi | Default |
  |---|---|---|
  | `t0` | detik aset muncul (0–3600) | 0 (sejak awal) |
  | `t1` | detik aset hilang, paling cepat `t0` + 0,1 | tidak ada: sampai akhir film |
  | `pop` | `pop` (pop stiker gaya ini: membesar melewati ukuran, melompat, mendarat gepeng; keluar dengan pop terbalik), `fade`, `none` | `pop` |
  | `to` | posisi B `[x, y, z]`; `at` adalah posisi A | tidak ada: tidak bergerak |
  | `ease` | `inout` (halus) atau `linear`; hanya bersama `to` | `inout` |
  | `move` | `slide` (meluncur) atau `hop` (lompatan kecil tiap ½ dtk); hanya bersama `to` | `slide` |

  - Pop masuk/keluar paling lama 0,4 dtk (paling banyak ⅓ jendela). Tidak ada pop di tepi film: `t0` = 0 berarti sudah ada sejak frame pertama, `t1` kosong berarti tetap ada sampai frame terakhir.
  - Gerak A → B berjalan dari akhir pop masuk sampai awal pop keluar.
  - Waktu adalah waktu film (render ekor dengan `?off=` tetap memakai detik film yang sama).
  - **Di panel preview:** pilih aset, lalu bagian **Waktu & gerak**: Muncul (t0) dan Hilang (t1) dalam detik, tombol **= detik ini** (dari playhead), centang **sampai akhir**, pilihan Masuk & keluar, centang **Gerak A → B** dengan slider B, Kurva dan Cara gerak.
  - **Strip timeline** di bawah frame preview: satu baris per aset, bloknya = jendela tampil (arsiran = pop masuk/keluar, `→` = bergerak), garis merah = playhead. Klik blok untuk memilih aset, klik bagian lain strip untuk pindah ke detik itu.
- **Kecepatan:** diukur oleh `npm run e2e:preview` di laptop ini, dengan GPU ikut dihitung (sinkron lewat `readPixels`). Selama preview, halaman merender di 50% resolusi film (540×960) dengan peta bayangan 2048 dan sub-frame 1. Panel memang menampilkannya di ¼ ukuran, dan radius DOF ikut diskalakan.

  | Perubahan | Render | Input → frame (termasuk debounce 50 ms) |
  |---|---|---|
  | kamera / cahaya | ±43 ms | ±100 ms |
  | lompat waktu (t=20) | ±185 ms | ±245 ms |

  Lompatan waktu lebih lambat karena film mengunggah ulang tekstur kanvas kartunya (dicetak 3,4×). Sesudah halaman siap, preview merender satu frame setiap 2 detik film supaya semua shader terkompilasi sebelum kontrol dipakai.
- **Tes:**
  - `test/scene.test.mjs` menguji insert aset, id, skala lintas gaya, clamp, update/remove/view, file, dan katalog (setiap factory benar-benar diekspor engine-nya).
  - `test/debounce.test.mjs` menguji debounce 50 ms dan runner latest-only.
  - `test/timeline.test.mjs` menguji timeline aset: aset tanpa field timeline tampil dan diam di setiap t, jendela t0–t1, pop/fade/none, gerak A → B (ease, linear, hop) dan blok strip. `test/scene.test.mjs` menguji field timeline di `scene.json` (hanya yang bukan default, clamp, null menghapus).
  - `npm run e2e:preview` juga mengisi t0/t1, gerak dan pop lewat panel, lalu menanyai halaman film (pesan `probe`) apakah aset tersembunyi, muncul dengan pop, dan bergerak di detik yang benar; strip diuji untuk klik pilih dan klik pindah waktu.

### Install di laptop

Render Studio bisa dipasang sebagai aplikasi Windows biasa ("AnimasiKita Studio", ikon di Desktop dan Start Menu). Yang dipasang hanya **jendelanya**; pipeline tetap di folder repo ini.

**Membangun installer:**

```powershell
cd C:\Project\AnimasiKita-2.0\app
npm install
npm run dist
```

`npm run dist` menjalankan `vite build` (ke `app/renderer/`), membuat ikon, lalu electron-builder. Hasilnya ada di `app/dist/` (di-ignore git, jangan di-commit):

| File | Isi |
|---|---|
| `AnimasiKita-Studio-Setup-<versi>-x64.exe` | installer NSIS per user (tanpa admin). Folder bisa dipilih; default `%LOCALAPPDATA%\Programs\AnimasiKita Studio\`. Shortcut Desktop dan Start Menu dibuat. |
| `AnimasiKita-Studio-<versi>-portable-x64.exe` | satu exe tanpa install. Saat dibuka, isinya dibongkar dulu ke folder temp. |
| `win-unpacked\AnimasiKita Studio.exe` | versi tanpa installer, untuk cek cepat |

- **Ikon:** sumbernya `app/build/icon.svg` (kotak membulat amber, cangkir, tanda QR). `npm run icon` menggambar ulang `build/icon.ico` (16–256 px) dan `build/icon.png` lewat Chromium milik Electron, tanpa library gambar tambahan.
- **Belum ditandatangani:** saat pertama dijalankan, Windows SmartScreen bisa menampilkan "Windows protected your PC". Pilih **More info → Run anyway**.
- **Code signing:** siap, tinggal sertifikat. `SIGN_MODE=store` (token / certificate store, `SIGN_CERT_SHA1`) atau `SIGN_MODE=command` (alat cloud CA, `SIGN_COMMAND` dengan `{file}`), lalu `npm run sign:verify`. Detail, pilihan sertifikat dan biayanya: `docs/jual-putus/CODE-SIGNING.md`.
- **Versi** ada di `app/package.json` (sekarang 0.2.0) dan tampil di **Settings → Tentang**. Catatan versi: `app/CHANGELOG.md`.

**First run:** bila `settings.json` belum ada, atau folder repo yang tersimpan tidak valid, aplikasi membuka layar setup.
- Pilih folder repo. Defaultnya `C:\Project\AnimasiKita-2.0`. Folder dianggap repo bila punya `core/render/video.mjs`, `styles/` dan `tools/with_el_key.sh`.
- Layar setup juga mengecek: Claude Code CLI dan status login-nya, kunci ElevenLabs (hanya ada/tidak ada), Git Bash, Node.js, ffmpeg dan `.venv` di repo. Hanya folder repo yang wajib; yang lain diperiksa lagi saat build atau agent dijalankan.
- Pilihan disimpan sebagai `repoRoot` (path absolut) di `%APPDATA%\animasikita-render-studio\settings.json`. Itu file yang **sama** dengan `npm run dev`, jadi Voice ID, speed, Bash, CLI, model dan genre per style ikut terbawa, tanpa salinan kedua.
- Folder repo bisa diganti kapan saja lewat **Settings → Folder repo → Ganti / cek…**.
- Aplikasi yang terpasang memanggil semua pipeline (`build.sh`, `tools/`, agent `claude`) dengan `cwd` = `repoRoot`, tidak pernah relatif terhadap lokasi exe.
- Di mode dev, folder di atas `app/` dipakai bila `repoRoot` belum diisi. `ANIMASIKITA_ROOT` (dipakai tes) selalu menang.

**Update:**
- Pipeline, style dan film: cukup `git pull` di repo. Aplikasi membaca semuanya langsung dari sana, jadi tidak perlu install ulang.
- Jendela Render Studio (`app/`): jalankan `npm run dist` lagi dan pasang installer baru di atas yang lama. Settings tetap, karena tinggal di `%APPDATA%`, bukan di folder program. Naikkan `version` di `app/package.json` supaya nama file installer berbeda.

**Batasan:**
- Pipeline dan repo tetap terpisah dari aplikasi. Laptop tetap butuh repo ini, Git Bash, Node.js, ffmpeg, `.venv` (lihat `setup.sh deps`) dan Claude Code CLI yang sudah login. Installer tidak memasang semua itu.
- Kunci ElevenLabs tetap hanya di env user. Aplikasi tidak pernah menyimpannya.
- Hanya Windows x64. Tidak ada auto-update; installer belum ditandatangani.
- Uninstall lewat Settings Windows → Apps → AnimasiKita Studio. `settings.json` di `%APPDATA%` tidak ikut terhapus.

### Wizard "New Film"

Tombol **New Film** membuka formulir brief. **Create** menjalankan agent headless (Claude Code CLI, `claude -p`) di root fork. Agent itu membuat satu film lengkap mengikuti AGENTS.md: treatment, look, suara, timeline, audio, `build.sh`, cek coverage dan readcheck. Wizard ini tidak mengubah catatan desain di atas: semua keputusan kreatif tetap dibuat agent. Wizard hanya menyusun brief-nya dari formulir dan menyiarkan log agent secara langsung.

- **Formulir:**
  - judul (menjadi slug `films/<slug>/` dan branch `feat/film-<slug>`; huruf ASCII kecil, maks. 48 karakter, nama yang sudah dipakai mendapat `-2`, `-3`);
  - topik, diketik sendiri atau dipilih dari **Buatkan 3 topik** (lihat di bawah);
  - durasi 30/40/45/50/60/75/90/120/180 dtk (bawaan 60); untuk Bagaimana Jika, field ini **batas bawah** dan setiap opsi topik membawa durasinya sendiri di antara 60 dan 120 dtk (lihat **Durasi per topik**); tier narasi mengikuti durasi: ≤ 60 dtk T1, ≤ 120 dtk T2, lebih panjang T3;
  - gaya: style pribadi (`styles/*/my-style.json`) di atas, bawaan **KafeKita Flat**, lalu 99 style library (`styles/*/style.json`);
  - **tujuan konten** (sesudah GAYA): **Marketing & Promosi**, **Edukasi & Fakta**, **Storytelling & Hiburan** atau **Bagaimana Jika**. Judul berbentuk "Bagaimana jika …", "Apa jadinya jika …" atau "Bayangkan …" memunculkan tombol **Pakai tujuan Bagaimana Jika**. Bawaannya mengikuti gaya: KafeKita Flat → Marketing, Doodle Cerita → Edukasi, gaya lain → `default_for` di `my-style.json`, selain itu Edukasi. Pilihan terakhir per gaya disimpan di `settings.json` (`genreByStyle`). Lihat **Tujuan konten** di bawah;
  - **gaya suara** (*delivery*): **Ngobrol** (bawaan: Genesius, stability 0.35, similarity 0.75, style 0.4, speed 1.0) atau **Narator (gaya lama)** (Genesius 1.1, stability 0.5, style 0); mengisi voice ID dan speed, yang tetap bisa diubah. Disimpan di `films/<slug>/voice.json` (lihat **ElevenLabs**);
  - **model** agent, diteruskan sebagai `claude -p --model …` (juga saat **Lanjutkan agent**). Pilihan terakhir disimpan di `settings.json` (`agentModel`):
    - **Sonnet (hemat, direkomendasikan)**, `claude-sonnet-5-5`, bawaan;
    - **Haiku (sangat hemat)**, `claude-haiku-5-5`;
    - **Opus (kuat, untuk look baru)**, `claude-opus-5-5`;
  - preset **Draft** (`SUBF=4`) atau **Final** (`SUBF=10`).
- **Brief untuk agent** (`app/electron/lib/brief.cjs`) memuat:
  - topik, durasi, gaya, bahasa, voice dan tier narasi (DIRECTOR.md §4);
  - salin engine dari `styles/<gaya>/engine/` bila ada;
  - untuk KafeKita Flat, aturan anti-abstrak: penyebab dan langkah harus berupa benda atau aksi di meja; untuk Doodle Cerita, benda atau aksi tokoh di desa, ASR model `medium` dan demo `films/kenapa-petani-miskin`;
  - tujuan konten dan **rubrik naskah** genre itu, dengan tabel "Baris → fungsi" di TREATMENT.md sebelum suara dibuat (lihat **Tujuan konten**);
  - `build.sh` membaca `SUBF` dari env;
  - commit hanya source di branch `feat/film-<slug>`, dikerjakan lewat `git worktree` supaya branch checkout utama tidak berpindah;
  - jangan pernah push;
  - baris penutup `STUDIO_RESULT: {...}` yang dibaca app.
- **Selama agent berjalan:** log agent (stream-json yang diringkas: teks, tool, potongan hasil) tampil langsung di panel. Create dan Run build mati sampai agent selesai. Tombol **Stop** menghentikan seluruh pohon proses. Batas waktu per run diatur di Settings (bawaan 180 menit). Log juga disimpan di `<userData>/agent-logs/<slug>.log`.
- **Sesudah agent selesai:** film muncul di daftar dan tombol **Buka film** membukanya. **Run build** memakai preset film itu (dicatat di `<userData>/presets.json`) dan meneruskan `SUBF`. Badge coverage tampil sesudah build.
- **Settings:**
  - path Claude CLI (kosong = otomatis: `~/.local/bin/claude.exe`, lalu `claude.exe` di paket npm, lalu `PATH`);
  - status login Pro, sebagai **ya/tidak** saja;
  - gaya default, preset default, batas waktu agent.

**Buatkan 3 topik:** tombol di samping TOPIK, aktif begitu JUDUL terisi (dan login Pro "ya").

- Satu panggilan murah: `claude -p --model sonnet --output-format json --tools "" --strict-mcp-config --disable-slash-commands --no-session-persistence`, batas waktu 60 dtk.
  - Panggilan ini tanpa tool, tanpa MCP, dan tanpa sesi tersimpan.
  - CLI dijalankan di folder kosong `<userData>/topic-cwd`, jadi CLAUDE.md proyek tidak ikut dimuat.
  - Env-nya sama bersihnya dengan agent: tanpa API key Anthropic dan tanpa kunci ElevenLabs.
- **Prompt** (`app/electron/lib/topics.cjs`) berisi judul, durasi, gaya, tier dan **tujuan konten** terpilih. Prompt meminta **tepat 3** opsi bernomor berbahasa Indonesia, masing-masing 3–5 kalimat padat, yang wajib memuat:
  - isi wajib tujuan kontennya (lihat **Tujuan konten** di bawah);
  - benda/aksi konkret sesuai gaya (anti-abstrak: di meja untuk KafeKita Flat, di desa untuk Doodle Cerita bila domainnya ekonomi, di dunia judulnya sendiri untuk domain lain, di layar untuk gaya lain);
  - **gaya ngobrol** (bawaan semua tujuan konten, `app/electron/lib/gaya.cjs`): bahasa lisan seperti ngobrol sama teman (nggak, bayangin, nah, bakal, lakuin, aja, gara-gara, …), tanpa kata baku kaku (merupakan, adalah, tersebut, whereby, "Awalnya kamu mungkin"); kata berawalan "ng-" selain "nggak" tetap dihindari;
  - kepadatan yang sesuai tier: sekitar 13 karakter narasi per detik, 2–3 poin untuk 30 dtk.
  - Larangan umum: kalimat pengisi tanpa informasi ("di era modern ini", "tahukah kamu", "semoga bermanfaat", "yuk simak").
- **Deteksi domain** (`app/electron/lib/domain.cjs`), tahap pertama sebelum topik ditulis. Judul diklasifikasikan ke satu domain lewat kata kuncinya; kata terbanyak menang, dan bila seri, yang muncul lebih dulu di judul:

  | Domain | Contoh kata kunci judul | Setting yang disarankan |
  |---|---|---|
  | ASTRONOMI/ALAM | bulan, planet, tata surya, laut, gunung | langit malam dari halaman atau jendela rumahmu, pantai, gunung, luar angkasa |
  | EKOLOGI (hewan & tumbuhan) | semut, lebah, burung, pohon, bunga, hutan, punah | halaman rumahmu, kebun dan taman, tanah dan sarang, hutan, sungai |
  | PSIKOLOGI/PIKIRAN | pikiran, otak, ingatan, mimpi, cermin | otak, ruang ingatan, percakapan, cermin |
  | BIOLOGI/TUBUH (tubuh manusia) | sel, darah, organ, DNA, virus, minum | tubuhmu sendiri sehari-hari, dan di dalam tubuh |
  | SEJARAH | kerajaan, Majapahit, penjajahan, museum | museum, istana, peta kuno, masa lalu |
  | TEKNOLOGI/AI | AI, robot, komputer, internet, satelit | ruang server, layar, pabrik robot, orbit satelit |
  | EKONOMI | harga, uang, dolar, beras, petani, warung | warung, pasar, sawah, toko |

  - "bulan" yang menghitung waktu ("1 bulan", "tiga bulan") tidak dihitung sebagai bulan di langit.
  - Judul tanpa kata kunci jatuh ke **UMUM**. Film Marketing selalu EKONOMI.
  - Prompt memuat domain, setting dan benda yang cocok. Di luar EKONOMI, prompt juga memuat **aturan keras**: DILARANG memunculkan kata "warung", "petani", "karung", "papan harga" atau "dolar"; kata yang disebut judulnya sendiri tetap boleh.
  - Untuk Bagaimana Jika, domain **hanya menentukan larangan**; setting dan benda domain tidak masuk prompt (lihat **Rumus 7 langkah** di bawah).
  - **Ditegakkan di kode:** bila satu opsi tetap memakai kata terlarang, Render Studio meminta ulang sekali dengan koreksi. Opsi yang masih melanggar dibuang, dan bila tersisa kurang dari 3, opsi yang bersih tampil dengan pesan dan **Coba lagi**.
- **Bagaimana Jika: rumus 7 langkah** (`FORMULA` di `app/electron/lib/topics.cjs`; contoh dan tabel lengkap di `docs/genre-bagaimana-jika/CONTOH.md`). Satu rumus untuk semua judul, tanpa tambalan per judul:
  1. Hook **kausal** (`hook.cjs`), salah satu: DISCOVERY "Bayangin kamu [menemukan premisnya lewat kanal yang masuk akal] …", atau DIRECT "Pernah bayangin gak [premis]?"; dilarang aksi dengan benda yang tidak ada hubungannya dengan premis (waktu dekat hanya untuk KEJUTAN dan HILANG_ADA; KEMAMPUAN "mulai …"; SEJARAH_ALTERNATIF dan SKALA tanpa lompat waktu);
  2. Skenario: [transisi skenario] …, reaksi pertama;
  3. Eskalasi: [transisi eskalasi] …, waktu berlalu, 3 akibat yang makin berat, yang terakhir menyentuh hidupmu;
  4. Twist: [transisi twist] …, pihak tak terduga yang diuntungkan;
  5. Insight: "Jadi … bukan cuma soal …";
  6. Penutup: "Sekarang coba kamu lihat [objek] …";
  7. CTA: "Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau …? Komen di bawah, dan jangan lupa follow."
  - **Variasi transisi** (`TRANSISI_SKENARIO`, `TRANSISI_ESKALASI`, `TRANSISI_TWIST` di `app/electron/lib/genre.cjs`, dipakai `topics.cjs` dan `brief.cjs`), supaya narasi tidak terdengar seperti templat:
    - Skenario: "Awalnya sih kamu santai aja", "Hari pertama, semuanya masih biasa aja", "Kamu pikir ini cuma hal kecil", "Beberapa jam kemudian, kamu baru sadar ada yang beda", "Kamu coba jalanin aja kayak biasa";
    - Eskalasi: "Tapi tunggu dulu", "Beberapa hari kemudian", "Nah, di sinilah masalahnya mulai kelihatan", "Tapi ada yang nggak kamu duga", "Makin lama";
    - Twist: "Tapi anehnya", "Yang nggak disangka", "Di sisi lain", "Eh, ternyata ada yang malah untung", "Ironisnya".
    - Render Studio memilih transisi setiap opsi secara acak dan menuliskannya di prompt: ketiga opsi berbeda di setiap langkah, dan ketiga transisi bawaan (yang pertama di tiap daftar) tidak pernah dipakai bersamaan. "Beberapa jam/hari kemudian" boleh dengan satuan waktu lain. Transisi yang sama tidak boleh dipakai 2x berturut-turut dalam satu naskah.
    - **Sesi:** Render Studio mengingat transisi setiap opsi yang sudah tampil selama aplikasi terbuka. Opsi yang memakai transisi naskah sebelumnya (opsi terakhir yang tampil, atau opsi lain di jawaban yang sama) diminta ulang sekali dengan transisi lain; bila masih sama, dibuang.
    - Brief agent memakai transisi dari topik yang dipilih; topik tanpa langkah berlabel (atau dengan ketiga transisi bawaan) mendapat pilihan acak per film, tetap sama untuk film yang sama.
  - **Gaya ngobrol, fakta, mitos, humor:** setiap naskah wajib berisi satu fakta (angka, tahun atau "faktanya"), satu mitos berlabel yang langsung dibantah fakta, dan satu dua celetukan yang memakai hal harian orang Indonesia (mantan, grup WA keluarga, tanggal tua, ojol, …); Penutup serius tanpa humor. Opsi yang melanggar ditolak. Rinciannya di `docs/genre-bagaimana-jika/CONTOH.md` ("Gaya ngobrol").
  - **Durasi per topik:** Render Studio mengundi tiga durasi bilangan bulat di antara max(60, field Durasi) dan 120 (61–119 bila field 60), satu di setiap sepertiga rentang dan berjarak paling sedikit 10 dtk. Panjang naskah tiap opsi ≈ durasi × 14,25 karakter (±10 %); yang tidak cocok ditolak. Opsi tampil dari yang terpendek dengan label **±90 dtk**; memilihnya menyetel durasi film, dan jendela beat mengikuti durasi itu. Batas bawah 99 dtk ke atas tidak menyisakan rentang: wizard memberi pesan.
  - Prompt memuat rumus ini, dua naskah ngobrol sebagai contoh (semut, tata surya; contoh dengan subjek yang sama dengan judul dilewati) dan contoh simpanan owner dari `docs/genre-bagaimana-jika/user-examples.json` (fase 2: tombol **Simpan sebagai contoh**).
  - **Pemeriksaan otomatis** (`validateOption`) sebelum opsi tampil: tujuh langkah lengkap dan urut dengan kata pembukanya (Skenario, Eskalasi dan Twist: salah satu transisi daftarnya, tanpa transisi yang sama 2x); hook kausal (DISCOVERY atau DIRECT; paling banyak dua opsi dibuka sama), tanpa lompat waktu bila jenisnya melarang; benda di baris `Objek:` ada di hook (atau di skenario, bila hook-nya DIRECT) dan kembali di penutup, bukan benda contoh, tiga opsi tiga benda; tanpa kata terlarang (desa di luar ekonomi; doodle, lab, laboratorium, observatorium, peneliti, ilmuwan kecuali judulnya menyebutnya).
  - Opsi yang gagal diminta ulang sekali dengan alasan per opsi; bila tiga opsi yang lolos belum terkumpul, yang gagal dibuang dan satu panggilan lagi menulis opsi baru. Opsi yang hanya humornya belum relate diminta ulang, lalu tampil dengan tanda ⚠. Paling banyak 3 panggilan; owner hanya melihat opsi yang lolos, satu langkah per baris.
  - Opsi yang dipilih mengisi TOPIK; baris `Objek:` dan `CTA:`-nya mengisi objek personal dan CTA film bila field wizard kosong.
  - Satu panggilan Bagaimana Jika memakan sekitar 2 menit (tiga naskah 7 langkah, 61–119 dtk), jadi batas waktunya 240 dtk per panggilan.
  - Brief agent membawa domain yang sama: dari judul, atau dari topik bila judul tidak menyebut kata kunci apa pun. Aturan keras dan aturan "gaya, bukan adegan" ikut di brief, begitu juga aturan anti-abstrak Doodle Cerita, yang memakai dunia domain itu, bukan desa.
- **Hasil:** parser membaca keluaran yang rapi maupun berantakan (pengantar, markdown, label "Opsi N", baris terbungkus, code fence, sub-daftar menjorok, atau tanpa nomor) dan menampilkannya sebagai 3 kartu radio.
  - Memilih satu kartu mengisi TOPIK, dan isinya tetap bisa diedit. **Ulangi** meminta opsi baru.
  - Bila model memberi lebih dari 3 opsi, diambil 3 pertama. Bila kurang dari 3, opsi yang ada tetap tampil dengan pesan dan tombol **Coba lagi**.
  - Galat CLI, kuota habis dan batas waktu tampil sebagai pesan singkat dengan **Coba lagi**. Keluaran mentah CLI tidak pernah ditampilkan.
- **Log:** satu baris ringkasan per panggilan di `<userData>/agent-logs/topics.log` (waktu, model, durasi, gaya, tujuan, domain, lama, jumlah opsi atau pesan galat, dan "diulang sekali" bila ada koreksi kata terlarang; untuk Bagaimana Jika: jenis skenario, jumlah panggilan dan jumlah opsi yang ditolak rumus). Prompt dan isi opsi tidak dicatat.
- **Kuota:** satu panggilan sonnet sekitar 10–20 dtk, jauh lebih hemat daripada satu run agent film.

### Tujuan konten (genre)

Dropdown **TUJUAN** menentukan isi wajib, dua kali: di prompt **Buatkan 3 topik** (`topics.cjs`) dan di **rubrik naskah** yang ikut di brief agent (`brief.cjs`). Keduanya bersumber dari satu file, `app/electron/lib/genre.cjs`.

| Tujuan | Isi wajib (topik dan naskah) |
|---|---|
| **Marketing & Promosi** | masalah nyata → produk sebagai solusi (**nama produk wajib**, tidak mengarang merek) → 2 fitur/bukti konkret, masing-masing berupa benda/aksi → **CTA persis** |
| **Edukasi & Fakta** | **hook ≤ 3 dtk** (fakta mengejutkan atau pertanyaan) → **2–3 fakta terverifikasi** (angka + sumber kredibel; "perlu dicek" bila ragu) → mekanisme sebab-akibat lewat **analogi benda** → **satu takeaway** yang mudah diingat → penutup yang mengikat fakta, bukan basa-basi |
| **Storytelling & Hiburan** | tokoh (nama, satu sifat) + tujuan → konflik → twist/resolusi → emosi naik-turun → pesan tersirat → penutup yang memuaskan |
| **Bagaimana Jika** | *speculative storytelling*, bukan edukasi ekonomi: narator mengajak **penonton ("kamu") sebagai tokoh**, nada santai, dramatis, sedikit imajinatif. **Rumus 7 langkah owner** (lihat **Buatkan 3 topik**): **hook ≤ 5 dtk**, kausal: "Bayangin kamu [menemukan premisnya lewat kanal yang masuk akal] …" atau "Pernah bayangin gak [premis]?" → skenario dibuka dengan salah satu **transisi skenario** (kamu di rumah dan hidupmu sendiri, bukan profesi kecuali judulnya meminta; satu momen indrawi) → eskalasi dibuka dengan **transisi eskalasi**, waktu berlalu, **3 akibat** yang makin berat sampai menyentuh hidupmu → **twist** dibuka dengan **transisi twist**: pihak tak terduga, sebagai kontras → **insight ≤ 14 kata** "Jadi … bukan cuma soal …" → penutup "Sekarang coba kamu lihat [objek] …" → **CTA** "Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau …? Komen di bawah, dan jangan lupa follow.", diucapkan persis di 5 dtk terakhir. Transisinya berbeda untuk setiap film (**Variasi transisi** di atas), tidak pernah ketiga transisi bawaan sekaligus. Framing pertanyaan mengikuti **jenis skenario**. Angka = ilustrasi bulat, dicatat di `FACTS.md`, **tanpa label di layar dan tanpa disclaimer lisan**; paling banyak 2 fakta eksternal bersumber; **tanpa riset web** kecuali diizinkan |

Untuk semua tujuan:

- setiap opsi dan setiap naskah tetap memuat benda/aksi konkret sesuai gaya (anti-abstrak);
- **dilarang** kalimat pengisi tanpa informasi;
- setiap baris narasi menambah informasi atau menggerakkan cerita;
- hook jatuh di 3 detik pertama;
- **setiap angka** yang diucapkan atau tampil wajib tercatat di `FACTS.md` beserta sumbernya (harga ilustratif dicatat sebagai `ilustrasi`); **tidak ada label atau stempel "CONTOH" di layar, di film apa pun**;
- sebelum membuat suara, agent menulis tabel **"Baris → fungsi"** di `TREATMENT.md`: satu baris per kalimat di `lines.json` dengan fungsinya (hook / fakta / mekanisme / takeaway / penutup, problem / produk / bukti / CTA, atau beat cerita) dan apa yang ditambahkannya. Ini self-check terhadap rubrik; naskah diperbaiki dulu, baru suara dibuat.

**Rubrik ini melengkapi, bukan menggantikan, pemeriksa yang sudah ada.** Coverage narasi (`narration_coverage.py`, tier T1/T2/T3), `readcheck.mjs` dan ASR (`asr_check.py`) tetap wajib lulus. Rubrik menjaga *isi* naskah; pemeriksa menjaga *waktu, keterbacaan dan ucapan*.

**Bagaimana Jika** (genre `bagaimana-jika`) adalah skenario hipotetis, bukan laporan statistik. Contoh emasnya, yang juga jadi rujukan agent di brief, ada di [`docs/genre-bagaimana-jika/CONTOH.md`](docs/genre-bagaimana-jika/CONTOH.md) bersama `lines.json`, `beats.json` dan `FACTS.md`-nya.

- **Wizard:**
  - **Jenis skenario**: `KEJUTAN`, `KEMAMPUAN`, `SEJARAH_ALTERNATIF`, `SKALA` atau `HILANG_ADA`, disarankan dari judul (mis. "masih hidup" → `SEJARAH_ALTERNATIF`; `genre.cjs`, `scenarioFor`);
  - field opsional **Karakter**, kosong secara bawaan: *"Kosongkan agar penonton jadi tokoh utama. Isi hanya kalau butuh karakter pendukung."* Tanpa isian, agent tidak menciptakan tokoh ketiga bernama ("Bu Tuti", "Pak Darto");
  - field opsional **Objek personal** dan **Twist**; kalau dikosongkan, agent yang memilih dan menulisnya ke `beats.json`;
  - **CTA** (bawaan "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.") dan **Nama channel** untuk end card (opsional);
  - centang **Izinkan riset web**, mati secara bawaan.
- **Hook: pembuka imajinatif, framing per jenis.** Hook dibuka dengan ajakan berimajinasi ("Bayangin kamu …", "Coba bayangin …", "Pernah bayangin gak …?"), bukan pernyataan, dan **kausal** (**Buatkan 3 topik**); pembingkaiannya mengikuti jenis skenario:
  - `KEJUTAN`: boleh lompat waktu ("besok pagi", "tiba-tiba");
  - `KEMAMPUAN`: personal ("kamu bisa …"); "mulai detik ini" boleh, karena itu awal kemampuan;
  - `SEJARAH_ALTERNATIF`: masa lalu yang berbeda, **tanpa** lompat waktu;
  - `SKALA`: perbandingan ukuran;
  - `HILANG_ADA`: sesuatu lenyap; boleh lompat waktu ("besok pagi kamu bangun, dan tidak ada …").

  Hook contoh di `CONTOH.md` dan `hooks.json` hanya contoh struktur; frasanya tidak boleh disalin.
- **Tanpa riset web:** agent dijalankan dengan `curl`, `wget`, `Invoke-WebRequest` dan sejenisnya diblokir (`agent.cjs`, `NO_WEB`); WebFetch dan WebSearch memang sudah diblokir untuk semua film. Riset diizinkan hanya lewat centang wizard atau `WHATIF_RESEARCH=1` di lingkungan Render Studio, dan aturan ini ikut saat **Lanjutkan agent**.
- **FACTS.md** memakai kolom **Jenis**: `ilustrasi` (catatan internal: di sinilah kejujuran angka ilustrasi dijaga; di film tidak diberi label apa pun dan tidak ada disclaimer lisan) atau `fakta` (wajib bersumber, paling banyak 2).
- **lines.json** punya field tambahan: `"screen"` untuk teks di layar yang dibaca linter (nama tokoh di papan; tidak pernah label CONTOH), dan `"quote": true` untuk kalimat insight.
- **Engine Doodle Cerita** (`styles/doodle-cerita/engine/whatif.js`, file baru; modul lama tidak berubah):
  - `makePriceMontage`: montage label harga naik;
  - `makeSplit`: split-screen kontras, YANG RUGI dan YANG UNTUNG;
  - `makeEndCard`: end card CTA datar (film lama); film baru memakai `makeEndScene` (lihat **Pagar mutu visual**);

**Pagar mutu visual (Doodle Cerita): tidak ada dua film yang kembar.**

- **Dunia per domain** (`styles/doodle-cerita/engine/env.js`): `makeWorld(domain, opts)` dengan sembilan dunia (desa, langit berbintang, angkasa, pantai, hutan, kota, kamar, dapur, halaman), jam (pagi, siang, senja, malam), palet, partikel dan set piece modular. `makeWorld()` tanpa argumen tetap desa siang, jadi film lama tidak berubah.
- **Rencana per film** (`app/electron/lib/visual.cjs`): saat wizard membuat film, Render Studio memilih dunia, jam dan palet yang cocok dengan topik dan tidak dipakai 3 film terakhir, menulisnya ke `beats.json` (`visual.plan`) dan ke brief. Brief melarang menyalin `props.js` atau dunia film saudara.
- **Ending di dalam dunia** (`engine/ending.js`, `makeEndScene`): karton, papan tulis atau HP; tombol FOLLOW lalu SUBSCRIBE muncul berurutan, dunia dan objek penutup tetap hidup, kamera push-in (`grammar.js`, `ctaPush`), musik naik (`engine/swell.py`). Ucapan CTA tidak berubah. **Tombol hanya muncul di kalimat CTA** ("Komen di bawah …"): saat narator masih bertanya "Menurut kamu, …?" karakternya berpikir dan belum ada tombol (`grammar.js` `ctaCue` membacanya dari suara).
- **Visual lint** `tools/visual_lint.mjs`: `node tools/visual_lint.mjs films/<film> [--save] [--strict] [--json]`. `--save` membuka halaman film dan menyimpan signature (dunia + palet + set piece) serta gerak kamera ke `beats.json` (`visual`).
  - `lingkungan`: signature berbeda dari 3 film sebelumnya; `salinan`: `props.js` bukan salinan film lain (≥ 60 %); `ending`: di dalam dunia; `tombol`: FOLLOW, SUBSCRIBE lalu ketukan muncul di kalimat CTA, tidak saat pertanyaan; `kamera`: setiap beat bergerak, CTA push-in atau orbit.
  - Masalah = WARN; dengan `--strict` atau `VISUAL_STRICT=1` = FAIL (exit 1). Film lama tanpa `visual` di `beats.json` = NONE. Laporan film dan log build di Render Studio menampilkan hasilnya.
- Tes: `app/test/visual.test.mjs`.

**Brief level 2: beat sheet dan linter naskah.** Rubrik di atas kini juga diperiksa mesin.

- **Beat sheet** (`app/electron/lib/beats.cjs`):
  - Saat wizard membuat film, Render Studio menulis `films/<slug>/beats.json`: daftar beat untuk tujuan dan durasi film, masing-masing dengan jendela waktu dan anggaran karakter (±15 karakter/detik).
  - Film 61–119 dtk (durasi dari opsi topik) memakai jendela yang sama, diskalakan ke durasinya.
  - Beat **hook** selalu mulai di 0 dtk dan panjangnya max(3,6 dtk, 12 % durasi).
  - Agent menulis `lines.json` dengan `"beat"` di setiap baris, lalu meng-commit `beats.json` bersama filmnya.

  | Tujuan | Beat (urut) |
  |---|---|
  | Marketing | hook (masalah) → problem → product → proof1 → proof2 → cta |
  | Edukasi | hook → fact1 → fact2 → fact3 (≥ 45 dtk) → mechanism → takeaway → close |
  | Storytelling | hook (tokoh + tujuan) → setup (senang) → conflict (cemas) → twist (kaget) → resolution (lega) → ending (hangat) |
  | Bagaimana Jika | hook (ajakan, penasaran, selalu 0–5 dtk) → skenario (akrab) → eskalasi (cemas) → twist (kaget) → insight (paham) → penutup: objek (hangat) → cta (mengajak, selalu 5 dtk terakhir). 60 dtk: 0–5, 5–14,8, 14,8–25,6, 25,6–36,4, 36,4–46,2, 46,2–55, 55–60 (855 karakter). Bila CTA diawali pertanyaan (rumus: "Menurut kamu, …? Komen di bawah, …"), pertanyaannya (`ask`) menutup beat penutup tanpa tombol, dan beat cta hanya kalimat ajakan: penutup 43,2–56, cta 56–60; 30 dtk: bentuk yang sama, lebih pendek |

- **Produk dan CTA:** untuk Marketing, wizard punya field **Produk** dan **CTA**. Bila kosong, Render Studio mengambilnya dari topik (`Nama produk: …` dan CTA di antara tanda kutip). Keduanya masuk ke brief dan `beats.json`.
- **Linter** `tools/script_lint.mjs`:
  - Perintahnya: `node tools/script_lint.mjs films/<film> [--json]`. Exit 1 bila FAIL; `SCRIPT_STRICT=0` hanya melaporkan.
  - Linter tidak menulis apa pun dan tidak punya dependensi.

  | Cek | FAIL bila | WARN bila |
  |---|---|---|
  | `beats` | beat wajib tanpa baris, beat tidak dikenal, urutan terbalik | ada baris tanpa `"beat"` (SKIP bila film tidak punya `beats.json`) |
  | `hook` | baris pertama mulai > 3 dtk (`vo_el/` atau `vo/timeline.json`); sebelum ada suara: baris pertama bukan beat hook | belum ada timeline dan `beats.json` |
  | `numbers` | angka berupa digit tidak ada di `FACTS.md` (6.500 = 6500) | angka berupa kata ("lima belas", "tiga ratus ribu") yang nilainya tidak ada di `FACTS.md` |
  | `gaya_ngobrol` (film baru, `beats.json` `"gaya": "ngobrol"`) | – | kata baku kaku, kurang kata lisan, atau terlalu banyak kata buku |
  | `mitos`, `fakta_isyarat`, `humor`, `penutup_serius` (Bagaimana Jika, film baru) | – | mitos tidak berlabel atau tidak diuji; tidak ada angka, tahun atau "faktanya"; tidak ada partikel humor; ada canda di penutup |
  | `humor_relate` (Bagaimana Jika, film baru) | – | humor tanpa hal harian Indonesia, atau dari situasi yang jarang dialami orang Indonesia |
  | `hook_kausal` (Bagaimana Jika, film baru) | hook bukan DISCOVERY atau DIRECT, **bila SCRIPT_STRICT** | sama, dengan SCRIPT_STRICT=0 |
  | `filler` | kalimat pengisi ("tahukah kamu", "di era modern ini", "semoga bermanfaat", "yuk simak", …) | – |
  | `product` (Marketing) | nama produk tidak diucapkan (spasi dan huruf besar diabaikan) | nama produk belum diisi |
  | `cta` (Marketing) | CTA persis tidak ada di baris beat `cta` (boleh terbagi dua baris) | CTA belum diisi |
  | `length` | – | teks satu beat > 130 % anggarannya |
  | `takeaway` (Edukasi) | – | takeaway > 14 kata |
  | `tanya` (Bagaimana Jika) | – | hook bukan pembuka what-if ("bayangkan kamu …", "coba bayangkan …", "kalau kamu …", "andaikan …", "bagaimana jika …?"), atau hook > 5 dtk (timeline, atau 15 karakter/dtk; toleransi 0,5 dtk) |
  | `tokoh` (Bagaimana Jika) | karakter yang diminta di wizard (`beats.json` "character") tidak disebut sama sekali | (cukup 1 baris yang menyebut nama yang diminta; suara dan `"screen"` dihitung) tokoh ketiga bernama ("Bu Tuti") tanpa diminta; tanpa nama dan tanpa "kamu" |
  | `objek` (Bagaimana Jika) | objek personal tidak muncul sama sekali | objek belum diisi di `beats.json`, atau tidak kembali di penutup |
  | `twist` (Bagaimana Jika) | twist hilang, atau berisi fakta eksternal tambahan | tanpa kata kontras ("tapi", "justru", "malah", …) |
  | `insight` (Bagaimana Jika) | tidak ada baris insight | baris `"quote"` > 14 kata |
  | `ilustrasi` (Bagaimana Jika) | angka tanpa baris `FACTS.md`, atau label CONTOH di teks layar (`"screen"`) | – |
  | `fakta` (Bagaimana Jika) | > 2 fakta eksternal, fakta tanpa sumber, atau sumber bertanda belum dicek | – |
  | `penutup` (Bagaimana Jika) | tidak ada baris penutup | – (tidak ada disclaimer lisan yang dituntut: film berangka ilustrasi tanpa "contoh, bukan ramalan" = PASS; kejujuran angka dijaga di `FACTS.md`, jenis ilustrasi) |
  | `framing` (Bagaimana Jika) | frasa lompat waktu ("besok pagi", "tiba-tiba") pada jenis selain `KEJUTAN` dan `HILANG_ADA`; hook tanpa frasa jenisnya **bila SCRIPT_STRICT** | hook tanpa frasa jenisnya (SCRIPT_STRICT=0); jenis skenario belum diisi; frasa framing juga ada di hook film what-if lain atau contoh ("hook monoton") |
  | `cta` (Bagaimana Jika) | CTA hilang, tidak diucapkan persis, bukan beat terakhir, atau pertanyaan `ask` ada di beat cta atau tidak ada di penutup, **bila SCRIPT_STRICT** | sama, dengan SCRIPT_STRICT=0 |
  | `pov_kamu` (Bagaimana Jika) | – | "kamu" < 2 kali di narasi (beat cta tidak dihitung) |
  | `hook_imajinatif` (Bagaimana Jika) | – | hook tidak diawali bayangkan / bayangin / coba / pernah bayangin / kalau kamu / andaikan, atau "bagaimana jika" yang menyebut "kamu" |
  | `sensory` (Bagaimana Jika) | – | tanpa "kamu lihat/melihat", "kamu dengar/mendengar", "kamu rasakan/merasakan", "kamu cek", "kamu buka" atau "kamu pegang" (boleh satu kata di antaranya: "kamu mulai merasakan") |
  | `dramatis` (Bagaimana Jika) | – | tanpa "eh tunggu", "tapi coba tebak", "dan yang aneh", "tapi tunggu" atau "anehnya" |
  | `penutup_tanya` (Bagaimana Jika) | – | tidak ada pertanyaan ke penonton ("?") di beat penutup maupun di beat CTA |

  Lima cek sudut pandang (`pov_kamu`, `hook_imajinatif`, `sensory`, `dramatis`, `penutup_tanya`) untuk awal hanya WARN, juga bila SCRIPT_STRICT nyala. Cek `framing` dan `cta` bergantung pada SCRIPT_STRICT: FAIL bila nyala (bawaan), WARN bila `SCRIPT_STRICT=0`. Render Studio meneruskan centang SCRIPT_STRICT ke linter sebelum build.

  `--genre <id>` memeriksa film sebagai genre lain, apa pun isi `beats.json`-nya. Contoh: `node tools/script_lint.mjs films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah --genre bagaimana-jika` memeriksa film dollar lama terhadap rubrik Bagaimana Jika.

- **Gerbang build:**
  - **Run build** menjalankan linter dulu. Bila FAIL, build tidak dijalankan dan alasannya tampil di log.
  - Sakelar **SCRIPT_STRICT** (default nyala) bisa dimatikan. Dengan sakelar mati, FAIL hanya dilaporkan, build tetap jalan, dan `SCRIPT_STRICT=0` diteruskan ke `build.sh`.
  - Brief menyuruh agent menjalankan linter sebelum membuat suara, dan memasangnya di awal `build.sh`.
- **Di aplikasi:**
  - badge **SCRIPT PASS/WARN/FAIL · genre** di daftar film;
  - baris **Naskah** di laporan film, dengan status setiap cek dan alasan untuk setiap FAIL atau WARN.

  Semua film lama (dibuat sebelum level 2) lulus tanpa FAIL; cek `beats` untuk film-film itu SKIP.
- **Tes:**
  - `app/test/beats.test.mjs`: beat sheet, produk/CTA, brief.
  - `app/test/script-lint.test.mjs`: setiap cek, CLI, dan semua film di repo.
  - `app/test/whatif.test.mjs`: beat sheet Bagaimana Jika (30/60 dtk), brief dan argumen agent tanpa riset web, setiap cek what-if, contoh emas lulus, film dollar lama tertangkap (`--genre bagaimana-jika`), dan pembacaan tabel `FACTS.md`.
  - `npm run e2e:wizard`: `beats.json` ditulis, isi brief, field Produk/CTA, gerbang SCRIPT_STRICT nyala/mati, dan laporan per cek. Untuk Bagaimana Jika: tombol saran dari judul, field Karakter/Objek/Twist, `beats.json` what-if, brief dengan contoh emas, agent tanpa riset web, naskah contoh emas PASS, dan naskah film dollar FAIL yang menahan build.

**Dependensi:**

- **Claude Code CLI** (diuji 2.1.337): `npm i -g @anthropic-ai/claude-code`.
- **Login Pro:** sekali, di terminal, jalankan `claude auth login` dengan akun Claude Pro. Cek dengan `claude auth status` (`authMethod: claude.ai`, `subscriptionType: pro`).

**Kuota Pro:** agent berjalan dengan **kuota langganan Pro**, tidak pernah dengan API key berbayar. Ada tiga pengaman:

- env agent dibersihkan dari `ANTHROPIC_API_KEY` dan `ANTHROPIC_AUTH_TOKEN`;
- login yang berupa API key ditolak;
- Create mati selama status login Pro bukan "ya".

**Model mana:**

- **Sonnet** untuk film dengan style yang sudah terdaftar (misalnya KafeKita Flat, yang engine, aturan dan referensinya sudah ada). Agent cukup mengikuti pola yang ada, dan Sonnet jauh lebih hemat kuota.
- **Opus** hanya untuk mengembangkan look baru (style baru atau perubahan besar pada engine), saat penilaian visual dan kode baru paling menentukan.
- **Haiku** untuk percobaan murah. Hasilnya perlu dicek lebih teliti.

Model lama `claude-sonnet-4-20250514` (pensiun 15 Jun 2026) dan `claude-haiku-4-5-20251022` (ID tidak ada) ditolak CLI, jadi tidak ditawarkan.

Satu film penuh memakai banyak kuota: agent bekerja puluhan menit sampai beberapa jam, dan dengan Opus jauh lebih banyak. Pro punya batas pemakaian per jendela beberapa jam. Kuota itu dipakai bersama sesi Claude lain di akun yang sama. Bila kuota habis di tengah jalan, agent berhenti dengan exit ≠ 0 dan wizard menampilkan pesan batasnya ("hit your 5-hour limit · resets …"). Setelah kuota pulih, tekan **Lanjutkan agent**: app menjalankan `claude -p --resume <sesi>` dengan sesi yang sama (id sesi per film dicatat di `<userData>/agent-sessions.json`), jadi agent meneruskan film di `films/<slug>/` tanpa mengulang langkah yang sudah selesai.

**Keamanan:**

- Kunci ElevenLabs tidak masuk ke env agent. Agent menjalankan langkah suara dan build lewat `sh tools/with_el_key.sh <perintah>`. Skrip itu membaca kunci dari env atau `HKCU\Environment` dan hanya memberikannya ke perintah tersebut. Dengan `STUDIO_NO_KEY=1`, perintah berjalan tanpa kunci.
- Log agent dan log build disaring dari nilai kunci. UI hanya menerima boolean.
- Agent tidak boleh `git push`: diblok lewat `--disallowedTools`, selain larangan di brief. Agent juga tidak memakai web fetch/search.

**Tes:**

- `npm test`: unit untuk pilihan model (tersimpan di `settings.json`, ID tak dikenal ditolak, `--model` juga saat resume), brief builder, sanitasi slug, discovery style termasuk `my-style.json`, status login, env agent, format log, preset → `SUBF`.
- `npm test` juga menguji parser topik: keluaran rapi dan berantakan, kurang atau lebih dari 3 opsi, dan pembacaan JSON CLI.
- `npm test` (`test/genre.test.mjs`) menguji tujuan konten: tiga pilihan, bawaan per gaya, pilihan tersimpan per gaya, prompt topik per genre (isi wajib, anti-abstrak, larangan pengisi), rubrik naskah di brief (FACTS.md, tabel "Baris → fungsi" sebelum suara), dan `genreByStyle` di `settings.json`.
- `npm run e2e:topics`: dengan CLI tiruan, memeriksa:
  - tombol mati tanpa judul, status "membuat topik…", 3 kartu dari keluaran berantakan;
  - pilihan yang mengisi TOPIK dan tetap bisa diedit, **Ulangi**;
  - galat, batas waktu dan 2 opsi dengan **Coba lagi**;
  - argumen, folder dan env CLI;
  - tujuan konten yang sampai ke prompt (KafeKita Flat → Marketing, Doodle Cerita → Edukasi, pilihan Storytelling);
  - log yang hanya berisi ringkasan.
- `node app/e2e/topics.mjs --real`: satu panggilan sonnet sungguhan (kuota Pro, tanpa ElevenLabs) untuk screenshot; hasilnya di `app/e2e/out/topics-real/`. Dengan `E2E_STYLE`, `E2E_GENRE` (`marketing`/`edukasi`/`cerita`), `E2E_DUR` dan `E2E_TITLE`, hasilnya di `app/e2e/out/topics-real-<genre>/`.
- `npm run e2e:wizard`: memakai library dan profil sementara serta CLI tiruan, lalu memeriksa daftar gaya, dropdown Model (bawaan Sonnet, pilihan tersimpan, `--model` sampai ke CLI pada run pertama dan saat resume), dropdown TUJUAN (bawaan per gaya, pilihan per gaya tersimpan, pilihan di form sampai ke brief beserta rubriknya), Create yang mati saat agent berjalan, log langsung, env agent yang bersih, run pertama yang berhenti karena batas kuota lalu **Lanjutkan agent**, film yang muncul, `SUBF=4` di Run build, dan badge coverage.
- `node app/e2e/wizard-real.mjs` (dengan `E2E_TITLE`, `E2E_TOPIC`): wizard sungguhan dengan CLI asli dan ElevenLabs. Ini **memakai kuota Pro dan kredit**, jadi jalankan hanya dengan persetujuan owner.

## Lisensi (penting untuk produk komersial)

Persiapan menjual (audit kepemilikan per file, risiko, draf email ke LemoLab, code signing, dokumen klien): `docs/jual-putus/` dan `docs/klien/`.

Kode upstream berlisensi MIT, tetapi semua file Markdown (panduan, `STYLE.md`, `DEMO.md`, README) berlisensi CC BY-NC 4.0. Izin tambahannya hanya mencakup pemakaian docs untuk membuat film Anda sendiri. Bila AnimasiKita 2.0 dijual atau dipakai sebagai layanan komersial yang memuat docs itu, perlu lisensi komersial dari LemoLab (lihat `LICENSE`, bagian COMMERCIAL LICENCE). Film yang Anda buat sendiri tetap milik Anda.

## ElevenLabs

Kunci API hanya dibaca dari variabel lingkungan `ELEVENLABS_API_KEY`; jangan pernah ditulis ke file.

```powershell
$env:ELEVENLABS_API_KEY = "<kunci Anda>"        # sesi ini saja
```

Voice: `--voice`, lalu `ELEVENLABS_VOICE_ID`, lalu bawaan Genesius `2lcxSPWqG78QhJnKPyMX`. Catatan: di akun Windows ini `ELEVENLABS_VOICE_ID` sudah terisi voice lain (`Da9mBQXUDjGbMqGMf3IC`), jadi tanpa `--voice` voice itulah yang terpakai. `build.sh` KafeKita selalu mengirim `--voice` sendiri.

Pemakaian langsung:

```sh
.venv/Scripts/python.exe core/tts/elevenlabs.py films/<nama>/vo/lines.json films/<nama>/vo_el --voice 2lcxSPWqG78QhJnKPyMX --speed 1.1
```

**Gaya suara per film (`voice.json`).** Film baru dari Render Studio punya `films/<slug>/voice.json` (`app/electron/lib/delivery.cjs`): voice, model, stability, similarity_boost, style, use_speaker_boost dan speed. `elevenlabs.py` membacanya dari sebelah `lines.json` (atau lewat `--config`). Urutan yang menang: field di baris `lines.json`, lalu argumen baris perintah, lalu `voice.json`, lalu env, lalu bawaan. Saat build, Render Studio memakai voice dan speed `voice.json` film itu, bukan yang di Pengaturan. Film tanpa `voice.json` (semua film lama) tidak berubah. eleven_v3 tidak dipakai: model itu belum menerima style dan speaker boost.

Opsi: `--model` (bawaan `eleven_multilingual_v2`), `--speed` 0.7–1.2 atau `--rate +10%`, `--stability`, `--similarity`, `--style`, `--lang id` (hanya model yang menerimanya), `--seed`. Per baris di `lines.json`: `voice`, `speed`/`rate`, `lang`, `stability`, `similarity`, `style`, `seed`, `say`. Nama voice Microsoft di sebuah baris diabaikan. Audio di-cache di `<out>/.cache/el_*.mp3`, jadi build ulang tanpa perubahan teks tidak memakai kredit, dan bila semua baris sudah ada di cache, `ELEVENLABS_API_KEY` tidak diperlukan.

## Menguji KafeKita dengan ElevenLabs

Film ini sudah disalin ke `films/kafekita/`. `build.sh`-nya memilih mesin suara lewat `TTS`:

Setiap mesin menyimpan suaranya, `dur.json` dan `timeline.json` di foldernya sendiri; `vo/lines.json` (naskah) dipakai keduanya.

| `TTS` | Suara | Folder suara | Film |
|---|---|---|---|
| `elevenlabs` | ElevenLabs, `EL_VOICE` (bawaan Genesius), `EL_SPEED` (bawaan 1.1) | `vo_el/` | `kafekita_el.mp4` |
| `edge` | edge-tts `id-ID-GadisNeural` (versi asli) | `vo/` | `kafekita.mp4` |
| kosong | `elevenlabs` bila `ELEVENLABS_API_KEY` ada, selain itu `edge` | | |

Jalankan dari Git Bash, di root fork:

1. Langkah suara saja (murah, ±300 karakter ElevenLabs, ±1 menit):

   ```sh
   TTS=elevenlabs VOICE_ONLY=1 sh films/kafekita/build.sh
   ```

   Dengarkan `films/kafekita/vo_el/*.wav`. Bila berhenti di **asr_check**: Whisper mendengar kata lain. Dengarkan barisnya; bila suaranya benar, tulis apa yang didengar Whisper di field `asr` baris itu di `vo/lines.json` (field ini disetel untuk suara edge-tts), lalu ulangi. Bila berhenti di **vo_timeline** ("too slow for the picture"): naikkan `EL_SPEED=1.15` (maks. 1.2) atau geser `START` di `audio/vo_timeline.py`.
2. Film lengkap (±20 menit di mesin ini, render 3D):

   ```sh
   TTS=elevenlabs sh films/kafekita/build.sh
   ```

   Hasil: `films/kafekita/kafekita_el.mp4` dan `kafekita_el_id.srt`, di −14 LUFS. Bandingkan dengan `TTS=edge` (atau dengan film asli di `C:\Project\lemo-opuscar\films\kafekita\kafekita.mp4`).
3. Bila ElevenLabs gagal: kode keluar 1 = konfigurasi (kunci kosong/ditolak, voice tidak ada di akun, model menolak `--lang`), 2 = jaringan, batas laju, kuota, atau error server. Pesan kesalahannya menyebut yang mana.

Catatan: subtitle dan gambar mengikuti waktu mulai tetap tiap kalimat (`START`), jadi suara yang lebih lambat dari Gadis perlu `EL_SPEED` lebih tinggi. Penggunaan suara ElevenLabs tunduk pada ketentuan akun Anda; perbarui `CREDITS` film (baris "Voice-over") bila versi ElevenLabs yang dipakai.
