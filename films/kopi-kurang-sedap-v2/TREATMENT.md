# TREATMENT: "Kopi Kurang Sedap?" v2 (look KafeKita v2, 45 s, vertikal 1080×1920, 30 fps, Bahasa Indonesia)

Topik: tiga tanda kopi seduhan rumah yang kurang sedap (terlalu asam, terlalu pahit, hambar) dan satu kebiasaan yang memperbaiki ketiganya: rasio 1:15, air 92–96 °C, biji ≤ 4 minggu setelah sangrai yang digiling segar. Penonton: orang yang mulai menyeduh kopi sendiri di rumah.

## 0. Look: sama persis dengan KafeKita v2 (bukan style baru)

Mesin dan bahasa visual disalin dari `films/kafekita/src/` (tidak diresmikan sebagai style): satu take di atas alas kertas bertitik di meja kayu ek terang, matahari pagi rendah dari kiri belakang dengan bayangan panjang, DOF ringan, bloom tipis, grade hangat, kamera rig dengan guncangan kecil pada benturan, subtitle putih tebal (Manrope) di plate gelap membulat di bawah. Palet KafeKita: kertas `#e5e9ed`, kartu `#fdfdfc`, tinta `#20252b`, **amber `#e8890c` untuk yang penting sekarang**, teal `#2f8fb0`; **merah hanya untuk masalah, hijau hanya untuk berhasil**. Tokoh: manusia flat-vector (`people.js`, outline tinta `#1c1612`, isi warna rata hangat), bukan voxel. Props: benda 3D membulat (RoundedBox, silinder/lathe membulat) dengan material yang terkena cahaya, seperti props voxel KafeKita.

## 1. Tiga struktur kandidat

1. **Tiga cangkir berjajar.** Tiga cangkir di meja, figur mencicipi satu per satu, lalu resep. Rapi, tapi tiga cangkir yang sama terlihat identik di thumbnail; perbedaannya hanya di wajah, dan penyebabnya tidak punya tempat.
2. **Laboratorium seduh.** Meja penuh alat sejak awal; tiap tanda ditunjukkan dengan mengulang seduhan yang salah. Paling "benar", tapi tiga kali proses seduh tidak muat di 45 detik; aksi giling/tuang yang penting di akhir jadi kehilangan kesegarannya.
3. **Satu bar kopi rumah, satu cangkir, tiga seruput, lalu satu seduhan benar.** Figur berdiri di balik bar kopi kecil di atas meja. Tiap seruput memicu satu reaksi (wajah + gestur), dan **penyebabnya muncul sebagai benda di bar** di sebelah cangkir (gilingan kasar + termometer ketel rendah; bubuk halus + timer lama; sendok setengah isi + kantong biji tua berdebu). Lalu cangkir disingkirkan, alat-alat "pop" ke bar, dan satu seduhan benar dijalankan sebagai aksi: timbang → giling → tuang → uap → seruput. Penutup: wajah puas, kartu judul jatuh di meja.

**Dipilih: 3.** Reaksi tetap jadi pusat (wajah besar di bingkai vertikal), penyebab tampil sebagai benda konkret, dan satu seduhan benar di akhir menjadi "resep yang ditonton", bukan daftar aturan. Satu bar, satu figur, satu take: cocok dengan grammar KafeKita.

## 2. Logline dan arc

*Satu seruput bisa bilang banyak: asam, pahit, atau hambar. Satu kebiasaan kecil di meja (menimbang, menggiling, menuang) membuat seruput berikutnya pas.*

- **Hook (0–3,2):** figur menyeruput, berhenti, tanda tanya. "Kopimu rasanya kurang pas?"
- **Tiga tanda (3,3–20,3):** asam (wajah mengerut, bahu naik, menggigil), pahit (lidah keluar, kepala geleng, tangan mengipas), hambar (mulut datar, mata setengah, angkat bahu). Penyebab muncul di bar sebagai benda.
- **Belokan (20,3–24,4):** cangkir lama disingkirkan, alat seduh pop ke bar satu per satu.
- **Resep sebagai aksi (24,4–41,2):** kantong biji "disangrai 2 minggu lalu" ✓, timbang 20 g, giling di gilingan tangan (biji utuh → bubuk sedang), tuang dari ketel leher angsa 94 °C sampai timbangan 300 g · 1:15.
- **Penutup (41,2–45):** uap mengepul, seruput, wajah puas + lengan terangkat; kartu judul jatuh di meja.

