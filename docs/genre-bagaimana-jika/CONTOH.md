# Contoh emas: genre Bagaimana Jika (60 dtk)

Rujukan agent untuk setiap film **Bagaimana Jika**, dan sumber tombol **Buatkan 3 topik**. Brief Render Studio menunjuk ke file ini. Agent membacanya sebelum menulis `lines.json`, lalu mengikuti **rumus 7 langkah** owner (di bawah) dengan kalimatnya sendiri. Cerita, benda, adegan, angka dan **frasa** contoh tidak ditiru. Ketiga naskah contoh ditulis owner, kata per kata.

> **Narator mengajak penonton sebagai tokoh, bukan karakter ketiga. Hindari "Bu Tuti", "Pak Darto", atau nama ketiga lainnya kecuali ada alasan khusus** (field **Karakter** di wizard diisi). Channel ini *speculative storytelling*, bukan edukasi ekonomi: nadanya santai, dramatis dan sedikit imajinatif, seperti Kurzgesagt versi Indonesia.

Di contoh ini "Bu Tuti" muncul sebagai **karakter pendukung** yang diminta lewat field Karakter (`beats.json` "character"). Itulah alasan khususnya: kamu tetap tokoh utamanya, dan Bu Tuti hanya satu contoh di eskalasi.

> **Frasa contoh tidak boleh disalin; hanya struktur yang tetap.** Semua hook di file ini (dolar, terbang, dinosaurus, semut) adalah contoh bentuk. Film baru menulis pembukanya sendiri. Linter memberi WARN "hook monoton" bila frasa framing sebuah hook sudah dipakai film what-if lain di `films/` atau contoh di `hooks.json`.

File di folder ini adalah satu "film" kecil yang bisa diperiksa linter:

```powershell
node tools/script_lint.mjs docs/genre-bagaimana-jika
```

Hasilnya **SCRIPT WARN**: 17 cek lulus dan 3 WARN (`length`, `tanya`, `objek`), semuanya diterima owner (lihat **Keputusan owner** di bawah). Tidak ada FAIL. Isi folder:

- `lines.json`: naskah;
- `beats.json`: beat sheet 60 dtk yang ditulis Render Studio;
- `FACTS.md`: angka dan jenisnya;
- `hooks.json`: empat hook contoh, satu per jenis skenario.

## Rumus 7 langkah (semua judul, semua domain)

Setiap topik dan setiap naskah Bagaimana Jika mengikuti tujuh langkah ini, berurutan, apa pun judulnya. Rumusnya tertulis di kode (`FORMULA` di `app/electron/lib/topics.cjs`), bukan tambalan per judul: prompt **Buatkan 3 topik** dibangun darinya, dan setiap opsi diperiksa terhadapnya sebelum tampil.

| # | Langkah | Bentuk | Contoh |
|---|---|---|---|
| 1 | Hook | (a) DISCOVERY: Bayangin [waktu dekat] kamu [menemukan premisnya lewat kanal yang masuk akal], [premis terjadi]. Atau (b) DIRECT: Pernah bayangin gak [premis terjadi]? | Coba bayangin saat kamu nonton berita, pembawa acara berita bilang kalau 1 dollar menginjak angka 20.000 rupiah. |
| 2 | Skenario | [transisi skenario] [reaksi pertama: meremehkan, lega atau menjalani seperti biasa]. [Satu sisi positif kecil, boleh satu celetukan lucu]. [Objek muncul lagi; kalau hook-nya DIRECT, di sinilah objeknya pertama kali muncul]. | Kamu pikir ini cuma hal kecil. Toh kamu nggak pernah ke Mars, kan. |
| 3 | Eskalasi | [transisi eskalasi] [waktu berlalu bila transisinya belum menyebutnya, mis. "beberapa minggu kemudian"], [akibat 1 yang makin berat]. [Mitos berlabel, lalu faktanya]. [Akibat 2 yang lebih berat]. [Akibat 3 yang menyentuh hidupmu langsung]. | Makin lama, orbitnya berubah. Musim jadi kacau. Meteor mulai kelihatan dari teras kamu. |
| 4 | Twist | [transisi twist], [pihak tak terduga yang diuntungkan atau berkembang]. [Pihak tak terduga 1]. [Pihak tak terduga 2]. | Ironisnya, astronom malah senang. Agen wisata antariksa kebanjiran order, dong. |
| 5 | Insight | Jadi [topik] bukan cuma soal [hal permukaan]. Ternyata dia [peran tersembunyi yang baru kelihatan]. | Jadi planet bukan cuma soal langit sepi. Ternyata mereka penjaga yang nggak kelihatan. |
| 6 | Penutup | Sekarang coba kamu lihat [objek]. [Benda itu jadi bermakna baru: serius dan reflektif, tanpa humor]. | Sekarang coba kamu lihat poster tata surya di kamarmu. Satu titik biru, sendirian. |
| 7 | CTA | Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau [premis]? Komen di bawah, dan jangan lupa follow. | Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow. |

Langkah 1 menyesuaikan jenis skenario (lompat waktu hanya untuk `KEJUTAN` dan `HILANG_ADA`; lihat **Hook** di bawah):

| Jenis | Hook |
|---|---|
| `KEJUTAN` | (a) DISCOVERY: Bayangin [waktu dekat, mis. besok pagi atau malam ini] kamu [menemukan premisnya lewat kanal yang masuk akal], [premis terjadi]. Atau (b) DIRECT: Pernah bayangin gak [premis terjadi]? |
| `HILANG_ADA` | (a) DISCOVERY: Bayangin [waktu dekat, mis. besok pagi atau malam ini] kamu [menemukan premisnya lewat kanal yang masuk akal], [premis terjadi]. Atau (b) DIRECT: Pernah bayangin gak [premis terjadi]? |
| `KEMAMPUAN` | (a) DISCOVERY: Bayangin mulai [waktu dekat, mis. malam ini] kamu [menemukan premisnya lewat kanal yang masuk akal], kamu [bisa atau nggak bisa …]. Atau (b) DIRECT: Pernah bayangin gak kamu [bisa atau nggak bisa …]? (waktu hanya tepat setelah "mulai") |
| `SEJARAH_ALTERNATIF` | (a) DISCOVERY: Bayangin kamu [menemukan premisnya lewat kanal yang masuk akal], [masa lalunya berbeda]. Atau (b) DIRECT: Pernah bayangin gak [masa lalunya berbeda]? (tanpa frasa lompat waktu seperti "besok pagi" atau "tiba-tiba") |
| `SKALA` | (a) DISCOVERY: Bayangin kamu [menemukan premisnya lewat kanal yang masuk akal], [sesuatu itu] [sebesar atau sekecil …]. Atau (b) DIRECT: Pernah bayangin gak [sesuatu itu] [sebesar atau sekecil …]? (tanpa frasa lompat waktu seperti "besok pagi" atau "tiba-tiba") |

## Hook kausal (wajib, semua film baru)

Keputusan owner (11 Des 2026): hook harus punya alasan. Hook lama menempelkan aksi sehari-hari ke premis yang tidak ada hubungannya, dan ketiga opsi terdengar sama. Aturan dan pemeriksanya ada di `app/electron/lib/hook.cjs`; dipakai prompt **Buatkan 3 topik**, brief agent, dan linter. Wajib salah satu:

- **(a) DISCOVERY:** tokoh MENEMUKAN atau MENGALAMI premis lewat kanal yang masuk akal untuk topik itu.
- **(b) DIRECT:** pertanyaan langsung ke premis ("Pernah bayangin gak …", "Coba bayangin …"), tanpa aksi-benda paksaan.

**Dilarang** aksi dengan benda yang tidak kausal dengan premis. Tesnya: "kalau aku melakukan itu, apa aku jadi tahu premisnya?"

