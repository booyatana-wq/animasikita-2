# Contoh emas: genre Bagaimana Jika (60 dtk)

Rujukan agent untuk setiap film **Bagaimana Jika**. Brief Render Studio menunjuk ke file ini. Agent membacanya sebelum menulis `lines.json`, lalu meniru **bentuknya**: ajakan berimajinasi, kamu dengan objekmu sendiri, tiga dampak, belokan dramatis, satu kalimat kutipan, objek kembali dengan pertanyaan untukmu, lalu CTA. Cerita, angka dan **frasa** contoh tidak ditiru.

> **Narator mengajak penonton sebagai tokoh, bukan karakter ketiga. Hindari "Bu Tuti", "Pak Darto", atau nama ketiga lainnya kecuali ada alasan khusus** (field **Karakter** di wizard diisi). Channel ini *speculative storytelling*, bukan edukasi ekonomi: nadanya santai, dramatis dan sedikit imajinatif, seperti Kurzgesagt versi Indonesia.

> **Frasa contoh tidak boleh disalin; hanya struktur yang tetap.** Semua hook di file ini (dolar, terbang, dinosaurus, semut) adalah contoh bentuk. Film baru menulis pembukanya sendiri. Linter memberi WARN "hook monoton" bila frasa framing sebuah hook sudah dipakai film what-if lain di `films/` atau contoh di `hooks.json`.

File di folder ini adalah satu "film" kecil yang bisa diperiksa linter:

```powershell
node tools/script_lint.mjs docs/genre-bagaimana-jika
```

Hasilnya **SCRIPT PASS**: 20 cek lulus (lihat bawah). Isi folder:

- `lines.json`: naskah;
- `beats.json`: beat sheet 60 dtk yang ditulis Render Studio;
- `FACTS.md`: angka dan jenisnya;
- `hooks.json`: empat hook contoh, satu per jenis skenario.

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
| Hook | ajakan berimajinasi, bukan pernyataan: "Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …", "Andaikan …" | `hook_imajinatif` |
| Momen indrawi | apa yang kamu lihat, dengar, rasakan, cek, buka atau pegang | `sensory`: "kamu lihat", "kamu dengar", "kamu rasakan", "kamu cek", "kamu buka", "kamu pegang" |
| Belokan dramatis | satu jeda sebelum kejutan | `dramatis`: "eh tunggu", "tapi coba tebak", "dan yang aneh", "tapi tunggu", "anehnya" |
| Penutup | objek kembali, "contoh, bukan ramalan", lalu satu pertanyaan langsung ke penonton | `penutup_tanya`: ada "?" di beat penutup (beat terakhir sebelum CTA) |

## Hook: pembuka imajinatif, framing mengikuti jenis skenario

Setiap hook dibuka dengan ajakan berimajinasi ("Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …", "Andaikan …"), paling lama 4 detik. Cara membingkainya mengikuti **jenis skenario**:

- `beats.json` menyimpan jenisnya sebagai `"scenario"`;
- wizard menyarankannya dari judul (mis. "masih hidup" → `SEJARAH_ALTERNATIF`, "sebesar" → `SKALA`, "tidak ada" → `HILANG_ADA`).

| Jenis | Framing | Lompat waktu ("besok pagi", "tiba-tiba") |
|---|---|---|
| `KEJUTAN` | perubahan mendadak di dunia sekarang; boleh lompat waktu ("besok pagi", "tiba-tiba") | boleh |
| `KEMAMPUAN` | kamu (atau kita) bisa sesuatu yang mustahil; framing personal, tanpa lompat waktu ("mulai detik ini" boleh: awal kemampuan) | **dilarang** (FAIL) |
| `SEJARAH_ALTERNATIF` | masa lalu yang berbeda (kontrafaktual); dilarang frasa lompat waktu | **dilarang** (FAIL) |
| `SKALA` | perbandingan ukuran ("sebesar …", "seribu kali lebih …") | **dilarang** (FAIL) |
| `HILANG_ADA` | sesuatu lenyap (atau muncul) dari dunia: disappearance | **dilarang** (FAIL) |

Linter (cek `framing`):

- Hook tanpa frasa yang cocok dengan jenisnya: WARN, atau FAIL bila SCRIPT_STRICT.
- Frasa lompat waktu pada jenis selain `KEJUTAN`: FAIL. Pengecualian `KEMAMPUAN`: frasa waktu tepat setelah "mulai" ("mulai detik ini kamu bisa …") adalah awal kemampuan, bukan lompat waktu.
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

