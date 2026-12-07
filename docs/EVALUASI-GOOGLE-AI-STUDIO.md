# Evaluasi: Google AI Studio di pipeline AnimasiKita

*7 Desember 2026 · untuk review owner · kode tidak diubah.* Fakta Google di bawah diambil dari dokumentasi dan pricing AI Studio yang dibaca hari ini, ditambah beberapa sumber sekunder (ditandai). Model dan harga Google berganti cepat tahun ini, jadi cek ulang sebelum memutuskan.

**Ringkasnya:** pertahankan Claude Code dan render deterministik sebagai inti. Gemini hanya layak lewat uji banding terukur di belakang adapter. Veo hanya layak untuk shot pendukung tanpa teks atau UI.

## Pendekatan A: Gemini API menggantikan `claude -p`

**Bukan drop-in replacement.** Wizard tidak memanggil "model". Wizard memanggil *agent harness* lengkap, dan semua fitur di bawah ini dipakai langsung oleh `app/electron/main.cjs` dan `lib/agent.cjs`:

| Yang dipakai wizard dari `claude -p` | Gemini API (`@google/genai`) | Gemini CLI (`gemini -p`) |
|---|---|---|
| Loop agent dengan tool Bash/Read/Write/Edit/Grep | tidak ada, harus dibangun sendiri (eksekusi tool, sandbox, izin) | ada |
| `--permission-mode`, `--allowedTools`/`--disallowedTools` (blok `git push`) | harus dibuat sendiri | ada padanannya, flag berbeda (belum diverifikasi) |
| `--output-format stream-json` → log live | streaming token, tanpa event tool | `stream-json` ada, skema event berbeda (perlu formatter baru) |
| `--resume <sesi>` setelah kuota habis | tidak ada | belum terverifikasi |
| CLAUDE.md → AGENTS.md dimuat otomatis | dikirim manual sebagai prompt | lewat GEMINI.md |
| `auth status` → langganan Pro, tanpa API key | API key berbayar per token | API key atau login Google; dukungan headless untuk login langganan tidak tertulis di dokumentasi |

Gemini API mentah berarti menulis ulang agent harness, dan itu proyek tersendiri. Yang realistis adalah Gemini CLI di balik adapter "agent provider" di wizard: perintah, argumen, formatter log, status login, dan resume. Ada dua risiko platform:

- Satu sumber menyebut Gemini CLI akan diganti "Antigravity CLI" untuk pengguna gratis dan Google One. Ini belum terverifikasi.
- ID model Veo 3.1 preview sudah dimatikan 22 Okt 2026 dan diarahkan ke model lain. Model Google sedang sering berganti.

**Biaya.** Saat ini agent film berjalan di kuota langganan Pro, jadi biaya per film nyaris nol. Kendalanya kuota: run pertama terhenti karena batas 5 jam. Dengan Gemini API, setiap token ditagih. Model teratas di pricing AI Studio hari ini $1,5–4 per 1 juta token input dan $7,5–20 per 1 juta token output. Satu run agent film membaca ulang konteks besar puluhan kali; contohnya `biji-kopi-tetap-segar`: 693 + 1552 dtk, dengan puluhan langkah. Biaya per film baru bisa diketahui dengan mengukurnya, dan bisa lebih mahal dari langganan.

**Data.** Tier gratis AI Studio dan Gemini API memakai prompt dan output untuk melatih produk Google, dan bisa dibaca reviewer manusia. Rencana kampanye dan UI KafeKita yang belum rilis tidak boleh lewat tier gratis. Gunakan hanya tier berbayar.

**Kualitas kode Three.js/Canvas.** Saya tidak bisa menjamin kualitas Gemini dari ingatan, dan angka benchmark publik saling bertentangan antar-harness. Yang pasti:

1. Pedoman repo sekitar 11.500 kata (AGENTS, DIRECTOR, TECHNIQUE, core/README, STYLE kafekita-flat). Isinya sebagian besar prosa yang tidak bergantung model. Tapi workflow-nya menyebut alat khusus Claude, seperti `AskUserQuestion`, `SKILL.md`, dan `CLAUDE.md`. Semua film terakhir dikalibrasi dengan Claude, misalnya aturan anti-abstrak dan narasi T1.
2. Penentu kualitas sebenarnya adalah pemeriksaan yang tidak bergantung model: `narration_coverage.py`, `readcheck.mjs`, `asr_check`, dan look frames terhadap STYLE.md. Jadi perbandingan bisa diukur, tidak perlu ditebak.

**Autentikasi headless dari Node.js** (bila diuji):

- `npm i @google/genai`, lalu `new GoogleGenAI({})`, yang membaca `GEMINI_API_KEY` dari env.
- Video: `ai.models.generateVideos(...)`, lalu polling `ai.operations.getVideosOperation(...)`, lalu `ai.files.download(...)`.
- Untuk Vertex AI: `new GoogleGenAI({ vertexai: true, project, location })` dengan Application Default Credentials.
- Perlakukan kuncinya sama seperti kunci ElevenLabs: baca dari env user atau HKCU, kirim hanya ke child process, tidak pernah masuk UI, log, atau file. Tolak tier gratis.

**Pro/kontra untuk KafeKita:**

- **Pro:** bisa menambal saat kuota Pro habis; harga Flash murah untuk langkah ringan (padanan "Buatkan 3 topik").
- **Kontra:** butuh adapter dan uji ulang semua pengaman; biaya per token tidak pasti; tidak ada `--resume` yang terverifikasi; pedoman dan kalibrasi saat ini untuk Claude; platform sedang berganti.