| | Contoh owner | Kenapa |
|---|---|---|
| BURUK | "Bagaimana jika besok pagi kamu masak mi instan di dapurmu, dan satu dollar jadi dua puluh ribu rupiah?" | masak mi nggak bikin kamu tahu kurs |
| BURUK | "Bagaimana jika malam ini kamu nonton televisi di ruang tamumu, dan satu dollar jadi dua puluh ribu rupiah?" | nonton TV nggak bikin kamu tahu kurs; nonton BERITA baru masuk akal |
| BURUK | "Bagaimana jika besok sore kamu menghitung isi celengan di kamarmu, dan satu dollar jadi dua puluh ribu rupiah?" | celengan rupiah nggak ada hubungannya dengan kurs |
| BAGUS | "Bayangin kamu buka Instagram dan melihat postingan media berita yang kamu follow bikin postingan 1 dollar sudah tembus 20.000 rupiah." | DISCOVERY |
| BAGUS | "Coba bayangin saat kamu nonton berita, pembawa acara berita bilang kalau 1 dollar menginjak angka 20.000 rupiah." | DISCOVERY |
| BAGUS | "Pernah bayangin gak gimana jadinya kalau nilai tukar 1 dollar ke rupiah jadi 20.000 rupiah?" | DIRECT |

Tiru polanya, jangan kalimatnya.

| Domain | Kanal yang masuk akal (DISCOVERY) |
|---|---|
| EKONOMI | postingan berita di Instagram, pembawa acara berita, grup WA keluarga, aplikasi bank atau kurs, papan harga, struk belanja, harga di warung, tagihan |
| BIOLOGI_TUBUH | timbangan, cermin kamar mandi, jam tangan yang mengukur detak, termometer, tensimeter, tangan di dada, postingan berita kesehatan |
| ASTRONOMI_ALAM | langit dari jendela atau halaman, poster, kalender, jam, prakiraan cuaca, pemandangan di luar, postingan berita |
| EKOLOGI | halaman, kebun, jendela, pohon atau pot di depan rumah, suara di luar (atau nggak adanya), tempat hewan itu biasa muncul, postingan berita |
| PSIKOLOGI_PIKIRAN | cermin, isi kepala temanmu, obrolan, chat, foto lama, mimpi, postingan berita |
| SEJARAH | buku pelajaran, uang kertas, peta, nama jalan, museum, KTP, postingan berita |
| TEKNOLOGI_AI | layar HP atau laptop, notifikasi, sinyal, aplikasi yang nggak bisa dibuka, chat, saklar lampu, postingan berita |
| UMUM | postingan berita di Instagram, pembawa acara berita, grup WA keluarga, pemandangan dari jendela, jam atau kalender |

- **Tiga opsi, tiga pembuka.** Studio menetapkannya di prompt, acak: satu "Bayangin …" dan satu "Coba bayangin …" (DISCOVERY), satu "Pernah bayangin gak …" (DIRECT). Paling banyak dua opsi yang tampil dibuka sama.
- **Objek personal tetap berputar.** DISCOVERY: objeknya kanal itu sendiri (layar HP, struk, cermin). DIRECT tidak memuat benda, jadi objeknya pertama kali muncul di Skenario. Keduanya kembali di Penutup.
- "Bagaimana jika … kamu …" masih boleh, hanya untuk DISCOVERY. Hook tidak harus berupa pertanyaan.
- `validateOption` **menolak** hook yang tidak kausal. Di linter, `hook_kausal` FAIL (WARN bila `SCRIPT_STRICT=0`), hanya untuk film dengan `"gaya": "ngobrol"`; film lama dan ketiga naskah emas tidak diperiksa.
- Di luar EKONOMI, prompt memakai pola yang sama dengan "[premis]" sebagai ganti dollar, supaya larangan kata domain tetap berlaku.

## Variasi Transisi

**Naskah emas menggunakan satu variasi, tapi Anda WAJIB menggunakan variasi berbeda untuk setiap film baru. Jangan meniru naskah emas kata per kata.**

Narasi yang selalu dibuka dengan "Awalnya kamu mungkin …", lalu "Tapi tunggu dulu …", lalu "Tapi anehnya …" terdengar seperti templat, bukan cerita. Karena itu Skenario, Eskalasi dan Twist masing-masing dibuka dengan **satu** transisi dari daftarnya, berbeda untuk setiap opsi dan setiap film. Daftarnya ada di satu tempat di kode (`TRANSISI_SKENARIO`, `TRANSISI_ESKALASI` dan `TRANSISI_TWIST` di `app/electron/lib/genre.cjs`), yang dipakai `topics.cjs` dan `brief.cjs`.

| Langkah | Transisi (pilih satu) |
|---|---|
| Skenario | "Awalnya sih kamu santai aja"<br>"Hari pertama, semuanya masih biasa aja"<br>"Kamu pikir ini cuma hal kecil"<br>"Beberapa jam kemudian, kamu baru sadar ada yang beda"<br>"Kamu coba jalanin aja kayak biasa" |
| Eskalasi | "Tapi tunggu dulu"<br>"Beberapa hari kemudian"<br>"Nah, di sinilah masalahnya mulai kelihatan"<br>"Tapi ada yang nggak kamu duga"<br>"Makin lama" |
| Twist | "Tapi anehnya"<br>"Yang nggak disangka"<br>"Di sisi lain"<br>"Eh, ternyata ada yang malah untung"<br>"Ironisnya" |

- Ketiga transisi pertama di setiap daftar **tidak boleh** dipakai bersamaan. "Awalnya kamu mungkin" (milik naskah emas) sudah dicoret owner: terlalu baku. Kata-kata lama lainnya ("Seiring waktu berjalan", "Yang tidak terduga", …) masih dikenali di topik lama.
- Transisi boleh didahului "Nah," ("Nah, beberapa minggu kemudian, …").
- "Beberapa jam kemudian" dan "Beberapa hari kemudian" boleh memakai satuan waktu lain ("Beberapa minggu kemudian").
- **Dilarang memakai transisi yang sama 2x berturut-turut dalam satu naskah**, termasuk dua baris dalam satu beat.
- **Pemilihan acak oleh studio, bukan oleh model.** Untuk **Buatkan 3 topik**, Render Studio memilih transisi setiap opsi secara acak dan menuliskannya di prompt; ketiga opsi selalu berbeda di setiap langkah. Untuk film, brief memakai transisi dari topik yang dipilih, atau pilihan acak untuk film itu bila topiknya tidak membawanya.
- **Sesi:** Render Studio mengingat transisi setiap opsi yang sudah tampil. Opsi baru tidak boleh memakai transisi yang sama dengan naskah sebelumnya (opsi terakhir yang tampil, atau opsi lain di jawaban yang sama). Bila sama, opsi itu diminta ulang sekali dengan transisi lain; bila masih sama, opsi itu dibuang.

### Pemeriksaan otomatis (Buatkan 3 topik)

Sebelum opsi tampil ke owner, `validateOption` memeriksa setiap opsi:

- ketujuh langkah ada, dengan labelnya, dan urutannya benar;
- Insight, Penutup dan CTA dibuka dengan kata pembukanya ("Jadi", "Sekarang coba kamu lihat", "Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau"); Skenario, Eskalasi dan Twist dibuka dengan salah satu transisi dari daftarnya (**Variasi Transisi** di atas); Insight memuat "bukan cuma soal", CTA "Komen di bawah" dan "jangan lupa follow";
- tidak ada transisi yang dipakai 2x dalam satu naskah;
- Hook kausal (**Hook kausal** di bawah), dan tidak lompat waktu bila jenisnya melarang;
- benda di baris `Objek:` ada di Hook (atau di Skenario, bila hook-nya DIRECT) dan kembali di Penutup; bukan benda dari contoh; tiga opsi, tiga benda berbeda;
- tanpa kata terlarang: warung, petani, karung, papan harga, dolar di luar domain ekonomi; doodle, lab, laboratorium, observatorium, peneliti, ilmuwan, kecuali judulnya menyebutnya.

