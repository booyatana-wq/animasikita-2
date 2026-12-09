# Contoh emas: genre Bagaimana Jika (60 dtk)

Rujukan agent untuk setiap film **Bagaimana Jika**. Brief Render Studio menunjuk ke file ini. Agent membacanya sebelum menulis `lines.json`, lalu meniru **bentuknya** (pertanyaan, tokoh bernama dengan objek, tiga dampak, kontras, satu kalimat kutipan, objek kembali). Cerita dan angkanya tidak ditiru, kecuali topiknya memang sama.

File di folder ini adalah satu "film" kecil yang bisa diperiksa linter:

```powershell
node tools/script_lint.mjs docs/genre-bagaimana-jika
```

Hasilnya **SCRIPT PASS**: 13 cek lulus (lihat bawah). Isi folder: `lines.json` (naskah), `beats.json` (beat sheet 60 dtk yang ditulis Render Studio), `FACTS.md` (angka dan jenisnya).

## Kenapa genre ini perlu aturan sendiri

Film what-if pertama (`films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah`, commit 46cfb5f) dibuat dengan tujuan **Edukasi**, bawaan Doodle Cerita. Hasilnya menunjukkan empat kelemahan sistemik:

1. Narasi jadi laporan statistik: 2,27 juta ton, 86 %, 77,63 %. Padahal genre ini butuh imajinasi.
2. Agent meriset web ±15 menit lewat `curl` dan tetap gagal memverifikasi 77,63 % (Bank Dunia 58,45 %, metodenya beda).
3. Tidak ada twist, tidak ada karakter bernama yang konsisten, dan tidak ada perkembangan emosi.
4. Angka ilustrasi (7 → 5 karung) tidak berlabel "contoh" di layar.

Film itu tidak diubah; ia menjadi kasus uji. `node tools/script_lint.mjs films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah --genre bagaimana-jika` memberi **FAIL**, dengan alasan per cek untuk keempat kelemahan di atas (tes: `app/test/script-lint.test.mjs`).

## Naskah (±678 karakter)

| Beat | Waktu | Emosi | Anggaran karakter | Naskah |
|---|---|---|---|---|
| hook | 0–4 dtk | penasaran | 57 | Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah? *(CONTOH)* |
| skenario | 4–14 dtk | akrab | 143 | Bu Tuti buka warung. Kemarin, seratus ribu cukup buat belanja kedelai seminggu. *(CONTOH)* Hari ini, uang yang sama cuma dapat lima karung. Bukan tujuh. *(CONTOH)* |
| eskalasi | 14–26 dtk | cemas | 171 | Dan bukan cuma kedelai. Bensin naik. Obat naik. Sparepart motor naik. Semua yang datang dari luar negeri, harganya ikut naik. |
| twist | 26–38 dtk | kaget | 171 | Tapi ada yang tersenyum. Petani kopi yang jual ke luar negeri. Tiap dolar yang masuk, sekarang jadi lebih banyak rupiah. |
| insight | 38–50 dtk | paham | 171 | Jadi dolar naik bukan cuma angka di layar. Yang rugi: yang beli barang impor. Yang untung: yang jual ke luar negeri. *(quote)* |
| penutup | 50–60 dtk | hangat | 143 | Dan yang paling terasa? Tempe di piringmu. Karena kedelainya impor, kurs bisa terasa sampai ke meja makan. |

- **Tokoh:** Bu Tuti, pemilik warung. Namanya diucapkan di v2 dan tampil lagi di papan "WARUNG BU TUTI" saat penutup (`"screen"` di v10). Linter menghitung suara dan teks layar, jadi tokohnya muncul di 2 baris.
- **Objek personal:** kedelai (belanjaan Bu Tuti). Muncul di skenario, lalu kembali di penutup ("kedelainya impor").
- **Twist:** petani kopi yang menjual ke luar negeri justru untung. Ditulis sebagai kontras ("Tapi ada yang tersenyum"), tanpa angka.
- **Insight:** v9 (`"quote": true`, 13 kata) adalah kalimat yang bisa dikutip.
- **Penutup:** objek kembali, dan layar menampilkan "CONTOH, BUKAN RAMALAN" (`"screen"` di v11).

