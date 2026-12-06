# TREATMENT: "KafeKita" (Tabletop App Flythrough, 40 s, vertikal 1080×1920, Bahasa Indonesia)

Produk: KafeKita, sistem pemesanan menu kafe lewat QR code atau tap NFC (menu muncul di HP, pilih, bayar, pesanan langsung ke dapur; tanpa antri, tanpa panggil pelayan). Target: pemilik kafe yang mau modernisasi, dan pelanggan yang mau cepat.

## 0. Kenapa gaya ini

Dua gaya yang diminta: Mascot Screencast dan Tabletop App Flythrough. **Dipilih: Tabletop.**
- Cerita KafeKita terjadi **di atas meja**, jadi "meja" harus jadi dunia film. Kartu kertas = meja kafe, tent card QR, HP, dapur.
- Masalah (antri lama, pelayan susah dipanggil) bisa **dipentaskan** oleh tokoh voxel; di Screencast masalah hanya bisa diceritakan.
- Kartu HP berbentuk potret memenuhi bingkai 1080×1920 saat kamera naik ke tampak atas, jadi antarmuka terbaca besar.
- Satu take tanpa potongan cocok untuk "scan → pilih → bayar → dapur" sebagai satu rute.
Catatan: tampilan aplikasi KafeKita (menu, tombol) tidak diberikan sehingga **saya rancang sendiri** secukupnya, hanya fitur yang disebutkan brief: menu, keranjang, bayar, pesanan masuk dapur. Nama menu dan harga adalah contoh.

## 1. Tiga struktur kandidat

1. **Sebelum / sesudah berurutan.** Cara lama 0–9 s, lalu KafeKita 9–36 s. Rapi, tetapi penonton menunggu 9 detik sebelum produk muncul.
2. **Balapan dua sisi.** Meja dibelah: kiri cara lama, kanan KafeKita, dua pelanggan memesan bersamaan. Jelas, tapi 1080 px lebar vertikal terlalu sempit untuk dua rute, dan tiap sisi jadi kecil.
3. **Satu pesanan menempuh rute, dengan cara lama sebagai bayangan.** Pembuka: jam antrean berlari (hook), pelanggan melambai ke pelayan yang lewat (masalah, 7 detik). Lalu tent card QR *menghantam* meja (titik balik) dan satu pesanan menempuh rute vertikal: meja → HP → dapur → kembali ke meja sebagai segelas kopi. Penutup: tarik mundur ke seluruh meja; di ujung jauh antrean lama masih membeku.

**Dipilih: 3.** Hook langsung (jam yang berlari), masalah cepat, produk dalam rute bersih yang searah dengan bingkai vertikal (depan → belakang = meja → HP → dapur). Antrean yang membeku di ujung meja jadi gema penutup: kontras tanpa perlu dua sisi.

## 2. Logline dan arc

*Satu cangkir kopi: lewat antrean ia butuh dua puluh menit; lewat sebuah QR di meja, ia menempuh rute dari HP ke dapur dan kembali tanpa ada yang berteriak.*

- **Setup (0–7 s):** jam antrean berlari, pelanggan melambai, pelayan lewat.
- **Turn (7–10 s):** tent card QR dihantamkan ke meja (satu-satunya "slam" film, dengan ring aksen).
- **Rute (10–27 s):** scan, menu naik dari kartu, pilih, bayar (stempel LUNAS), kubus data berlari ke dapur, bel berdenting, kopi kembali ke meja.
- **Penutup (27–40 s):** manfaat untuk pemilik kafe dan pelanggan, pull back ke seluruh meja, kartu judul jatuh: **KafeKita**, "Scan · Pesan · Santai".

## 3. Benchmark

- **Pelajari:** tur desktop satu-take (jendela diletakkan rata sebagai tempat, pemandu kecil), fotografi mainan makro (matahari rendah hangat, bayangan panjang), serta urutan "kamera naik untuk membaca layar".
- **Jangan ambil:** karakter, tata letak, ikon, atau musik film mana pun; juga tidak demo gaya ini (kucing/foto, rute antar HP).

## 4. Naskah (percakapan, seperti ngobrol)

Angka dan istilah: "QR code", "NFC", "HP" diucapkan seperti orang Indonesia sehari-hari.