- gaya ngobrol, fakta, mitos, humor dan penutup serius (**Gaya ngobrol** di bawah);
- durasinya di dalam rentang dan panjang naskahnya cocok (**Durasi per topik** di bawah).

Lalu variasinya (`variationProblems`): ketiga transisi bawaan tidak dipakai bersamaan, dan tidak ada langkah yang memakai transisi yang sama dengan naskah sebelumnya di sesi yang sama.

Opsi yang gagal diminta ulang sekali, dengan alasan per opsi dan transisi baru. Bila tiga opsi yang lolos belum terkumpul, yang gagal dibuang dan satu panggilan lagi menulis opsi baru dengan benda dan transisi lain. Owner hanya melihat opsi yang lolos.

Contoh tambahan dari owner disimpan di [user-examples.json](user-examples.json) (fase 2: tombol **Simpan sebagai contoh**); yang lolos rumus ikut masuk prompt.

## Gaya ngobrol (bawaan semua film baru, bukan pilihan)

Keputusan owner (11 Des 2026), setelah membandingkan naskah baku dengan naskah ngobrol: narasi **wajib** bahasa lisan santai, seperti ngobrol sama teman. Daftar kata dan pemeriksanya ada di satu tempat, `app/electron/lib/gaya.cjs`; dipakai prompt **Buatkan 3 topik**, brief agent, dan linter.

| | Aturan |
|---|---|
| Pakai | nggak, bayangin / coba bayangin, nah, bakal, lakuin, kelihatan, numpuk, aja, gara-gara, pas, sih, dong, gitu (secara alami, jangan dijejalkan) |
| Dilarang | merupakan, adalah, tersebut, whereby, "Awalnya kamu mungkin" |
| Hemat | kata buku lain (tidak, namun, sehingga, telah, dapat, …): lebih dari 3 dalam satu naskah dianggap terlalu baku |
| FAKTA (wajib) | satu fakta nyata dengan angka, tahun, atau kata "faktanya"; punya baris `fakta` bersumber di FACTS.md |
| MITOS (wajib) | satu anggapan populer, **diberi label** ("Mitosnya …", "… Itu mitos."), lalu langsung diuji atau dibantah fakta; di Skenario atau Eskalasi, bukan di Twist |
| HUMOR (wajib) | satu atau dua celetukan ringan di Skenario, Eskalasi atau Twist; tidak mengejek orang; **memakai hal harian orang Indonesia** (mantan, grup WA keluarga, tanggal tua/gajian/THR, cicilan, ojol, kopi sachet, ibu/arisan/tetangga, token listrik, kuota internet, kondangan; warung hanya di topik ekonomi). Dilarang situasi yang jarang dialami orang Indonesia. BURUK: "sisa dollar liburan di lacimu jadi berharga". BAGUS: "Dan kalau mantan lewat di depan mata, deg-deganmu sekarang dua kali lipat." |
| PENUTUP (wajib) | **serius dan reflektif, tanpa humor**; objek personal dari hook kembali di sini |

**Buatkan 3 topik** menolak opsi yang melanggar. Untuk film, linter memberi **WARN** (tidak menahan build) pada film yang `beats.json`-nya berisi `"gaya": "ngobrol"` (semua film baru):

- `gaya_ngobrol`: ada kata kaku, kurang dari 4 kata lisan yang berbeda, atau terlalu banyak kata buku (CTA tidak dihitung);
- `mitos`: ada label mitos dan ada ujinya; `fakta_isyarat`: ada angka, tahun atau "faktanya";
- `humor`: ada partikelnya ("sih", "dong", "kan", …) di Skenario sampai Twist; lucu atau tidaknya dinilai agent lewat rubrik; `penutup_serius`: tidak ada canda di penutup.
- `humor_relate`: humornya (baris `"humor": true` di lines.json, atau seluruh cerita) memuat paling sedikit satu hal harian Indonesia dari daftar `SENTUH` di `gaya.cjs`, dan tidak memuat situasi yang jarang dialami. Di **Buatkan 3 topik**, opsi yang humornya belum relate diminta ulang; bila masih begitu, opsi tetap tampil dengan tanda ⚠.

Ketiga naskah emas owner di bawah ditulis sebelum aturan ini, jadi tidak ditiru bahasanya, hanya strukturnya. Yang ditunjukkan ke model di prompt adalah dua naskah ngobrol ini (ditulis studio; `CHAT` di `topics.cjs`):

### Naskah ngobrol 1: Bagaimana jika semut tiba-tiba menghilang (85 dtk)

| Langkah | Naskah |
|---|---|
| Hook | Coba bayangin besok pagi kamu buka toples gula yang biasanya dikerubungi semut, dan nggak ada satu pun yang datang. |
| Skenario | Kamu pikir ini cuma hal kecil. Malah enak sih, toples gula aman, ibu kamu pun berhenti ngomel gara-gara tutupnya nggak rapat. Kamu sampai senyum-senyum sendiri di dapur. |
| Eskalasi | Beberapa minggu kemudian, sampah di halaman mulai numpuk. Mitosnya, semut itu cuma tukang rusuh. Faktanya, di Bumi ada sekitar 20 kuadriliun semut, dan kerjaan mereka bersih-bersih sama gemburin tanah. Gara-gara mereka nggak ada, tanah jadi keras, tanaman di pot kamu layu, dan bau busuknya kecium sampai ke teras. |
| Twist | Yang nggak disangka, ada yang lagi pesta besar. Rayap. Semut itu musuh bebuyutannya, jadi sekarang mereka bebas makan kayu, termasuk kusen pintu kamu. Kecoa juga ikutan senang, soalnya saingan rebutan remah udah nggak ada. |
| Insight | Jadi semut bukan cuma soal gigitan yang bikin gatal. Ternyata mereka petugas kebersihan yang nggak pernah minta gaji. |
| Penutup | Sekarang coba kamu lihat toples gula di dapurmu. Bersih, aman, dan sepi. Kadang yang kita anggap pengganggu justru yang diam-diam menjaga rumah kita. |
| CTA | Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua semut hilang? Komen di bawah, dan jangan lupa follow. |
| Objek | toples gula |

### Naskah ngobrol 2: Bagaimana jika di tata surya hanya ada planet Bumi (97 dtk)

| Langkah | Naskah |
|---|---|
| Hook | Pernah bayangin gak gimana jadinya kalau semua planet di tata surya hilang, dan cuma Bumi yang sisa? |
| Skenario | Hari pertama, semuanya masih biasa aja. Kamu tetap kena macet, terus pulang dan melirik poster tata surya di kamarmu. Toh kamu nggak pernah ke Mars, kan. Yang heboh cuma grup WA keluarga, om kamu udah kirim puluhan pesan terusan, dong. |
| Eskalasi | Tapi ada yang nggak kamu duga. Mitosnya, Jupiter itu tameng yang selalu nangkis asteroid buat kita. Faktanya, massa Jupiter lebih dari dua kali gabungan semua planet lain, dan tarikannya bisa menjauhkan batu, bisa juga malah melemparnya ke arah kita. Pas Jupiter hilang, jutaan asteroid pelan-pelan pindah jalur. Nggak ada lagi yang bisa nebak, batu mana yang bakal lewat di atas rumah kamu. |
| Twist | Eh, ternyata ada yang malah untung. Tukang ramal bintang. Planet pembawa sialnya udah nggak ada, jadi semua zodiak bisa dikarang ulang dari nol. Pabrik poster juga panen, soalnya satu sekolahan harus ganti gambar, dong. |
| Insight | Jadi tata surya bukan cuma soal bola-bola cantik di langit. Ternyata mereka tetangga yang bikin Bumi punya tempat. |
| Penutup | Sekarang coba kamu lihat poster tata surya di kamarmu. Satu titik biru, sendirian, di kertas yang gelap. Rumah terasa lengkap karena ada tetangganya, dan kita baru sadar pas semuanya pergi. |
| CTA | Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow. |
| Objek | poster tata surya |

