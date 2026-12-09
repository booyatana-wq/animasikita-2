# Contoh emas: genre Bagaimana Jika (60 dtk)

Rujukan agent untuk setiap film **Bagaimana Jika**. Brief Render Studio menunjuk ke file ini. Agent membacanya sebelum menulis `lines.json`, lalu meniru **bentuknya**: pertanyaan, tokoh bernama dengan objek, tiga dampak, kontras, satu kalimat kutipan, objek kembali, lalu CTA. Cerita, angka dan **frasa** contoh tidak ditiru.

> **Frasa contoh tidak boleh disalin; hanya struktur yang tetap.** Semua hook di file ini (dolar, terbang, dinosaurus, semut) adalah contoh bentuk. Film baru menulis pertanyaannya sendiri. Linter memberi WARN "hook monoton" bila frasa framing sebuah hook sudah dipakai film what-if lain di `films/` atau contoh di `hooks.json`.

File di folder ini adalah satu "film" kecil yang bisa diperiksa linter:

```powershell
node tools/script_lint.mjs docs/genre-bagaimana-jika
```

Hasilnya **SCRIPT PASS**: 15 cek lulus (lihat bawah). Isi folder:

- `lines.json`: naskah;
- `beats.json`: beat sheet 60 dtk yang ditulis Render Studio;
- `FACTS.md`: angka dan jenisnya;
- `hooks.json`: empat hook contoh, satu per jenis skenario.

## Kenapa genre ini perlu aturan sendiri

Film what-if pertama (`films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah`, commit 46cfb5f) dibuat dengan tujuan **Edukasi**, bawaan Doodle Cerita. Hasilnya menunjukkan empat kelemahan sistemik:

1. Narasi jadi laporan statistik: 2,27 juta ton, 86 %, 77,63 %. Padahal genre ini butuh imajinasi.
2. Agent meriset web ±15 menit lewat `curl` dan tetap gagal memverifikasi 77,63 % (Bank Dunia 58,45 %, metodenya beda).
3. Tidak ada twist, tidak ada karakter bernama yang konsisten, dan tidak ada perkembangan emosi.
4. Angka ilustrasi (7 → 5 karung) tidak berlabel "contoh" di layar.

Film itu tidak diubah; ia menjadi kasus uji. `node tools/script_lint.mjs films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah --genre bagaimana-jika` memberi **FAIL**, dengan alasan per cek untuk keempat kelemahan di atas (tes: `app/test/whatif.test.mjs`).

## Hook: signature tetap, framing mengikuti jenis skenario

Setiap hook tetap berbentuk "Bagaimana jika …?" atau "Bayangkan …", paling lama 4 detik. Cara membingkainya mengikuti **jenis skenario**:

- `beats.json` menyimpan jenisnya sebagai `"scenario"`;
- wizard menyarankannya dari judul (mis. "masih hidup" → `SEJARAH_ALTERNATIF`, "sebesar" → `SKALA`, "tidak ada" → `HILANG_ADA`).

| Jenis | Framing | Lompat waktu ("besok pagi", "tiba-tiba") |
|---|---|---|
| `KEJUTAN` | perubahan mendadak di dunia sekarang; boleh lompat waktu ("besok pagi", "tiba-tiba") | boleh |
| `KEMAMPUAN` | kamu (atau kita) bisa sesuatu yang mustahil; framing personal, tanpa lompat waktu | **dilarang** (FAIL) |
| `SEJARAH_ALTERNATIF` | masa lalu yang berbeda (kontrafaktual); dilarang frasa lompat waktu | **dilarang** (FAIL) |
| `SKALA` | perbandingan ukuran ("sebesar …", "seribu kali lebih …") | **dilarang** (FAIL) |
| `HILANG_ADA` | sesuatu lenyap (atau muncul) dari dunia: disappearance | **dilarang** (FAIL) |

Linter (cek `framing`):