## 3. Benchmark

- **Pelajari:** iklan alat seduh tampak samping (gerak tuang spiral, angka timbangan yang naik), fotografi mainan makro (matahari rendah, bayangan panjang), reaksi wajah kartun sederhana (mata > <, lidah keluar).
- **Jangan ambil:** karakter, tata letak, logo, atau musik film mana pun; juga bukan cerita KafeKita (antrean, QR, dapur).

## 4. Naskah (percakapan; tanpa kata berawalan "ng-")

Tier T1 (DIRECTOR.md §4): setiap scene bernarasi, coverage ≥ 85 %, jeda tanpa narasi ≤ 1,5 dtk, subtitle tampil ≥ ucapan + 0,6 dtk (ditahan sampai baris berikutnya). Suara: ElevenLabs Genesius, kecepatan 1.1 (±15,6 karakter/dtk). Lima baris pertama sama persis dengan baris yang sudah tersimpan di cache dari film kopi sebelumnya (tidak memakai kredit ulang).

| # | Scene | Jangkar | Subtitle (yang diucapkan, bila beda) |
|---|---|---|---|
| v1 | S1 seruput pertama | 0,15 | Kopimu rasanya kurang pas? Cek tiga tanda ini. |
| v2 | S2 asam | 3,35 | Pertama, asam tajam: gilingan terlalu kasar, atau air kurang panas. |
| v3 | S3 pahit | 8,85 | Kedua, pahit sampai lidah kering. Gilingan terlalu halus, atau diseduh terlalu lama. |
| v4 | S4 hambar | 14,6 | Ketiga, hambar seperti air berwarna. Kopinya terlalu sedikit, atau bijinya sudah lama. |
| v5 | S5 belokan | 20,35 | Kabar baiknya, satu kebiasaan memperbaiki semuanya. Ini resepnya. |
| v6 | S6 biji + timbang | 24,45 | Pakai biji yang disangrai maksimal 4 minggu lalu. Timbang 20 gram. (*empat*, *dua puluh*) |
| v7 | S7 giling | 29,9 | Giling tepat sebelum diseduh, sedang seperti pasir. |
| v8 | S8 tuang | 33,8 | Tuang air 92–96 °C sampai 300 gram: satu banding lima belas. (*sembilan puluh dua sampai sembilan puluh enam derajat*, *tiga ratus*) |
| v9 | S9 seruput + judul | 41,5 | Hangat, harum, pas. Selamat menyeduh! |

Perkiraan: ±612 karakter ucapan → ±39 dtk dari 45 (±87 %). Waktu final ditulis `tools/timeline.py` dari durasi suara yang sebenarnya.

## 5. Dunia, tokoh, props

- **Bar kopi rumah:** balok kayu ek membulat (lebar 0,62, tinggi 0,07) di tengah alas bertitik. Figur berdiri di belakangnya (terlihat dari pinggang ke atas), alat-alat di atas bar, di depan dadanya.
- **Figur:** satu orang, kaus amber (yang penting sekarang), celana cokelat, rambut gelap, kulit hangat. Dari `people.js` KafeKita, ditambah: kepala yang bisa miring/geleng, lengan yang bisa meraih titik di dunia (IK satu ruas, sedikit elastis), alis, dan ekspresi: mata titik / mata memicing (> <) / mata senang (∩) / mata setengah; mulut senyum / datar / "o" mengerut / cemberut dengan lidah keluar.
- **Tanda masalah (merah, hanya di scene tanda):** garis getar tinta di sekitar kepala (asam), awan kecil gelap (pahit), "?" tinta (hook). Merah hanya pada jarum termometer rendah dan angka timer lama.
- **Props kopi (semua 3D, terlihat jelas):** cangkir keramik dengan kopi (warna cairan berubah: cokelat normal, pucat untuk hambar), uap (pita putih berkelok yang naik), biji kopi utuh (elips dengan alur tengah), bubuk hasil giling (tumpukan butir: kasar / sedang / halus), gilingan tangan (badan silinder kayu-logam, engkol, kenop), ketel leher angsa (badan bulat, leher S, tutup dengan termometer bulat), dripper V60 (kerucut berusuk) di atas server kaca di atas timbangan digital (layar angka), sendok takar, kantong biji (label tanggal sangrai), cawan kecil untuk penyebab, timer dapur.