Fakta di dua naskah itu: ±20 kuadriliun semut (Schultheiss dkk., PNAS 2022); massa Jupiter ±2,5 kali gabungan planet lain, dan perannya sebagai "tameng" memang dibantah simulasi (Horner & Jones, 2008).

## Durasi per topik (di antara 60 dan 120 dtk)

- Field **Durasi** di wizard adalah **batas bawah** (bawaan 60). Setiap opsi **Buatkan 3 topik** punya durasinya sendiri: bilangan bulat di antara max(60, field) dan 120, tanpa kedua ujungnya (61–119 bila field 60). Ketiganya berbeda paling sedikit 10 dtk dan menyebar: satu di sepertiga bawah, satu di tengah, satu di atas rentang. Studio yang mengundinya, bukan model.
- **Panjang naskah mengikuti durasi:** total karakter ketujuh langkah ≈ durasi × 14,25 (15 karakter/dtk × 0,95: 855 karakter untuk 60 dtk), toleransi ±10 %. Opsi yang durasinya di luar rentang, atau naskahnya tidak cocok, ditolak. Bila hanya angka durasinya yang meleset, durasinya disetel dari panjang naskah itu sendiri (tetap harus di dalam rentang dan menyebar).
- Jendela per beat mengikuti durasi itu: Hook tetap 5 dtk dan CTA 4–5 dtk, beat lain berbagi sisanya secara proporsional (`beats.cjs`).
- Wizard menampilkan **±90 dtk** di setiap opsi. Memilih opsi menyetel durasi film; field Durasi ikut berubah, sedangkan batas bawah untuk **Ulangi** tetap yang dipilih owner.

## Suara ngobrol

Film baru memakai gaya suara `conversational`: `films/<slug>/voice.json` (ditulis Render Studio, dibaca `core/tts/elevenlabs.py`) berisi voice Genesius, eleven_multilingual_v2, stability 0.35, similarity_boost 0.75, style 0.4, speaker boost, speed 1.0. Pilihan **Narator (gaya lama)** di wizard mengembalikan setelan lama (Genesius 1.1, stability 0.5, style 0). Film lama tidak punya `voice.json` dan tidak berubah.

## Tiga naskah contoh dari tiga domain

**Ini 3 contoh dari 3 domain berbeda. Ikuti STRUKTURNYA, bukan kalimat, objek, atau adegannya.**

Ketiga naskah di bawah memakai satu variasi transisi yang sama ("Awalnya kamu mungkin", "Tapi tunggu dulu", "Tapi anehnya"). Teksnya tetap kata per kata milik owner; film baru memakai transisi lain (**Variasi Transisi** di atas).

### 1. Ekonomi: dolar (KEJUTAN)

Naskah owner yang menjadi `lines.json` folder ini; tabel lengkapnya ada di **Naskah owner** di bawah. Naskah ini ditulis sebelum rumusnya: ada karakter pendukung (Bu Tuti, diminta lewat field Karakter), penutupnya belum dibuka dengan "Sekarang coba kamu lihat", dan Hook-nya belum memakai benda di rumah. Karena itu prompt **Buatkan 3 topik** hanya memakai contoh 2 dan 3.

### 2. Ekologi: semut (HILANG_ADA)

| Langkah | Naskah |
|---|---|
| Hook | Bagaimana jika besok pagi kamu bangun, jalan ke halaman, dan tidak ada satu pun semut di tanah? |
| Skenario | Awalnya kamu mungkin lega. Tidak ada lagi semut yang merayap di kaki, tidak ada yang masuk ke toples gula di dapur. Kamu bahkan bisa makan di teras tanpa khawatir. |
| Eskalasi | Tapi tunggu dulu. Beberapa minggu kemudian, tanaman di potmu mulai layu. Sampah organik di taman menumpuk dan membusuk, tidak ada yang menguraikannya. Burung-burung kecil di halaman mulai kelaparan karena kehilangan makanannya. |
| Twist | Tapi anehnya, ada yang justru berkembang biak dengan cepat. Kutu daun. Tanpa semut yang memburu mereka, kutu daun merusak semua tanaman di sekitarmu. |
| Insight | Jadi semut yang hilang bukan cuma soal halaman yang bersih. Mereka adalah pasukan kebersihan dan rantai makanan yang menjaga keseimbangan di sekitarmu. |
| Penutup | Sekarang coba kamu lihat toples gula di dapurmu. Tanpa semut, toples itu aman, tapi halaman di luar sana sedang 'mati' perlahan. |
| CTA | Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau semut benar-benar punah? Komen di bawah, dan jangan lupa follow. |
| Objek | halaman |

### 3. Astronomi: tata surya (HILANG_ADA)

| Langkah | Naskah |
|---|---|
| Hook | Bagaimana jika kamu menatap poster tata surya di kamarmu malam ini, dan tiba-tiba... semua planet lain menghilang? Hanya Bumi yang tersisa. |
| Skenario | Awalnya kamu mungkin tidak peduli. Toh, kamu tidak pernah berkunjung ke Mars atau Jupiter. Langit malam malah jadi lebih terang, bintang-bintang terlihat lebih jelas tanpa gangguan. Kamu keluar rumah, mendongak, dan merasa seperti astronot. |
| Eskalasi | Tapi tunggu dulu. Beberapa bulan kemudian, hal aneh mulai terjadi. Orbit Bumi berubah — tidak ada gravitasi Jupiter yang 'menjaga' kita dari asteroid. Musim jadi kacau, tidak ada yang menstabilkan kemiringan poros Bumi. Dan meteor yang dulu 'ditangkap' oleh planet lain, sekarang langsung menuju kita. |
| Twist | Tapi anehnya, ada yang justru tersenyum. Astronomer. Langit mereka bebas polusi cahaya dari planet lain — teleskop bisa melihat galaksi yang lebih jauh dari sebelumnya. Dan perusahaan wisata antariksa? Kebanjiran order, karena orang-orang penasaran ingin melihat 'Bumi satu-satunya' dari luar angkasa. |
| Insight | Jadi planet yang hilang bukan cuma soal langit yang sepi. Mereka adalah penjaga tak terlihat yang membuat Bumi layak huni. Tanpa mereka, kita mungkin tidak akan ada di sini. |
| Penutup | Sekarang coba kamu lihat poster tata surya di kamarmu. Tanpa planet lain, poster itu jadi sangat... kosong. |
| CTA | Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow. |
| Objek | poster tata surya |

### Catatan sains (naskah owner tidak diubah)

Contoh di atas adalah contoh **struktur**. Beberapa klaimnya tidak tepat secara ilmiah, jadi film baru tidak mengutipnya:

- **Semut:** semut umumnya **melindungi** kutu daun (memakan embun madunya), bukan memburunya. Tanpa semut, kutu daun justru kehilangan pelindungnya, dan pemangsanya seperti kepik yang diuntungkan.
- **Tata surya:** planet lain tidak menimbulkan polusi cahaya (polusi cahaya berasal dari lampu kota). Yang terutama menstabilkan kemiringan poros Bumi adalah Bulan, yang tetap ada di skenario ini. Tanpa planet lain, orbit Bumi tidak berubah dalam hitungan bulan, karena gangguan antarplanet bekerja dalam ribuan sampai jutaan tahun. Peran Jupiter sebagai "perisai" asteroid juga masih diperdebatkan.

## Kenapa genre ini perlu aturan sendiri

Film what-if pertama (`films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah`, commit 46cfb5f) dibuat dengan tujuan **Edukasi**, bawaan Doodle Cerita. Hasilnya menunjukkan tiga kelemahan sistemik:

1. Narasi jadi laporan statistik: 2,27 juta ton, 86 %, 77,63 %. Padahal genre ini butuh imajinasi.
2. Agent meriset web ±15 menit lewat `curl` dan tetap gagal memverifikasi 77,63 % (Bank Dunia 58,45 %, metodenya beda).
3. Tidak ada twist, tidak ada karakter bernama yang konsisten, dan tidak ada perkembangan emosi.

Film itu tidak diubah; ia menjadi kasus uji. Begitu juga film versi 2 (`films/bagaimana-jika-1-dollar-menjadi-20-000-rupia-2`, commit 5e6a3a6, dengan Bu Tuti dan Pak Darto): lulus semua cek wajib, tetapi kini mendapat WARN di `pov_kamu`, `hook_imajinatif`, `sensory`, `dramatis` dan `penutup_tanya`, karena dibuat sebelum channel ini memakai sudut pandang "kamu". `node tools/script_lint.mjs films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah --genre bagaimana-jika` memberi **FAIL**, dengan alasan per cek untuk ketiga kelemahan di atas (tes: `app/test/whatif.test.mjs`).

## Sudut pandang dan nada: kamu tokohnya

| Unsur | Aturan | Cek linter (WARN saja, untuk awal) |
|---|---|---|
| Sudut pandang | narator bicara ke "kamu" dan menjadikan penonton tokoh utama; tanpa tokoh ketiga bernama kecuali diminta di wizard | `pov_kamu`: "kamu" ≥ 2 kali di narasi (beat cta tidak dihitung); `tokoh`: WARN untuk nama ketiga yang tidak diminta |
| Hook | ajakan berimajinasi, bukan pernyataan: "Bayangin kamu …", "Coba bayangin …", "Kalau kamu …", "Andaikan …", atau "Bagaimana jika … kamu …?" | `hook_imajinatif`: diawali bayangkan / coba / kalau kamu / andaikan, atau "bagaimana jika" dengan "kamu" |
| Momen indrawi | apa yang kamu lihat, dengar, rasakan, cek, buka atau pegang | `sensory`: "kamu lihat/melihat", "kamu dengar/mendengar", "kamu rasakan/merasakan", "kamu cek", "kamu buka", "kamu pegang"; boleh satu kata di antaranya ("kamu mulai merasakan") |
| Belokan dramatis | satu jeda sebelum kejutan | `dramatis`: "eh tunggu", "tapi coba tebak", "dan yang aneh", "tapi tunggu", "anehnya" |
| Akhir film | objek kembali di penutup, lalu satu pertanyaan langsung ke penonton, di penutup atau di CTA. Tanpa disclaimer lisan | `penutup_tanya`: ada "?" di beat penutup atau beat CTA |

## Domain Adaptasi

Naskah emas ini bercerita tentang kurs dolar, jadi adegannya warung, petani dan harga. **Itu hanya cocok untuk domain ekonomi.** Naskah emas (CONTOH.md) adalah referensi GAYA (tone, POV 'kamu', struktur beat, twist). JANGAN meniru adegan atau objek dari naskah emas untuk topik di luar domain ekonomi.

Render Studio mendeteksi domain dari judul (`app/electron/lib/domain.cjs`) sebelum menulis topik, lalu memberikannya ke prompt **Buatkan 3 topik** dan ke brief agent. DILARANG memunculkan kata 'warung', 'petani', 'karung', 'papan harga', atau 'dolar' KECUALI domain yang terdeteksi adalah EKONOMI. Kata yang memang disebut judulnya sendiri tetap boleh.

Untuk genre Bagaimana Jika, domain **hanya menentukan larangan**: adegan dan benda datang dari rumah dan hidup penonton, lewat rumus 7 langkah. Kolom setting dan objek di tabel dipakai genre lain (Edukasi, Storytelling).

| Domain | Kata kunci judul (contoh) | Setting yang disarankan | Objek yang cocok | Objek yang DILARANG |
|---|---|---|---|---|
| Astronomi/Alam | bulan, matahari, bintang, planet, bumi, tata surya, … | langit malam dari halaman atau jendela rumahmu, pantai, gunung, luar angkasa | teleskop, bulan dan bintang, ombak dan garis pantai, peta langit, jam pasang surut | warung, petani, karung, papan harga, dolar |
| Ekologi/Hewan & Tumbuhan | hewan, binatang, semut, lebah, tawon, kupu-kupu, … | halaman rumahmu, kebun dan taman, tanah dan sarang, hutan, sungai | pot tanaman, daun dan bunga, barisan hewan kecil, sarang, biji dan tunas, burung di dahan | warung, petani, karung, papan harga, dolar |
| Psikologi/Pikiran | pikiran, berpikir, otak, ingatan, memori, mimpi, … | percakapan sehari-hari di rumah, sekolah atau kantor, isi kepala (penampang otak), ruang ingatan, cermin | gelembung pikiran, laci-laci ingatan, cermin, foto lama, ekspresi wajah | warung, petani, karung, papan harga, dolar |
| Biologi/Tubuh | sel, darah, organ, jantung, paru-paru, paru, … | tubuhmu sendiri sehari-hari (makan, minum, tidur, bergerak), dan di dalam tubuh (pembuluh darah, sel) | gelas air, piring, cermin kamar mandi, sel darah, organ | warung, petani, karung, papan harga, dolar |
| Sejarah | sejarah, kerajaan, raja, ratu, sultan, majapahit, … | kota dan rumahmu hari ini bila sejarahnya berbeda, istana kerajaan, peta kuno, museum | dokumen tua, peta, prasasti, mahkota, arsip | warung, petani, karung, papan harga, dolar |
| Teknologi/AI | ai, kecerdasan buatan, robot, komputer, laptop, server, … | kamar dan rumahmu, layar HP dan laptop, jalan kota, ruang server, orbit satelit | robot, chip, kabel, layar penuh kode, satelit | warung, petani, karung, papan harga, dolar |
| Ekonomi | ekonomi, harga, uang, rupiah, dolar, dollar, … | warung, pasar, sawah, toko, dapur rumah tangga | papan harga, karung beras, uang, dompet, struk belanja | – (satu-satunya domain tempat adegan warung berlaku) |
| Umum (tidak terdeteksi) | – | dunia yang paling dekat dengan judul | benda yang langsung berhubungan dengan judul | warung, petani, karung, papan harga, dolar |

**Jangan pernah memaksakan adegan warung ke topik sains.**

Bila salah satu opsi topik tetap memakai kata terlarang, Render Studio meminta ulang sekali dengan koreksi; opsi yang masih melanggar dibuang (untuk Bagaimana Jika: bagian dari pemeriksaan otomatis di atas).

## Hook: pembuka imajinatif, framing mengikuti jenis skenario

Setiap hook dibuka dengan ajakan berimajinasi: rumusnya "Bagaimana jika … kamu …?" (linter juga menerima "Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …", "Andaikan …"), paling lama 5 detik (±75 karakter). Cara membingkainya mengikuti **jenis skenario**:

- `beats.json` menyimpan jenisnya sebagai `"scenario"`;
- wizard menyarankannya dari judul (mis. "masih hidup" → `SEJARAH_ALTERNATIF`, "sebesar" → `SKALA`, "tidak ada" → `HILANG_ADA`).

| Jenis | Framing | Lompat waktu ("besok pagi", "tiba-tiba") |
|---|---|---|
| `KEJUTAN` | perubahan mendadak di dunia sekarang; boleh lompat waktu ("besok pagi", "tiba-tiba") | boleh |
| `KEMAMPUAN` | kamu (atau kita) bisa sesuatu yang mustahil; framing personal, tanpa lompat waktu ("mulai detik ini" boleh: awal kemampuan) | **dilarang** (FAIL) |
| `SEJARAH_ALTERNATIF` | masa lalu yang berbeda (kontrafaktual); dilarang frasa lompat waktu | **dilarang** (FAIL) |
| `SKALA` | perbandingan ukuran ("sebesar …", "seribu kali lebih …") | **dilarang** (FAIL) |
| `HILANG_ADA` | sesuatu lenyap (atau muncul) dari dunia: disappearance; boleh lompat waktu ("besok pagi kamu bangun, dan …") | boleh |

