# TREATMENT: "Kopi Kurang Sedap" (Swiss Motion Graphics, 45 s, vertikal 1080×1920, Bahasa Indonesia)

Topik: tiga tanda kopi seduhan sendiri kurang sedap (terlalu asam, terlalu pahit, hambar) dan satu kebiasaan yang memperbaikinya: seduh dengan resep tetap (rasio 1:15, air segar, biji segar). Nada: santai, seperti teman ngobrol. Narator: Genesius (ElevenLabs), speed 1.1. Tier **T1** (DIRECTOR.md §4).

## 1. Tiga struktur kandidat

1. **Peta rasa.** Grid film *bermakna*: sumbu tegak = ekstraksi (bawah asam, atas pahit), sumbu datar = kekuatan (kiri hambar, kanan pekat). Kotak tengah = "sedap". Satu titik oranye (secangkir kopi) adalah satu-satunya elemen yang tidak patuh grid: ia melayang ke zona asam, pahit, hambar, lalu tiga aturan resep menariknya kembali ke kotak tengah.
2. **Tiga cangkir sejajar.** Bingkai dibelah tiga sel sama besar (asam / pahit / hambar), tiap sel jadi poster kecil, lalu satu resep menyatukannya. Di bingkai vertikal 1080 px, tiga kolom terlalu sempit untuk angka besar.
3. **Jadwal seduh.** Grid 45 baris = 45 detik pagi hari; tiap tanda menempati satu blok baris. Jelas sebagai urutan, tetapi tidak menunjukkan *kenapa* rasa meleset.

**Dipilih: 1.** Grid bukan hiasan: ia adalah diagram yang benar (kekuatan × ekstraksi, seperti brewing control chart). Pengecualian gaya (§8 "The exception") jadi tokohnya: titik kopi yang meleset dari grid. Penonton melihat *di mana* kopinya salah, dan resep menjadi "programme" yang mengembalikannya.

## 2. Logline dan arc

*Secangkir kopi tersesat di peta rasa: terlalu asam, terlalu pahit, terlalu hambar. Satu kebiasaan, tiga aturan, membawanya pulang ke kotak "sedap".*

- **Hook (0–4 s):** angka **3** raksasa memenuhi bingkai, lalu ternyata hanya detail di pojok sebuah halaman.
- **Peta (4–10 s):** grid tumbuh dari satu titik; sumbu dan label masuk satu per satu, kotak "sedap" di tengah.
- **Tiga tanda (10–31 s):** titik oranye meluncur linear ke zona asam (01), pahit (02), hambar (03). Tiap zona diberi angka besar, nama tanda, dan baris catatan penyebabnya.
- **Kebiasaan (31–41 s):** satu bar hening penuh, lalu tiga aturan masuk sebagai baris resep (1:15 · air segar ±92–96 °C · biji ≤ 4 minggu, giling sebelum seduh). Setiap aturan menyentak titik selangkah ke tengah, dan zona salah dipotong pisau (knife cut).
- **Akhir (41–45 s):** titik masuk kotak "sedap", membaca "on grid"; grid lain tergunting habis, tinggal satu kata rata kiri: **sedap.**

## 3. Benchmark

- **Pelajari:** brewing control chart (kekuatan × ekstraksi) sebagai diagram yang dibaca orang awam; poster Swiss 1960-an untuk skala ekstrem dan rata kiri; identitas gerak modern untuk snap di ketukan.
- **Jangan ambil:** komposisi poster tertentu, demo gaya ini (aturan poster konser), atau film saya sebelumnya *Tanpa Tidur* (hitungan hari). Di sini grid adalah peta rasa, dan pengecualiannya berupa satu titik yang bergerak.

## 4. Naskah (rencana; ±15,5 karakter/detik, target ≥ 38,3 dtk ucapan = 85 % dari 45 dtk)

| # | Scene | Kalimat (subtitle) |
|---|---|---|
| 1 | Hook | Kopi seduhanmu rasanya kurang pas? Ada tiga tanda yang bisa kamu cek. |
| 2 | Peta | Bayangkan rasa kopi sebagai peta. Ke atas makin pahit, ke bawah makin asam, ke kiri makin hambar. |
| 3 | 01 asam | Tanda pertama: asam tajam, seperti jeruk muda. Kopinya kurang terseduh. |
| 4 | 01 asam | Biasanya gilingannya terlalu kasar, atau airnya kurang panas. |
| 5 | 02 pahit | Tanda kedua: pahit sampai lidah terasa kering. Kebalikannya, kopi terlalu lama terseduh, atau gilingannya terlalu halus. |
| 6 | 03 hambar | Tanda ketiga: hambar, seperti air berwarna. Kopinya terlalu sedikit, atau bijinya sudah lama. |
| 7 | Kebiasaan | Satu kebiasaan memperbaiki semuanya: seduh dengan resep yang sama. |
| 8 | Kebiasaan | Satu gram kopi untuk lima belas gram air, air segar yang baru mendidih, dan biji segar yang baru digiling. |
| 9 | Akhir | Kalau masih meleset, ubah satu hal saja. Selamat menyeduh. |