## Pendekatan B: Veo menghasilkan MP4 langsung

**Kemampuan (dokumentasi AI Studio):**

- klip 4, 6 atau 8 dtk, 24 fps; 720p, 1080p atau 4K; 9:16 didukung;
- audio dibuat otomatis;
- maksimal 3 gambar referensi, atau frame awal/akhir (tidak bisa keduanya dalam satu permintaan);
- perpanjangan +7 dtk per langkah sampai sekitar 148 dtk, hanya 720p;
- semua video ber-watermark SynthID;
- latensi 11 dtk sampai 6 menit;
- dokumentasi tidak menyebut apa pun soal keakuratan teks di layar.

Harga menurut sumber sekunder (April 2026): Veo 3.1 sekitar $0,40/dtk, Fast $0,10–0,12/dtk, Lite $0,05–0,08/dtk. Satu iklan 30 dtk butuh 4 klip × 8 dtk, sekitar $3 per percobaan di tier Fast. Murah per percobaan, tapi tidak ada jaminan berapa percobaan sampai benar.

**Terhadap tiga syarat "harga mati":**

| Syarat KafeKita | Veo | lemo (kode → render) |
|---|---|---|
| Teks persis: "Ketik kafekita di kolom komentar" | tidak dijamin, salah satu huruf saja berarti ditolak; teks Bahasa Indonesia lebih berisiko | persis, sesuai string; dicek `readcheck` |
| Alur presisi: scan QR → catatan di tablet dapur → bayar QRIS | setiap klip dibuat terpisah; urutan sebab-akibat antar-klip tidak dijamin | satu timeline; setiap langkah diikat ke baris narasi |
| UI aplikasi KafeKita yang benar | model mengarang UI; layar asli harus ditempel di pasca-produksi (tracking) | UI dibangun dari komponen yang sama, persis |
| Konsistensi karakter dan prop | sebagian (3 referensi); masih bisa bergeser antar-klip | sama 100 % (rig dan prop di kode) |
| Logo QRIS dan merek | risiko logo palsu atau melenceng (masalah kepatuhan) | aset resmi, posisi tetap |
| Suara Genesius, subtitle, coverage T1 | audio Veo tidak bisa diatur; harus dibisukan lalu dimix ulang, waktunya tidak terikat narasi | timeline dari VO; subtitle ≥ ucapan + 0,6 dtk; coverage PASS |

**Yang hilang bila pindah ke generatif:**

- Determinisme: input sama berarti frame sama, sehingga bug bisa direproduksi.
- Suntingan kecil yang murah: ganti satu kata berarti build ulang, bukan *re-roll* seluruh klip dengan hasil acak.
- Pemeriksaan otomatis (coverage, readcheck, ASR) atas apa yang tampil.
- Riwayat git sebagai sumber kebenaran.
- Spesifikasi 1080×1920 30 fps (Veo 24 fps; perpanjangan hanya 720p).
- Gaya KafeKita Flat yang konsisten antar-film.
- Biaya per film yang bisa diprediksi.
- Kemampuan render offline.
- Hak atas aset yang jelas: SynthID dan label "AI-generated" ikut di video iklan.

**Tempat Veo masih berguna:** shot suasana tanpa teks atau UI (kopi dituang, kafe ramai) sebagai pelat latar, dengan teks, UI dan narasi tetap dilapisi deterministik di atasnya. Juga untuk moodboard atau konsep sebelum treatment. Untuk gaya flat-vector, campuran ini akan terasa tidak serasi, jadi cocoknya hanya untuk format live-action.

## Rekomendasi

1. **Jangan ganti inti.** Claude Code dan render deterministik tetap dipakai. Hanya pendekatan ini yang memenuhi "akurasi teks, UI, dan alur adalah harga mati", dan keakuratannya diperiksa mesin di setiap build.
2. **Pendekatan A: tunda, lalu ukur.** Bila kuota Pro menjadi hambatan nyata, buat adapter "agent provider" di wizard dan jalankan uji banding dengan satu brief yang sama (misalnya brief 30 dtk biji kopi). Ukur:
   - coverage dan readcheck PASS pada percobaan pertama;
   - jumlah perbaikan manual;
   - waktu;
   - biaya per film (tier berbayar saja).

   Putuskan dari angka. Sementara itu, langkah ringan bisa memakai model murah: sudah dilakukan untuk topik dengan sonnet.
3. **Pendekatan B: tolak untuk konten fitur.** Uji terbatas boleh untuk shot latar tanpa teks, dengan anggaran per percobaan dan tier berbayar.
4. **Untuk kecepatan, hambatan yang terukur ada di tempat lain.**
   - Agent film: sekitar 37 menit plus jeda kuota.
   - Build Final: 925 dtk. Gunakan Draft (`SUBF=4`) untuk review dan Final sekali di akhir.
   - Suara: cache ElevenLabs sudah membuat render ulang gratis.

   Template brief per jenis iklan KafeKita (QR → tablet → QRIS) juga akan memangkas waktu agent lebih besar daripada mengganti model.

*Sumber:* dokumentasi Veo dan pricing di aistudio.google.com/docs; Gemini API Additional Terms (ai.google.dev/gemini-api/terms); headless dan automation Gemini CLI (geminicli.com/docs); harga Veo dari the-decoder.com dan wavespeed.ai (sekunder); benchmark dari vals.ai dan tbench.ai (antar-harness, tidak sebanding langsung).