Linter (cek `framing`):

- Hook tanpa frasa yang cocok dengan jenisnya: WARN, atau FAIL bila SCRIPT_STRICT.
- Frasa lompat waktu pada jenis selain `KEJUTAN` dan `HILANG_ADA`: FAIL. Pengecualian `KEMAMPUAN`: frasa waktu tepat setelah "mulai" ("mulai detik ini kamu bisa …") adalah awal kemampuan, bukan lompat waktu.
- Frasa framing yang juga muncul di hook film what-if lain atau di contoh: WARN "hook monoton".

Empat hook contoh (`hooks.json`), masing-masing lulus cek `framing` untuk jenisnya. **Strukturnya** yang dicontoh, bukan kata-katanya:

| Contoh | Jenis | Hook |
|---|---|---|
| dolar | `KEJUTAN` | Bayangkan kamu bangun pagi ini, cek HP, dan kurs sudah berubah jadi 20 ribu rupiah. |
| terbang | `KEMAMPUAN` | Coba bayangkan mulai detik ini, kamu bisa terbang tanpa pesawat. |
| dinosaurus | `SEJARAH_ALTERNATIF` | Kalau kamu hidup 65 juta tahun lalu, dan asteroid itu meleset... |
| semut | `SKALA` | Andaikan semut di dapurmu sebesar kucing, apa yang akan kamu lakukan? |

Uji bukti (di `app/test/whatif.test.mjs`), keduanya dengan jenis `SEJARAH_ALTERNATIF`:

| Hook | `framing` | Alasan |
|---|---|---|
| Bagaimana jika besok pagi dinosaurus hidup? | **FAIL** | "besok pagi" adalah lompat waktu, yang dilarang untuk sejarah alternatif; framingnya juga tidak kontrafaktual |
| Bagaimana jika dinosaurus tidak pernah punah? | **PASS** | kontrafaktual masa lalu ("tidak pernah"), tanpa lompat waktu |
| Bagaimana jika besok pagi kamu bangun, dan tidak ada satu pun semut di tanah? | **PASS** | hilang/ada ("tidak ada"); hilangnya sesuatu boleh lompat waktu ("besok pagi") |

## Naskah owner (1390 karakter; anggaran 60 dtk: 856)

| Beat | Waktu | Emosi | Anggaran karakter | Naskah |
|---|---|---|---|---|
| hook | 0–5 dtk | penasaran | 71 | Bagaimana jika besok pagi kamu bangun tidur, lalu mendapati 1 dollar Amerika sudah bernilai 20 ribu rupiah? |
| skenario | 5–14.1 dtk | akrab | 130 | Awalnya mungkin kamu nggak terlalu peduli. Toh, kamu belanja pakai rupiah, bukan dollar. Tapi beberapa hari kemudian, kamu mulai merasakan sesuatu yang aneh. Harga HP naik. Laptop naik. Bahkan beberapa barang yang biasa kamu beli mulai semakin mahal. |
| eskalasi | 14.1–24.1 dtk | cemas | 143 | Kenapa bisa begitu? Karena Indonesia masih mengimpor banyak barang dan bahan baku dari luar negeri. Ketika rupiah melemah, biaya untuk membelinya bisa semakin besar. Bayangkan Bu Tuti, pemilik warung tempe. Harga kedelai impornya naik. Mau nggak mau, biaya produksi ikut meningkat. Dan bukan cuma Bu Tuti. Banyak bisnis lain bisa mengalami hal serupa. |
| twist | 24.1–34.1 dtk | kaget | 143 | Tapi anehnya, di tengah kondisi ini, ada orang yang justru tersenyum. Freelancer yang dibayar dollar, eksportir kopi, sampai pengusaha yang menjual produknya ke luar negeri. Karena setiap dollar yang mereka terima sekarang bisa ditukar menjadi lebih banyak rupiah. |
| insight | 34.1–43.2 dtk | paham | 130 | Jadi, dollar naik bukan berarti semua orang otomatis rugi. *(quote)* Ada yang diuntungkan, ada yang dirugikan. Tapi bagi kebanyakan orang yang penghasilannya rupiah, sementara kebutuhannya ikut naik, ini bisa jadi masalah besar. |
| penutup | 43.2–56 dtk | hangat | 182 | Karena ternyata, yang berubah bukan cuma angka di layar HP-mu. Tapi isi dompet dan harga di piringmu. Menurut kamu, Indonesia siap nggak kalau ini terjadi? |
| cta | 56–60 dtk | mengajak | 57 | Komen di bawah, dan jangan lupa follow. |

- **Jenis skenario:** `KEJUTAN`, perubahan mendadak di dunia sekarang ("besok pagi", lompat waktu yang boleh untuk jenis ini dan untuk `HILANG_ADA`).
- **Hook:** "Bagaimana jika besok pagi kamu bangun tidur …?": ajakan berimajinasi yang langsung menjadikanmu tokohnya.
- **Tokoh:** kamu. "Kamu" ada di setiap baris skenario. **Bu Tuti** (v7, v8) adalah karakter pendukung yang diminta lewat field Karakter (`beats.json` "character": "Bu Tuti"); cukup satu baris yang menyebut namanya.
- **Momen indrawi:** "kamu mulai merasakan sesuatu yang aneh" (v3).
- **Eskalasi:** dari harga HP dan laptop ke impor, lalu warung tempe Bu Tuti, lalu "banyak bisnis lain".
- **Twist:** "Tapi anehnya" (v9): freelancer yang dibayar dollar, eksportir kopi dan pengusaha yang menjual ke luar negeri justru tersenyum. Kontras, tanpa angka.
- **Insight:** v12 (`"quote": true`, 9 kata): "Jadi, dollar naik bukan berarti semua orang otomatis rugi."
- **Penutup:** "angka di layar HP-mu" kembali, lalu objek personalnya, dompet dan piringmu (v15, v16). **Tanpa disclaimer lisan:** kejujuran angka ilustrasi dijaga di FACTS.md (jenis ilustrasi), bukan di narasi, dan tidak ada label atau stempel CONTOH di layar, di film mana pun.
- **Pertanyaan ke penonton:** v17, baris terakhir beat **penutup** (`beats.json` "ask"): dunia hidup, karakter bereaksi, kamera push-in, **tanpa tombol**.
- **CTA:** v18, hanya kalimat ajakan (`beats.json` "cta"), di detik-detik terakhir, di atas adegan penutup di dalam dunia film. Tombol FOLLOW, SUBSCRIBE dan ketukan muncul di kalimat ini saja. Keduanya berasal dari satu kalimat CTA owner di field **CTA** wizard; Render Studio memecahnya di tanda tanya. Kalimat bawaan wizard tetap "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe."

## Keputusan owner: teks utuh, tiga WARN diterima

Naskah ini dipakai kata per kata (keputusan owner, 9 Des 2026). Tiga cek memberi WARN, dan WARN tidak menahan build:

| Cek | Kenapa WARN | Keputusan |
|---|---|---|
| `length` | 1390 karakter untuk anggaran 855: ±77 dtk bicara pada 18 karakter/dtk (terukur di film dollar v2) | teks utuh. **Film baru tetap mengikuti anggaran per beat**: ini bukan contoh panjang |
| `tanya` | hook 107 karakter, ±7,1 dtk (perkiraan 15 karakter/dtk; batas 5 dtk) | teks utuh |
| `objek` | objek personal "dompet" baru muncul di penutup (cek ini meminta objek muncul lebih awal lalu kembali) | objek tetap "dompet" |