## Naskah (±740 karakter; anggaran 60 dtk: 856)

| Beat | Waktu | Emosi | Anggaran karakter | Naskah |
|---|---|---|---|---|
| hook | 0–4 dtk | penasaran | 57 | Bayangkan kamu bangun, cek HP, dan satu dolar jadi dua puluh ribu. |
| skenario | 4–14 dtk | akrab | 143 | Kamu buka aplikasi belanja. Barang yang kemarin kamu simpan di keranjang? Semuanya naik. Kamu lihat sekali lagi. Bukan salah baca. |
| eskalasi | 14–25 dtk | cemas | 157 | Lalu kamu ke warung. Tempe makin tipis, karena kedelainya impor. Bensin naik. Obat naik. Bahkan casing HP yang mau kamu beli ikut naik. |
| twist | 25–36 dtk | kaget | 157 | Eh, tunggu. Di kebun kopi, ada yang justru tersenyum. Petani yang menjual ke luar negeri dibayar dolar, dan tiap dolar kini jadi lebih banyak rupiah. |
| insight | 36–46 dtk | paham | 143 | Dolar yang sama bikin sebagian orang cemas, dan sebagian lain tersenyum. *(quote)* |
| penutup | 46–55 dtk | hangat | 128 | Kamu taruh lagi HP-mu. Ini contoh, bukan ramalan. Tapi kalau besok kurs benar-benar naik, kamu ada di pihak mana? |
| cta | 55–60 dtk | mengajak | 71 | Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe. |