Panjang final disetel setelah suara Genesius diukur (`tools/narration_coverage.py`). Hindari awalan "ng-". Angka diucapkan: "satu banding lima belas", "sembilan puluh dua".

## 5. Sistem visual

- **Bingkai 1080×1920**: 6 kolom, margin 72 px, gutter 24 px, baseline 24 px. Paruh atas = halaman program (angka, nama tanda, catatan); paruh bawah = artefak (peta rasa 3×3 modul besar, tidak lebih: modul tebal punya massa, bukan grafik).
- **Warna:** halaman `#F2F0EA`, kertas `#FFFFFF`, tinta `#141414`, abu garis `#D9D6CF` / `#C4C0B8`, **sinyal oranye `#FF5A00`** (hanya titik kopi, dan label "sedap" di akhir).
- **Huruf:** satu keluarga OFL neo-grotesque (Inter, beberapa bobot), rata kiri, −2 % pada ≥ 90 px. Angka besar rata kiri secara optis.
- **Subtitle bagian dari tata letak:** kalimat narasi muncul kata per kata (clip-reveal, waktu dari Whisper) di kolom kiri, di bawah judul scene, sebagai label museum. Bukan bar di bawah.
- **Gerak:** dua kurva saja (`cubic-bezier(.7,0,.2,1)` untuk snap, linear untuk garis tumbuh dan titik kopi). Masuk = wipe/clip-reveal; hapus = knife cut. Tidak ada bounce dan fade.

## 6. Shot list (kamera 2D: pusat, skala, rotasi)

| # | Waktu | Gambar | Gerak kamera | Kenapa |
|---|---|---|---|---|
| 1 | 0–4 | "3" raksasa memenuhi bingkai | pull out (skala 6 → 1) sampai "3" jadi angka kecil di pojok halaman | hook skala ekstrem; "3" ternyata judul daftar |
| 2 | 4–10 | grid peta tumbuh dari satu titik, sumbu, label zona | terkunci (locked spread), garis tumbuh linear | sistem dibangun di depan mata |
| 3 | 10–16 | titik meluncur ke zona bawah; "01 asam" | push into zona bawah (skala 1,6) | detail satu modul |
| 4 | 16–23 | titik naik ke zona atas; "02 pahit" | pan tegak satu halaman | langkah berikutnya dalam sistem |
| 5 | 23–31 | titik ke zona kiri; "03 hambar" | pan datar ke kiri, satu kolom | tanda ketiga, arah ketiga |
| 6 | 31–41 | hening satu bar, lalu tiga baris resep; zona salah terpotong pisau | pull back ke peta utuh | programme diterapkan ke artefak |
| 7 | 41–45 | titik masuk "sedap"; grid tergunting; kata "sedap." rata kiri | terkunci, lalu sedikit push ke kata | penutup: satu kata di pojok |

Native moves: grid bermakna, pengecualian (titik kopi), knife cut, skala ekstrem, snap = beat.

## 7. Cue map

120 BPM, 1 ketukan = 0,5 s, 1 bar = 2 s. Marimba + vibrafon (VCSL) dengan pola ostinato, kick sintetis, bass.
- 0–4: hanya pulsa marimba tipis + "thunk" angka 3.
- 4–10: kick masuk; setiap garis grid = satu not glockenspiel (kolom → nada).
- 10–31: pola penuh; setiap zona baru = satu instrumen ditambah (asam: vibrafon tinggi, pahit: bass rendah, hambar: pola ditipiskan).
- ~31: **hard stop**, satu bar hampir hening (hanya suara narator); resep masuk di downbeat berikutnya dengan pola lengkap.
- 41–45: akord terakhir ditahan; ketika titik mendarat di "sedap", satu ketukan glockenspiel.
- Foley cetak: clack letterpress tiap snap, "snick" guillotine tiap knife cut, thunk angka besar, desis pena untuk garis tumbuh. Titik kopi satu-satunya yang "bernyanyi" (sinus glide halus mengikuti posisinya).

## 8. Tata suara

| Bagian | Ambience | Foley | Musik |
|---|---|---|---|
| Hook | ruang kering | thunk angka | pulsa marimba |
| Peta | – | desis garis, clack | kick + glock per garis |
| Tiga tanda | – | glide titik, clack angka | pola penuh, satu instrumen per tanda |
| Kebiasaan | – | snick pisau per aturan | hard stop → pola penuh |
| Akhir | – | satu felt thump saat mendarat | akord ditahan |

Mix: suara ≥ 6 dB di atas musik, musik di-duck ±10 dB di bawah suara, −14 LUFS.

## 9. Fakta (lihat FACTS.md)

Rasio 1:15–1:17 umum untuk seduh manual (standar SCA Golden Cup ±55 g/L ≈ 1:18); suhu air 90–96 °C; biji paling enak ±1–4 minggu setelah sangrai, digiling tepat sebelum diseduh; asam ↔ kurang terekstraksi, pahit ↔ terlalu terekstraksi, hambar ↔ terlalu encer atau biji basi.