## 6. Shot list (satu take, tanpa potongan)

| # | Waktu | Bingkai | Gerak | Alasan |
|---|---|---|---|---|
| S1 | 0–3,3 | medium figur di balik bar, cangkir beruap | glide masuk pelan | hook: seruput + "?" terbaca di thumbnail |
| S2 | 3,3–8,8 | close-up wajah (asam), lalu turun ke cawan gilingan kasar + termometer 80 °C | push-in, tilt turun | reaksi dulu, penyebab menyusul suara |
| S3 | 8,8–14,6 | close-up wajah (pahit, lidah), lalu ke bubuk halus + timer 6:00 | whip pendek ke kanan, tilt | ritme sama, sisi berbeda |
| S4 | 14,6–20,3 | wajah datar + angkat bahu, lalu sendok setengah isi + kantong 3 bulan | orbit pelan ke kiri | hambar: gerak paling malas |
| S5 | 20,3–24,4 | medium lebar bar: cangkir disingkirkan, alat pop satu per satu | pull back | belokan |
| S6 | 24,4–29,8 | kantong segar (label ✓ 2 minggu) → sendok ke mangkuk di timbangan, layar 0 → 20,0 g | rise to read | angka timbangan terbaca |
| S7 | 29,8–33,7 | gilingan tangan: engkol berputar, bubuk jatuh, biji utuh di sebelah bubuk | ride along rendah | biji utuh vs bubuk |
| S8 | 33,7–41,2 | ketel menuang ke V60; termometer 94 °C di pita hijau; layar 0 → 300 g, "1:15" | hold, lalu naik pelan | aksi tuang + angka |
| S9 | 41,2–45 | uap mengepul, seruput, wajah puas; kartu judul jatuh di alas | pull back | penutup |

Gerak kamera berbeda: glide, push-in, whip, orbit, pull back, rise, ride along, hold.
**Signature shot:** aliran air dari leher angsa yang melingkar di V60 sementara angka timbangan naik ke 300 g.

## 7. Cue map (gambar mengikuti suara)

- Reaksi tiap tanda mulai 0,2–0,4 dtk sebelum kata tandanya ("asam", "pahit", "hambar"), penyebab pop di bar tepat sebelum kata penyebabnya.
- Pop alat (S5) pada ketukan musik; label kantong terbaca sebelum "maksimal empat minggu"; angka 20,0 g tercapai saat "dua puluh gram"; engkol berputar sepanjang v7; 300 g dan "1:15" tercapai saat "satu banding lima belas"; kartu judul mendarat setelah "pas".

## 8. Suara

| Lapis | Isi |
|---|---|
| Narasi | Genesius, ElevenLabs, 1.1; suara memimpin |
| Musik | skor asli (VCSL CC0: marimba, vibrafon, glockenspiel, shaker) yang hangat; tiga tanda dengan akor menggantung, belokan dengan tema penuh; ≥ 6 dB di bawah suara di setiap baris |
| Foley | seruput, denting cangkir, pop alat, biji jatuh, gilingan berderak, air menuang, bip timbangan, desis uap, kartu judul mendarat |
| Loudness | −14 LUFS terintegrasi, true peak ≤ −1 dBTP |

## 9. Teks di layar

- Subtitle: Manrope 800 46 px putih di plate gelap membulat (bawah, aman dari UI Reels/Shorts), satu baris kalimat narasi, ditahan sampai baris berikutnya.
- Teks di dunia (dibaca oleh `readcheck`): termometer ketel, timer, label kantong, layar timbangan, kartu judul. Tidak ada daftar aturan melayang.
- Kartu judul (kertas di meja): **Kopi Kurang Sedap?** / "1:15 · 92–96 °C · giling segar".