- **Jenis skenario:** `KEJUTAN`, perubahan mendadak di dunia sekarang ("satu dolar jadi dua puluh ribu").
- **Tokoh:** kamu. Narator tidak pernah bercerita tentang orang ketiga; "kamu" muncul di 7 baris, dan `beats.json` "character" kosong.
- **Objek personal:** HP-mu. Kamu cek di hook, casing-nya ikut naik di eskalasi, lalu kamu taruh lagi di penutup.
- **Momen indrawi:** "Kamu buka aplikasi belanja" (v2), "Kamu lihat sekali lagi" (v3).
- **Twist:** "Eh, tunggu." (v6), lalu petani kopi yang menjual ke luar negeri justru tersenyum. Kontras, tanpa angka.
- **Insight:** v8 (`"quote": true`, 11 kata) adalah kalimat yang bisa dikutip.
- **Penutup:** HP kembali, narasi v9 mengucapkan "contoh, bukan ramalan" (tidak ada label atau stempel CONTOH di layar, di film mana pun), dan v10 bertanya langsung: "kamu ada di pihak mana?"
- **CTA:** v11 diucapkan persis, di 5 detik terakhir, di atas end card. Kalimat bawaannya "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe." Kalimat ini bisa diganti lewat field **CTA** di wizard, dan selalu menjadi baris terakhir film.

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
  "text": "Bayangkan kamu bangun, cek HP, dan satu dolar jadi dua puluh ribu."
 },
 {
  "id": "v2",
  "beat": "skenario",
  "text": "Kamu buka aplikasi belanja. Barang yang kemarin kamu simpan di keranjang? Semuanya naik."
 },
 {
  "id": "v3",
  "beat": "skenario",
  "text": "Kamu lihat sekali lagi. Bukan salah baca."
 },
 {
  "id": "v4",
  "beat": "eskalasi",
  "text": "Lalu kamu ke warung. Tempe makin tipis, karena kedelainya impor."
 },
 {
  "id": "v5",
  "beat": "eskalasi",
  "text": "Bensin naik. Obat naik. Bahkan casing HP yang mau kamu beli ikut naik."
 },
 {
  "id": "v6",
  "beat": "twist",
  "text": "Eh, tunggu. Di kebun kopi, ada yang justru tersenyum."
 },
 {
  "id": "v7",
  "beat": "twist",
  "text": "Petani yang menjual ke luar negeri dibayar dolar, dan tiap dolar kini jadi lebih banyak rupiah."
 },
 {
  "id": "v8",
  "beat": "insight",
  "text": "Dolar yang sama bikin sebagian orang cemas, dan sebagian lain tersenyum.",
  "quote": true
 },
 {
  "id": "v9",
  "beat": "penutup",
  "text": "Kamu taruh lagi HP-mu. Ini contoh, bukan ramalan."
 },
 {
  "id": "v10",
  "beat": "penutup",
  "text": "Tapi kalau besok kurs benar-benar naik, kamu ada di pihak mana?"
 },
 {
  "id": "v11",
  "beat": "cta",
  "text": "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.",
  "screen": [
   "AnimasiKita · FOLLOW · SUBSCRIBE"
  ]
 }
]
```

## beats.json (60 dtk)

Render Studio menulis file ini ke folder film baru saat wizard membuat film Bagaimana Jika. Field-nya:

| Field | Isi |
|---|---|
| `scenario` | jenis skenario, dari wizard (disarankan dari judul) |
| `character` | kosong (bawaan): penonton tokohnya. Diisi hanya bila wizard meminta karakter pendukung |
| `object`, `twist` | dari field opsional wizard; bila kosong, agent yang mengisinya |
| `cta` | kalimat CTA yang diucapkan (bawaan seperti di atas) |
| `channel` | nama channel di end card (opsional) |
| `research` | `false` kecuali riset web diizinkan |

Hook selalu 0–4 dtk dan CTA selalu 5 dtk terakhir. Beat di antaranya berbagi sisa waktu. Untuk 60 dtk jadinya:

| Beat | Waktu |
|---|---|
| skenario | 4–14 |
| eskalasi | 14–25 |
| twist | 25–36 |
| insight | 36–46 |
| penutup | 46–55 |
| cta | 55–60 |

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
   "hint": "diawali \"Bayangkan kamu …\", \"Coba bayangkan …\", \"Kalau kamu …\" atau \"Andaikan …\" (bukan pernyataan), diucapkan di baris pertama, paling lama 4 detik",
   "t": [
    0,
    4
   ],
   "max_chars": 57,
   "required": true,
   "emo": "penasaran"
  },
  {
   "id": "skenario",
   "fn": "skenario",
   "label": "Skenario",
   "hint": "kamu (penonton) sebagai tokoh di dunianya, dengan satu objek personal dan satu momen indrawi (\"kamu lihat …\"); angka ilustrasi bulat (FACTS.md: ilustrasi)",
   "t": [
    4,
    14
   ],
   "max_chars": 143,
   "required": true,
   "emo": "akrab"
  },
  {
   "id": "eskalasi",
   "fn": "eskalasi",
   "label": "Eskalasi",
   "hint": "montage 3 dampak yang makin luas, masing-masing benda atau aksi (montage label harga naik)",
   "t": [
    14,
    25
   ],
   "max_chars": 157,
   "required": true,
   "emo": "cemas"
  },
  {
   "id": "twist",
   "fn": "twist",
   "label": "Twist",
   "hint": "pihak yang justru untung, sebagai kontras dramatis (\"Eh, tunggu …\", \"Tapi …\"), bukan fakta tambahan (split-screen kontras)",
   "t": [
    25,
    36
   ],
   "max_chars": 157,
   "required": true,
   "emo": "kaget"
  },
  {
   "id": "insight",
   "fn": "insight",
   "label": "Insight",
   "hint": "satu kalimat yang bisa dikutip, paling banyak 14 kata (\"quote\": true)",
   "t": [
    36,
    46
   ],
   "max_chars": 143,
   "required": true,
   "emo": "paham"
  },
  {
   "id": "penutup",
   "fn": "penutup",
   "label": "Penutup: objek + pertanyaan",
   "hint": "objek personal kembali + \"contoh, bukan ramalan\" diucapkan (tanpa label layar) + satu pertanyaan langsung ke penonton (\"…?\")",
   "t": [
    46,
    55
   ],
   "max_chars": 128,
   "required": true,
   "emo": "hangat"
  },
  {
   "id": "cta",
   "fn": "cta",
   "label": "CTA",
   "hint": "ajakan follow/subscribe, diucapkan persis seperti beats.json \"cta\", di atas end card (makeEndCard)",
   "t": [
    55,
    60
   ],
   "max_chars": 71,
   "required": true,
   "emo": "mengajak"
  }
 ],
 "scenario": "KEJUTAN",
 "character": "",
 "object": "HP",
 "twist": "petani kopi yang menjual ke luar negeri justru untung",
 "cta": "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.",
 "channel": "AnimasiKita",
 "research": false
}
```

## FACTS.md: jenis angka

Satu tabel `| Angka | Jenis | Dipakai di | Sumber |`, dengan Jenis `ilustrasi` atau `fakta`. FACTS.md adalah catatan internal; penonton tidak melihatnya:

- Setiap angka yang diucapkan atau tampil punya satu baris.
- Baris **ilustrasi** menjelaskan cara angka itu dipilih. Di film, angka ilustrasi tidak diberi label apa pun; penutup mengucapkan "contoh, bukan ramalan".
- Baris **fakta** menyebut sumbernya dan tidak pernah bertanda "perlu dicek"; fakta yang belum bisa dipastikan dibuang. Paling banyak 2 fakta.

Lihat [FACTS.md](FACTS.md): satu ilustrasi (kurs Rp20.000) dan satu fakta tanpa angka (kedelai banyak diimpor; UN Comtrade 2023, angka yang sudah diperiksa untuk film dollar).

## Riset web: bawaannya mati

Skenario hipotetis tidak perlu riset. Untuk film Bagaimana Jika, Render Studio menjalankan agent dengan `curl`, `wget`, `Invoke-WebRequest` dan sejenisnya diblokir; WebFetch dan WebSearch memang sudah diblokir untuk semua film. Pemangkasan ±15 menit riset terjadi di sini.

Riset hanya diizinkan bila brief memang meminta fakta spesifik: centang **Izinkan riset web** di wizard, atau jalankan Render Studio dengan `WHATIF_RESEARCH=1`. Bahkan saat itu, agent paling banyak mencari 2 fakta dengan batas 5 menit; angka yang tidak terverifikasi dibuang atau dijadikan ilustrasi (FACTS.md jenis `ilustrasi`).

## Per beat: helper Doodle Cerita

| Beat | Di layar | Helper (`styles/doodle-cerita/engine/whatif.js`) |
|---|---|---|
| hook | sudut pandangmu: tangan memegang HP, layar kurs US$1 = Rp20.000 | `board` + `signCanvas` dari `scenes.js` (layar HP sebagai papan) |
| skenario | keranjang belanja di layar HP; harga di dalamnya naik | `board` + `signCanvas`; subtitle biasa (`makeSubs`) |
| eskalasi | montage label harga: tempe, bensin, obat, casing HP | `makePriceMontage` |
| twist | "Eh, tunggu": layar terbelah, warung di kiri, kebun kopi di kanan | `makeSplit` (YANG RUGI / YANG UNTUNG) |
| insight | kartu kutipan di papan | `board` + `signCanvas` dari `scenes.js` |
| penutup | HP diletakkan di meja; pertanyaan "kamu ada di pihak mana?" lewat suara dan subtitle | `board` + `signCanvas` |
| cta | end card: nama channel, tombol FOLLOW dan SUBSCRIBE (subscribe "ditekan" di akhir); subtitle CTA di bawahnya | `makeEndCard({ channel })`, kamera di `userData.A.cam` → `userData.A.target` menjaga kartu di atas pita subtitle |

## Hasil linter

```text
SCRIPT PASS · 11 baris · bagaimana-jika · genre-bagaimana-jika
  PASS beats    7 beat terisi, urut (11 baris)
  PASS hook     baris pertama adalah beat hook (belum ada timeline suara)
  PASS numbers  1 angka, semua di FACTS.md
  PASS filler   tidak ada kalimat pengisi
  PASS length   setiap beat muat di waktunya
  PASS tanya    v1: pembuka "Bayangkan kamu bangun…"; 4.4 dtk (perkiraan 15 karakter/dtk; batas 4 dtk)
  PASS tokoh    penonton tokohnya: "kamu" di v1+v2+v3+v4+v5+v9+v10, tanpa tokoh ketiga bernama
  PASS objek    "HP" di v1+v5, kembali di penutup v9
  PASS twist    kontras di v6+v7 ("justru")
  PASS insight  v8 (quote): 11 kata (paling banyak 14)
  PASS ilustrasi 1 angka ilustrasi, semua di FACTS.md jenis ilustrasi, tanpa label layar (v1: 20000)
  PASS fakta    1 fakta eksternal, bersumber
  PASS penutup  "contoh, bukan ramalan" diucapkan di v9+v10
  PASS framing  KEJUTAN: "jadi"
  PASS cta      CTA persis diucapkan di v11 (beat terakhir)
  PASS pov_kamu "kamu" 8× di narasi (v1+v2+v3+v4+v5+v9+v10); paling sedikit 2, tanpa beat cta
  PASS hook_imajinatif v1 diawali "bayangkan"
  PASS sensory  "kamu lihat" di v3, "kamu buka" di v2
  PASS dramatis "eh tunggu" di v6
  PASS penutup_tanya pertanyaan ke penonton di v10: "Tapi kalau besok kurs benar-benar naik, kamu ada di pihak mana?"
```