- Hook tanpa frasa yang cocok dengan jenisnya: WARN, atau FAIL bila SCRIPT_STRICT.
- Frasa lompat waktu pada jenis selain `KEJUTAN`: FAIL.
- Frasa framing yang juga muncul di hook film what-if lain atau di contoh: WARN "hook monoton".

Empat hook contoh (`hooks.json`), masing-masing lulus cek `framing` untuk jenisnya. **Strukturnya** yang dicontoh, bukan kata-katanya:

| Contoh | Jenis | Hook |
|---|---|---|
| dolar | `KEJUTAN` | Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah? |
| terbang | `KEMAMPUAN` | Bagaimana jika kamu bisa terbang seperti burung? |
| dinosaurus | `SEJARAH_ALTERNATIF` | Bagaimana jika asteroid itu meleset, dan dinosaurus masih ada? |
| semut | `SKALA` | Bagaimana jika semut sebesar kucing? |

Uji bukti (di `app/test/whatif.test.mjs`), keduanya dengan jenis `SEJARAH_ALTERNATIF`:

| Hook | `framing` | Alasan |
|---|---|---|
| Bagaimana jika besok pagi dinosaurus hidup? | **FAIL** | "besok pagi" adalah lompat waktu, yang dilarang untuk sejarah alternatif; framingnya juga tidak kontrafaktual |
| Bagaimana jika dinosaurus tidak pernah punah? | **PASS** | kontrafaktual masa lalu ("tidak pernah"), tanpa lompat waktu |

## Naskah (±748 karakter; anggaran 60 dtk: 856)

| Beat | Waktu | Emosi | Anggaran karakter | Naskah |
|---|---|---|---|---|
| hook | 0–4 dtk | penasaran | 57 | Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah? *(CONTOH)* |
| skenario | 4–14 dtk | akrab | 143 | Bu Tuti buka warung. Kemarin, seratus ribu cukup buat belanja kedelai seminggu. *(CONTOH)* Hari ini, uang yang sama cuma dapat lima karung. Bukan tujuh. *(CONTOH)* |
| eskalasi | 14–25 dtk | cemas | 157 | Dan bukan cuma kedelai. Bensin naik. Obat naik. Sparepart motor naik. Semua yang datang dari luar negeri, harganya ikut naik. |
| twist | 25–36 dtk | kaget | 157 | Tapi ada yang tersenyum. Petani kopi yang jual ke luar negeri. Tiap dolar yang masuk, sekarang jadi lebih banyak rupiah. |
| insight | 36–46 dtk | paham | 143 | Jadi dolar naik bukan cuma angka di layar. Yang rugi: yang beli barang impor. Yang untung: yang jual ke luar negeri. *(quote)* |
| penutup | 46–55 dtk | hangat | 128 | Dan yang paling terasa? Tempe di piringmu. Karena kedelainya impor, kurs bisa terasa sampai ke meja makan. |
| cta | 55–60 dtk | mengajak | 71 | Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe. |

- **Jenis skenario:** `KEJUTAN`, perubahan mendadak di dunia sekarang, jadi "besok pagi" boleh.
- **Tokoh:** Bu Tuti, pemilik warung. Namanya diucapkan di v2 dan tampil lagi di papan "WARUNG BU TUTI" saat penutup (`"screen"` di v10). Linter menghitung suara dan teks layar, jadi tokohnya muncul di 2 baris.
- **Objek personal:** kedelai (belanjaan Bu Tuti). Muncul di skenario, lalu kembali di penutup ("kedelainya impor").
- **Twist:** petani kopi yang menjual ke luar negeri justru untung. Ditulis sebagai kontras ("Tapi ada yang tersenyum"), tanpa angka.
- **Insight:** v9 (`"quote": true`, 13 kata) adalah kalimat yang bisa dikutip.
- **Penutup (objek):** objek kembali, dan layar menampilkan "CONTOH, BUKAN RAMALAN" (`"screen"` di v11).
- **CTA:** v12 diucapkan persis, di 5 detik terakhir, di atas end card. Kalimat bawaannya "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe." Kalimat ini bisa diganti lewat field **CTA** di wizard, dan selalu menjadi baris terakhir film.