| # | Mulai | Kalimat (subtitle) |
|---|---|---|
| 1 | 0.4 | Cuma beli kopi, kok antre 20 menit? |
| 2 | 3.5 | Panggil pelayan? Lewat aja. |
| 3 | 7.0 | Makanya ada KafeKita. |
| 4 | 9.3 | Di meja ada QR. Atau tap NFC. |
| 5 | 13.5 | Scan, menu muncul. Pilih, bayar, selesai. |
| 6 | 19.0 | Pesanan langsung ke dapur. Tanpa antre. |
| 7 | 23.5 | Punya kafe? Saatnya modernisasi. Pelanggan? Duduk manis. |
| 8 | 33.5 | KafeKita. Scan, pesan, santai. |

Waktu di atas adalah waktu final (suara jadi: Gadis, edge-tts, +18 %; semua kalimat lolos cek Whisper). Hook: pertanyaan tentang pengalaman yang dikenal semua orang (antri untuk kopi). CTA: ajakan langsung ke dua target, lalu nama + tiga kata terakhir.

## 5. Meja, kartu, tokoh

- **Palet:** *Cool grey and amber* (makanan/logistik): kertas `#e5e9ed`, titik `#c8cfd7`, kartu `#fdfdfc`, tinta `#20252b`, aksen amber `#e8890c` untuk apa yang penting sekarang (rute, QR, tombol bayar, kata kunci). Dukungan: teal `#2f8fb0`, plum `#8a5a9e`, krem `#f4e3b5`. **Merah hanya untuk masalah** (tanda seru pelanggan, jam antrean), **hijau hanya untuk sukses** (LUNAS, pesanan siap).
- **Tata letak (z = arah rute, dari depan ke belakang):** kartu JAM ANTREAN dan kartu MEJA 7 di depan; HP di tengah; kartu DAPUR di belakang. Antrean lama (kartu KASIR dengan 3 pelanggan abu-abu) di sisi kiri jauh, terlihat lagi di wide akhir.
- **Tokoh voxel (sprite piksel):** *Pelanggan* (hangat, jingga-krem, topi kecil), *Pelayan* (teal, nampan), *Koki* (plum, topi koki), tiga *pelanggan antre* (abu-abu kebiruan). Properti voxel: cangkir kopi, bel, tanda seru, tent card (bukan voxel: slab kertas berdiri).
- **Barang meja:** pena, sticky note, cangkir kosong, earbud di tepi (lapis depan/belakang).
- **Cap judul:** semua teks cetak Indonesia, satu bahasa per baris (tidak ada tumpukan dua bahasa).

## 6. Shot list (satu take, tanpa potongan)

| # | Waktu | Bingkai | Gerak | Alasan |
|---|---|---|---|---|
| 1 | 0–3.3 | macro rendah pada kartu jam yang angkanya berlari 00:00 → 20:00, antrean voxel melompat satu langkah di belakangnya | glide + orbit pelan | hook: angka merah besar terbaca di thumbnail; antrean memberi skala |
| 2 | 3.3–7 | whip ke MEJA 7: pelanggan melambai, pelayan lewat dengan nampan, tanda seru merah | whip lalu hold | masalah, jelas dalam satu pandang |
| 3 | 7–9.6 | tent card QR jatuh ke meja, ring aksen, kamera menahan guncangan | **hold with shake** | titik balik; judul sebagai objek di meja |
| 4 | 9.6–13 | pelanggan mengangkat HP ke QR (ring pindai menyapu), kartu HP naik ke depan | macro, lalu dorong | "scan / tap NFC" |
| 5 | 13–18 | naik ke hampir tampak atas pada kartu HP (60–65°): daftar menu muncul berurutan, keranjang naik, tombol Bayar ditekan, stempel LUNAS | **rise to read** | antarmuka harus terbaca; lima baris menu cukup |
| 6 | 18–24 | kubus data berlari dari HP ke kartu DAPUR; bel terbang membawa banner; koki pop | **ride along** (rendah di belakang bel/kubus), lalu whip | pesanan langsung masuk dapur, "tanpa antri" |
| 7 | 24–33.5 | koki menaruh cangkir, cangkir melompat balik ke meja 7 (reverse pop jadi pesanan siap), pelanggan senang; pesanan lain bertambah di layar dapur | glide, lalu mulai tarik mundur | manfaat pemilik (dapur menerima pesanan) dan pelanggan (duduk manis) |
| 8 | 33.5–40 | **curtain call**: seluruh meja, antrean lama masih membeku di kiri jauh; semua tokoh melompat sekali; kartu judul jatuh di ruang kosong | pull back | gema: yang diam di ujung adalah cara lama |