## lines.json: field khusus genre ini

| Field | Arti |
|---|---|
| `"beat"` | id beat dari `beats.json` (wajib di semua genre) |
| `"contoh": true` | baris ini mengucapkan angka ilustrasi; film menampilkan label CONTOH bersamanya (`makeSubs(..., { contoh: [...] })` di Doodle Cerita) |
| `"screen": ["…"]` | teks yang tampil di layar selama baris ini dan perlu dibaca linter (nama tokoh di papan, "CONTOH, BUKAN RAMALAN") |
| `"quote": true` | baris insight yang bisa dikutip (paling banyak 14 kata) |

```json
[
 {"id":"v1","beat":"hook","text":"Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah?","contoh":true,"screen":["US$1 = Rp20.000"]},
 {"id":"v2","beat":"skenario","text":"Bu Tuti buka warung. Kemarin, seratus ribu cukup buat belanja kedelai seminggu.","contoh":true,"screen":["WARUNG BU TUTI"]},
 {"id":"v3","beat":"skenario","text":"Hari ini, uang yang sama cuma dapat lima karung. Bukan tujuh.","contoh":true},
 {"id":"v4","beat":"eskalasi","text":"Dan bukan cuma kedelai. Bensin naik. Obat naik. Sparepart motor naik."},
 {"id":"v5","beat":"eskalasi","text":"Semua yang datang dari luar negeri, harganya ikut naik."},
 {"id":"v6","beat":"twist","text":"Tapi ada yang tersenyum. Petani kopi yang jual ke luar negeri."},
 {"id":"v7","beat":"twist","text":"Tiap dolar yang masuk, sekarang jadi lebih banyak rupiah."},
 {"id":"v8","beat":"insight","text":"Jadi dolar naik bukan cuma angka di layar."},
 {"id":"v9","beat":"insight","text":"Yang rugi: yang beli barang impor. Yang untung: yang jual ke luar negeri.","quote":true},
 {"id":"v10","beat":"penutup","text":"Dan yang paling terasa? Tempe di piringmu.","screen":["WARUNG BU TUTI"]},
 {"id":"v11","beat":"penutup","text":"Karena kedelainya impor, kurs bisa terasa sampai ke meja makan.","screen":["CONTOH, BUKAN RAMALAN"]}
]
```

## beats.json (60 dtk)

Render Studio menulis file ini ke folder film baru saat wizard membuat film Bagaimana Jika. Field `character`, `object` dan `twist` diambil dari field opsional wizard; bila kosong, agent yang mengisinya. `research` bernilai `false` kecuali riset web diizinkan.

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
    26
   ],
   "max_chars": 171,
   "required": true,
   "emo": "cemas"
  },
  {
   "id": "twist",
   "fn": "twist",
   "label": "Twist",
   "hint": "pihak yang justru untung, sebagai kontras (\"Tapi …\"), bukan fakta tambahan (split-screen kontras)",
   "t": [
    26,
    38
   ],
   "max_chars": 171,
   "required": true,
   "emo": "kaget"
  },
  {
   "id": "insight",
   "fn": "insight",
   "label": "Insight",
   "hint": "satu kalimat yang bisa dikutip, paling banyak 14 kata (\"quote\": true)",
   "t": [
    38,
    50
   ],
   "max_chars": 171,
   "required": true,
   "emo": "paham"
  },
  {
   "id": "penutup",
   "fn": "penutup",
   "label": "Penutup",
   "hint": "objek personal kembali + \"contoh, bukan ramalan\" (diucapkan atau tampil)",
   "t": [
    50,
    60
   ],
   "max_chars": 143,
   "required": true,
   "emo": "hangat"
  }
 ],
 "character": "Bu Tuti",
 "object": "kedelai",
 "twist": "petani kopi yang menjual ke luar negeri justru untung",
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

## Hasil linter

```text
SCRIPT PASS · 11 baris · bagaimana-jika · genre-bagaimana-jika
  PASS beats    6 beat terisi, urut (11 baris)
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
```