Penyesuaian aturan untuk naskah ini (berlaku untuk semua film Bagaimana Jika): hook 0–5 dtk (±75 karakter); `penutup_tanya` lulus bila pertanyaan ada di penutup **atau** CTA; karakter yang diminta cukup disebut di 1 baris; `hook_imajinatif` menerima "Bagaimana jika" yang menyebut "kamu"; `sensory` menerima "melihat", "mendengar", "merasakan" dan satu kata di antaranya; cek `penutup` tidak lagi menuntut disclaimer lisan.

## lines.json: field khusus genre ini

| Field | Arti |
|---|---|
| `"beat"` | id beat dari `beats.json` (wajib di semua genre); baris CTA memakai `"cta"` dan selalu terakhir |
| `"screen": ["…"]` | teks yang tampil di layar selama baris ini dan perlu dibaca linter (papan, nama channel, nama tokoh yang diminta di wizard); teks layar tidak pernah berisi label CONTOH |
| `"quote": true` | baris insight yang bisa dikutip (paling banyak 14 kata) |

```json
[
 {
  "id": "v1",
  "beat": "hook",
  "text": "Bagaimana jika besok pagi kamu bangun tidur, lalu mendapati 1 dollar Amerika sudah bernilai 20 ribu rupiah?"
 },
 {
  "id": "v2",
  "beat": "skenario",
  "text": "Awalnya mungkin kamu nggak terlalu peduli. Toh, kamu belanja pakai rupiah, bukan dollar."
 },
 {
  "id": "v3",
  "beat": "skenario",
  "text": "Tapi beberapa hari kemudian, kamu mulai merasakan sesuatu yang aneh."
 },
 {
  "id": "v4",
  "beat": "skenario",
  "text": "Harga HP naik. Laptop naik. Bahkan beberapa barang yang biasa kamu beli mulai semakin mahal."
 },
 {
  "id": "v5",
  "beat": "eskalasi",
  "text": "Kenapa bisa begitu? Karena Indonesia masih mengimpor banyak barang dan bahan baku dari luar negeri."
 },
 {
  "id": "v6",
  "beat": "eskalasi",
  "text": "Ketika rupiah melemah, biaya untuk membelinya bisa semakin besar."
 },
 {
  "id": "v7",
  "beat": "eskalasi",
  "text": "Bayangkan Bu Tuti, pemilik warung tempe. Harga kedelai impornya naik. Mau nggak mau, biaya produksi ikut meningkat."
 },
 {
  "id": "v8",
  "beat": "eskalasi",
  "text": "Dan bukan cuma Bu Tuti. Banyak bisnis lain bisa mengalami hal serupa."
 },
 {
  "id": "v9",
  "beat": "twist",
  "text": "Tapi anehnya, di tengah kondisi ini, ada orang yang justru tersenyum."
 },
 {
  "id": "v10",
  "beat": "twist",
  "text": "Freelancer yang dibayar dollar, eksportir kopi, sampai pengusaha yang menjual produknya ke luar negeri."
 },
 {
  "id": "v11",
  "beat": "twist",
  "text": "Karena setiap dollar yang mereka terima sekarang bisa ditukar menjadi lebih banyak rupiah."
 },
 {
  "id": "v12",
  "beat": "insight",
  "text": "Jadi, dollar naik bukan berarti semua orang otomatis rugi.",
  "quote": true
 },
 {
  "id": "v13",
  "beat": "insight",
  "text": "Ada yang diuntungkan, ada yang dirugikan."
 },
 {
  "id": "v14",
  "beat": "insight",
  "text": "Tapi bagi kebanyakan orang yang penghasilannya rupiah, sementara kebutuhannya ikut naik, ini bisa jadi masalah besar."
 },
 {
  "id": "v15",
  "beat": "penutup",
  "text": "Karena ternyata, yang berubah bukan cuma angka di layar HP-mu."
 },
 {
  "id": "v16",
  "beat": "penutup",
  "text": "Tapi isi dompet dan harga di piringmu."
 },
 {
  "id": "v17",
  "beat": "penutup",
  "text": "Menurut kamu, Indonesia siap nggak kalau ini terjadi?"
 },
 {
  "id": "v18",
  "beat": "cta",
  "text": "Komen di bawah, dan jangan lupa follow.",
  "screen": [
   "AnimasiKita · KOMEN · FOLLOW"
  ]
 }
]
```

## beats.json (60 dtk)

Render Studio menulis file ini ke folder film baru saat wizard membuat film Bagaimana Jika. Field-nya:

| Field | Isi |
|---|---|
| `scenario` | jenis skenario, dari wizard (disarankan dari judul) |
| `character` | kosong (bawaan): penonton tokohnya. Diisi hanya bila wizard meminta karakter pendukung (di contoh ini: "Bu Tuti") |
| `object`, `twist` | dari field opsional wizard; bila kosong, agent yang mengisinya |
| `ask` | pertanyaan ke penonton, baris terakhir penutup, tanpa tombol (hanya bila CTA di wizard diawali pertanyaan) |
| `cta` | kalimat ajakan yang diucapkan di beat cta, bersama tombol (contoh ini: kalimat CTA owner; bawaan wizard seperti di atas) |
| `channel` | nama channel di end card (opsional) |
| `research` | `false` kecuali riset web diizinkan |

Hook selalu 0–5 dtk. CTA 5 dtk terakhir; bila diawali pertanyaan, pertanyaannya pindah ke penutup (yang jadi lebih panjang) dan CTA 4 dtk terakhir. Beat di antaranya berbagi sisa waktu. Untuk contoh ini (60 dtk) jadinya:

| Beat | Waktu (dtk) |
|---|---|
| hook | 0–5 |
| skenario | 5–14.1 |
| eskalasi | 14.1–24.1 |
| twist | 24.1–34.1 |
| insight | 34.1–43.2 |
| penutup | 43.2–56 |
| cta | 56–60 |

Total anggarannya 856 karakter (≤ 900). Film 30 dtk memakai bentuk yang sama, lebih pendek.