Gerak kamera berbeda: glide/orbit, whip, hold-with-shake, rise, ride-along, pull-back (enam).
**Signature shot:** tent card QR yang menghantam meja pada jeda tepat setelah keheningan (bagian 3), lalu seluruh rute terbuka.

## 7. Beat sheet dan cue map (120 bpm, 1 bar = 2 s, 20 bar)

| Bar | Waktu | Aksi | Musik |
|---|---|---|---|
| 1–2 | 0–4 | jam berlari, antrean maju satu langkah | hanya shaker + kick samar; **tanpa melodi** (suasana tegang) |
| 3–4 | 4–8 | whip ke meja; pelanggan melambai; pelayan lewat | marimba nada rendah menggantung, tak ada kick |
| 4 (6.5–7.0) | | **hampir hening**: semua berhenti, hanya jam berdetak | **keheningan 1** |
| 4/5 | **7.0** | tent card menghantam meja (downbeat) | **marimba tema penuh + kick + clap** masuk pada slam |
| 5–7 | 8–14 | scan, kartu HP naik, menu muncul | tema, bass plucked |
| 8–9 | 14–18 | pilih dan bayar | musik menipis untuk suara; pop marimba per baris menu |
| 9–12 | 18–24 | kubus data berlari, bel, banner, koki | kick + hat 16, bass berjalan |
| 12–16 | 24–32 | cangkir kembali, pesanan lain masuk | tema penuh, vibrafon di bawah nada panjang |
| 16–17 | 32–34 | pull back; semua melompat sekali | tema mencapai puncak |
| 17.5 | 34.5 | kartu judul jatuh | **keheningan 2**: satu thump felt, lalu akord terakhir bertahan sampai 40.0 |

## 8. Tabel desain suara

| Bagian | Ambience | Foley | Musik |
|---|---|---|---|
| 0–7 | dengung kafe samar, denting sendok jauh | tick jam, hop antrean (tick), whoosh whip, kursi bergeser | shaker + kick samar, marimba rendah |
| 7 | **hening** setengah detik | slam tent card (thump rendah + remah), ring | slam = downbeat, tema masuk |
| 7–18 | ruang meja | pop marimba + sweep naik, ping pindai, klik kunci/tap, stempel (thump + remah), ding bayar | tema, bass, claps |
| 18–27 | – | kubus data (tick cepat), whoosh ride-along, bel (dua nada akord), banner jatuh (slap kertas) | kick + hat |
| 27–40 | dengung kafe hangat | landing felt, cangkir diletakkan (thock), loncatan curtain call | tema, vibrafon; di 34.5 hening sesaat; akord akhir |

Sound as transition (J/L-cut): tick jam dari bagian 1 berlanjut ke dalam keheningan di 6.5; suara "ding" bel 17.9 mendahului kata "dapur" pada kalimat 6.

## 9. Subtitle dan judul

Satu kalimat per cue, bar tinta 72% di tengah bawah (64 px dari tepi), satu baris teks Indonesia tebal ±44 px (bingkai vertikal 1080 lebar: bila kalimat panjang, dua baris pendek); tanpa terjemahan. Teks di dunia hanya kata kunci dan angka: kepala kartu ("JAM ANTREAN", "MEJA 7", "DAPUR"), menu, harga, "LUNAS", "PESANAN MASUK", dan kartu judul: **KafeKita** + "Scan · Pesan · Santai".

## 10. Catatan hasil akhir

- Naskah dipangkas dari rancangan awal (suara Indonesia ternyata lebih panjang dari perkiraan): total ucapan ±29 s dari 40 s. "antri" ditulis "antre" (ejaan baku, dan lebih jelas bagi TTS).
- Jam antrean menjadi **papan jam berdiri** (merah di atas gelap) supaya terbaca dari kamera rendah; ia terus berdetak sampai 20:37 di ujung film, antrean abu-abu tidak pernah maju.
- Keheningan: 6.3-7.0 s (hanya detak jam) sebelum slam, dan 32.9-33.9 s (hanya suara) sebelum kartu judul jatuh.
- Skor hanya memakai sampel VCSL (CC0) + kick dan bass sintetis; tanpa drum kit CC BY.
- Bingkai 1080x1920: subtitle di 230 px dari bawah, subjek kamera digeser 330 px ke atas supaya tidak tertutup UI Reels/Shorts.
- Menu, harga, nomor pesanan: contoh. Logo KafeKita: stand-in huruf, bukan logo resmi. QR di tent card dekoratif (bukan kode yang berfungsi).