## lines.json: field khusus genre ini

| Field | Arti |
|---|---|
| `"beat"` | id beat dari `beats.json` (wajib di semua genre); baris CTA memakai `"cta"` dan selalu terakhir |
| `"contoh": true` | baris ini mengucapkan angka ilustrasi; film menampilkan label CONTOH bersamanya (`makeSubs(..., { contoh: [...] })` di Doodle Cerita) |
| `"screen": ["…"]` | teks yang tampil di layar selama baris ini dan perlu dibaca linter (nama tokoh di papan, "CONTOH, BUKAN RAMALAN") |
| `"quote": true` | baris insight yang bisa dikutip (paling banyak 14 kata) |

```json
[
 {
  "id": "v1",
  "beat": "hook",
  "text": "Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah?",
  "contoh": true,
  "screen": [
   "US$1 = Rp20.000"
  ]
 },
 {
  "id": "v2",
  "beat": "skenario",
  "text": "Bu Tuti buka warung. Kemarin, seratus ribu cukup buat belanja kedelai seminggu.",
  "contoh": true,
  "screen": [
   "WARUNG BU TUTI"
  ]
 },
 {
  "id": "v3",
  "beat": "skenario",
  "text": "Hari ini, uang yang sama cuma dapat lima karung. Bukan tujuh.",
  "contoh": true
 },
 {
  "id": "v4",
  "beat": "eskalasi",
  "text": "Dan bukan cuma kedelai. Bensin naik. Obat naik. Sparepart motor naik."
 },
 {
  "id": "v5",
  "beat": "eskalasi",
  "text": "Semua yang datang dari luar negeri, harganya ikut naik."
 },
 {
  "id": "v6",
  "beat": "twist",
  "text": "Tapi ada yang tersenyum. Petani kopi yang jual ke luar negeri."
 },
 {
  "id": "v7",
  "beat": "twist",
  "text": "Tiap dolar yang masuk, sekarang jadi lebih banyak rupiah."
 },
 {
  "id": "v8",
  "beat": "insight",
  "text": "Jadi dolar naik bukan cuma angka di layar."
 },
 {
  "id": "v9",
  "beat": "insight",
  "text": "Yang rugi: yang beli barang impor. Yang untung: yang jual ke luar negeri.",
  "quote": true
 },
 {
  "id": "v10",
  "beat": "penutup",
  "text": "Dan yang paling terasa? Tempe di piringmu.",
  "screen": [
   "WARUNG BU TUTI"
  ]
 },
 {
  "id": "v11",
  "beat": "penutup",
  "text": "Karena kedelainya impor, kurs bisa terasa sampai ke meja makan.",
  "screen": [
   "CONTOH, BUKAN RAMALAN"
  ]
 },
 {
  "id": "v12",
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
| `character`, `object`, `twist` | dari field opsional wizard; bila kosong, agent yang mengisinya |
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
   "label": "Hook: pertanyaan imajinatif",
   "hint": "\"Bagaimana jika …?\" atau \"Bayangkan …\", diucapkan di baris pertama, paling lama 4 detik",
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
   "hint": "tokoh bernama di dunianya, dengan satu objek personal; angka ilustrasi berlabel CONTOH",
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
   "hint": "pihak yang justru untung, sebagai kontras (\"Tapi …\"), bukan fakta tambahan (split-screen kontras)",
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
   "label": "Penutup: objek",
   "hint": "objek personal kembali + \"contoh, bukan ramalan\" (diucapkan atau tampil)",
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
 "character": "Bu Tuti",
 "object": "kedelai",
 "twist": "petani kopi yang menjual ke luar negeri justru untung",
 "cta": "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.",
 "channel": "AnimasiKita",
 "research": false
}
```

## FACTS.md: jenis angka

Satu tabel `| Angka | Jenis | Dipakai di | Sumber | Label layar |`, dengan Jenis `ilustrasi` atau `fakta`:

- Setiap angka yang diucapkan atau tampil punya satu baris.
- Baris **ilustrasi** menjelaskan cara angka itu dipilih dan diberi label layar CONTOH.
- Baris **fakta** menyebut sumbernya dan tidak pernah bertanda "perlu dicek"; fakta yang belum bisa dipastikan dibuang. Paling banyak 2 fakta.

Lihat [FACTS.md](FACTS.md): tiga ilustrasi (kurs Rp20.000, belanja Rp100.000, 7 → 5 karung) dan satu fakta tanpa angka (kedelai banyak diimpor; UN Comtrade 2023, angka yang sudah diperiksa untuk film dollar).

## Riset web: bawaannya mati

Skenario hipotetis tidak perlu riset. Untuk film Bagaimana Jika, Render Studio menjalankan agent dengan `curl`, `wget`, `Invoke-WebRequest` dan sejenisnya diblokir; WebFetch dan WebSearch memang sudah diblokir untuk semua film. Pemangkasan ±15 menit riset terjadi di sini.

Riset hanya diizinkan bila brief memang meminta fakta spesifik: centang **Izinkan riset web** di wizard, atau jalankan Render Studio dengan `WHATIF_RESEARCH=1`. Bahkan saat itu, agent paling banyak mencari 2 fakta dengan batas 5 menit; angka yang tidak terverifikasi dibuang atau dijadikan ilustrasi berlabel CONTOH.

## Per beat: helper Doodle Cerita

| Beat | Di layar | Helper (`styles/doodle-cerita/engine/whatif.js`) |
|---|---|---|
| hook | papan kurs di warung: US$1 = Rp20.000 | `contohSign` (papan berstempel CONTOH) |
| skenario | Bu Tuti di warungnya, uang dan tumpukan karung (7 → 5) | `contohStamp` di catatan belanja; subtitle v1–v3 berstempel CONTOH (`makeSubs(..., { contoh: ['v1','v2','v3'] })`) |
| eskalasi | montage label harga: kedelai, bensin, obat, sparepart | `makePriceMontage` (setiap kartu berstempel CONTOH) |
| twist | layar terbelah: warung Bu Tuti di kiri, petani kopi di kanan | `makeSplit` (YANG RUGI / YANG UNTUNG) |
| insight | kartu kutipan di papan warung | `board` + `signCanvas` dari `scenes.js` |
| penutup | piring tempe di warung Bu Tuti, papan "CONTOH, BUKAN RAMALAN" | `contohSign` |
| cta | end card: nama channel, tombol FOLLOW dan SUBSCRIBE (subscribe "ditekan" di akhir); subtitle CTA di bawahnya | `makeEndCard({ channel })`, kamera di `userData.A.cam` → `userData.A.target` menjaga kartu di atas pita subtitle |

## Hasil linter

```text
SCRIPT PASS · 12 baris · bagaimana-jika · genre-bagaimana-jika
  PASS beats    7 beat terisi, urut (12 baris)
  PASS hook     baris pertama adalah beat hook (belum ada timeline suara)
  PASS numbers  4 angka, semua di FACTS.md
  PASS filler   tidak ada kalimat pengisi
  PASS length   setiap beat muat di waktunya
  PASS tanya    v1: pertanyaan "Bagaimana jika besok pagi…"; 4.3 dtk (perkiraan 15 karakter/dtk; batas 4 dtk)
  PASS tokoh    "Bu Tuti" di 2 baris (v2+v10; paling sedikit 2)
  PASS objek    "kedelai" di v2+v4, kembali di penutup v11
  PASS twist    kontras di v6+v7 ("tapi")
  PASS insight  v9 (quote): 13 kata (paling banyak 14)
  PASS ilustrasi 4 angka ilustrasi, semua berlabel CONTOH (v1: 20000, v2: 100000, v3: 5, v3: 7)
  PASS fakta    1 fakta eksternal, bersumber
  PASS penutup  "contoh, bukan ramalan" di v10+v11
  PASS framing  KEJUTAN: "besok pagi" (lompat waktu "besok pagi" boleh)
  PASS cta      CTA persis diucapkan di v12 (beat terakhir)
```