```json
{
 "version": 1,
 "genre": "bagaimana-jika",
 "dur": 60,
 "cps": 15,
 "hook_by": 3,
 "beats": [
  {
   "id": "hook",
   "fn": "hook",
   "label": "Hook: ajakan berimajinasi",
   "hint": "hook kausal: kamu menemukan premisnya lewat kanal yang masuk akal (\"Bayangin kamu …\"), atau pertanyaan langsung (\"Pernah bayangin gak …?\"); tanpa aksi-benda yang nggak ada hubungannya; diucapkan di baris pertama, paling lama 5 detik",
   "t": [
    0,
    5
   ],
   "max_chars": 71,
   "required": true,
   "emo": "penasaran"
  },
  {
   "id": "skenario",
   "fn": "skenario",
   "label": "Skenario",
   "hint": "dibuka dengan transisi skenario film ini (brief: Transitions; satu dari genre.cjs TRANSISI_SKENARIO), lalu reaksi pertama (meremehkan, lega atau menjalani seperti biasa), satu sisi positif kecil (boleh satu celetukan lucu) dan objek personalnya; satu momen indrawi (\"kamu lihat …\"); angka ilustrasi bulat (FACTS.md: ilustrasi)",
   "t": [
    5,
    14.1
   ],
   "max_chars": 130,
   "required": true,
   "emo": "akrab"
  },
  {
   "id": "eskalasi",
   "fn": "eskalasi",
   "label": "Eskalasi",
   "hint": "dibuka dengan transisi eskalasi film ini (satu dari TRANSISI_ESKALASI), waktu berlalu, lalu 3 akibat yang makin berat, yang terakhir menyentuh hidupmu, masing-masing benda atau aksi; di sini atau di skenario: satu mitos berlabel yang langsung dibantah fakta (topik harga: montage label harga naik)",
   "t": [
    14.1,
    24.1
   ],
   "max_chars": 143,
   "required": true,
   "emo": "cemas"
  },
  {
   "id": "twist",
   "fn": "twist",
   "label": "Twist",
   "hint": "dibuka dengan transisi twist film ini (satu dari TRANSISI_TWIST): pihak tak terduga yang diuntungkan atau berkembang, sebagai kontras, bukan fakta tambahan (split-screen kontras)",
   "t": [
    24.1,
    34.1
   ],
   "max_chars": 143,
   "required": true,
   "emo": "kaget"
  },
  {
   "id": "insight",
   "fn": "insight",
   "label": "Insight",
   "hint": "\"Jadi [topik] bukan cuma soal [hal permukaan].\" lalu peran tersembunyinya; satu kalimat yang bisa dikutip, paling banyak 14 kata (\"quote\": true)",
   "t": [
    34.1,
    43.2
   ],
   "max_chars": 130,
   "required": true,
   "emo": "paham"
  },
  {
   "id": "penutup",
   "fn": "penutup",
   "label": "Penutup: benda dari hook",
   "hint": "\"Sekarang coba kamu lihat [objek personal].\" dengan arti barunya (serius dan reflektif, tanpa humor), lalu pertanyaan ke penonton persis seperti beats.json \"ask\", sebagai baris terakhir beat ini: dunia hidup, karakter bereaksi, kamera push-in, TANPA tombol; tanpa disclaimer dan tanpa label layar",
   "t": [
    43.2,
    56
   ],
   "max_chars": 182,
   "required": true,
   "emo": "hangat"
  },
  {
   "id": "cta",
   "fn": "cta",
   "label": "CTA",
   "hint": "hanya kalimat ajakan, diucapkan persis seperti beats.json \"cta\", di atas adegan penutup di dalam dunia film (ending.js makeEndScene): tombol FOLLOW, lalu SUBSCRIBE, lalu karakter mengetuk",
   "t": [
    56,
    60
   ],
   "max_chars": 57,
   "required": true,
   "emo": "mengajak"
  }
 ],
 "scenario": "KEJUTAN",
 "character": "Bu Tuti",
 "object": "dompet",
 "twist": "freelancer yang dibayar dollar, eksportir kopi dan pengusaha yang menjual ke luar negeri justru untung",
 "ask": "Menurut kamu, Indonesia siap nggak kalau ini terjadi?",
 "cta": "Komen di bawah, dan jangan lupa follow.",
 "channel": "AnimasiKita",
 "research": false
}
```

## FACTS.md: jenis angka

Satu tabel `| Angka | Jenis | Dipakai di | Sumber |`, dengan Jenis `ilustrasi` atau `fakta`. FACTS.md adalah catatan internal; penonton tidak melihatnya:

- Setiap angka yang diucapkan atau tampil punya satu baris.
- Baris **ilustrasi** menjelaskan cara angka itu dipilih. Di sinilah kejujuran angka ilustrasi dijaga: di film tidak ada label apa pun dan tidak ada disclaimer lisan.
- Baris **fakta** menyebut sumbernya dan tidak pernah bertanda "perlu dicek"; fakta yang belum bisa dipastikan dibuang. Paling banyak 2 fakta.

Lihat [FACTS.md](FACTS.md): satu ilustrasi (US$1 = Rp20.000) dan satu fakta tanpa angka (kedelai untuk tempe banyak diimpor; UN Comtrade 2023, angka yang sudah diperiksa untuk film dollar).

## Riset web: bawaannya mati

Skenario hipotetis tidak perlu riset. Untuk film Bagaimana Jika, Render Studio menjalankan agent dengan `curl`, `wget`, `Invoke-WebRequest` dan sejenisnya diblokir; WebFetch dan WebSearch memang sudah diblokir untuk semua film. Pemangkasan ±15 menit riset terjadi di sini.

Riset hanya diizinkan bila brief memang meminta fakta spesifik: centang **Izinkan riset web** di wizard, atau jalankan Render Studio dengan `WHATIF_RESEARCH=1`. Bahkan saat itu, agent paling banyak mencari 2 fakta dengan batas 5 menit; angka yang tidak terverifikasi dibuang atau dijadikan ilustrasi (FACTS.md jenis `ilustrasi`).

## Per beat: helper Doodle Cerita

| Beat | Di layar | Helper (`styles/doodle-cerita/engine/whatif.js`) |
|---|---|---|
| hook | sudut pandangmu saat bangun: tangan memegang HP, layar kurs US$1 = Rp20.000 | `board` + `signCanvas` dari `scenes.js` (layar HP sebagai papan) |
| skenario | label harga HP, laptop, barang belanjaan naik satu per satu | `makePriceMontage` |
| eskalasi | kapal impor, lalu warung tempe Bu Tuti: label harga kedelai naik | `board` + `signCanvas`; `makePriceMontage` |
| twist | "Tapi anehnya": layar terbelah, warung di kiri, freelancer dan eksportir kopi di kanan | `makeSplit` (YANG RUGI / YANG UNTUNG) |
| insight | kartu kutipan v12 di papan | `board` + `signCanvas` dari `scenes.js` |
| penutup | layar HP-mu, lalu dompet dan piring di meja | `board` + `signCanvas` |
| cta | dunia penutup tetap hidup; pada kalimat "Komen di bawah …" tokohnya menunjukkan karton, papan tulis atau HP berisi nama channel, lalu tombol follow dan subscribe muncul berurutan (saat pertanyaan sebelumnya: belum ada tombol, tokohnya berpikir) | `makeEndScene(world, { vo: VO, kind, who, callback, channel })` dari `ending.js`, kamera `ctaPush` dari `grammar.js` (push-in perlahan) |

## Hasil linter

```text
SCRIPT WARN · 18 baris · bagaimana-jika · genre-bagaimana-jika
  PASS beats    7 beat terisi, urut (18 baris)
  PASS hook     baris pertama adalah beat hook (belum ada timeline suara)
  PASS numbers  2 angka, semua di FACTS.md
  PASS filler   tidak ada kalimat pengisi
  WARN length   terlalu panjang untuk waktunya: hook 107/71 karakter, skenario 250/130 karakter, eskalasi 351/143 karakter, twist 264/143 karakter, insight 218/130 karakter
  WARN tanya    v1: pembuka "Bagaimana jika besok pagi kamu bangun tidur…"; terlalu lama: 7.1 dtk (perkiraan 15 karakter/dtk; batas 5 dtk)
  PASS tokoh    "Bu Tuti" (diminta di wizard) di 2 baris (v7+v8)
  WARN objek    "dompet" baru muncul di penutup
  PASS twist    kontras di v9+v10+v11 ("tapi")
  PASS insight  v12 (quote): 9 kata (paling banyak 14)
  PASS ilustrasi 2 angka ilustrasi, semua di FACTS.md jenis ilustrasi, tanpa label layar (v1: 1, v1: 20)
  PASS fakta    1 fakta eksternal, bersumber
  PASS penutup  penutup di v15+v16+v17; 2 angka ilustrasi dicatat di FACTS.md, tanpa disclaimer lisan
  PASS framing  KEJUTAN: "besok pagi" (lompat waktu "besok pagi" boleh)
  PASS cta      CTA persis diucapkan di v18 (beat terakhir)
  PASS pov_kamu "kamu" 5× di narasi (v1+v2+v3+v4); paling sedikit 2, tanpa beat cta
  PASS hook_imajinatif v1 diawali "bagaimana jika" dengan "kamu"
  PASS sensory  "kamu mulai merasakan" di v3
  PASS dramatis "anehnya" di v9
  PASS penutup_tanya pertanyaan ke penonton di v17: "Menurut kamu, Indonesia siap nggak kalau ini terjadi?"
```
