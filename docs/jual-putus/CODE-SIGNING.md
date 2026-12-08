# Code signing installer AnimasiKita Studio

Tanpa tanda tangan, Windows SmartScreen menampilkan "Windows protected your PC" saat installer pertama kali dijalankan. Untuk produk yang dijual, itu terlihat tidak profesional. Repo sudah siap untuk menandatangani installer; yang kurang hanya sertifikatnya, dan sertifikat harus dibeli oleh owner.

## Yang sudah disiapkan di repo

- **Hook `app/scripts/sign.cjs`.** Hook ini dipasang di `app/package.json` (`build.win.signtoolOptions.sign`, hanya SHA-256). electron-builder memanggilnya untuk setiap file:
  - exe aplikasi;
  - uninstaller;
  - installer;
  - exe portable;
  - `elevate.exe`.
- **Cara signing dipilih lewat env**, jadi tidak ada data sertifikat yang tersimpan di repo:

  | `SIGN_MODE` | Untuk | Env lain |
  |---|---|---|
  | (kosong) / `none` | build tanpa tanda tangan, seperti sekarang | `SIGN_REQUIRED=1` membuat build gagal bila mode kosong (untuk rilis) |
  | `store` | sertifikat di Windows certificate store atau token USB (SafeNet dll.) | `SIGN_CERT_SHA1` (thumbprint 40 hex), opsional `SIGNTOOL` (path `signtool.exe`) |
  | `command` | alat cloud signing dari penerbit sertifikat | `SIGN_COMMAND`, satu baris perintah dengan `{file}` |

  `SIGN_TIMESTAMP` mengatur server timestamp RFC 3161 (default `http://timestamp.digicert.com`). Dengan timestamp, tanda tangan tetap sah sesudah sertifikat kedaluwarsa.
- **Aturan log:** log hanya menampilkan mode dan nama file. Hook tidak pernah mencetak `SIGN_COMMAND` atau thumbprint. Kredensial alat cloud tetap di env alat itu sendiri. **Jangan** menulis password di dalam `SIGN_COMMAND`, karena daftar proses Windows bisa menampilkannya.
- **`npm run sign:verify`** menampilkan status tanda tangan setiap exe di `app/dist/` menurut Windows (`Get-AuthenticodeSignature`): `Valid` / `NotSigned` / `UnknownError`, penanda tangan, thumbprint dan timestamp. Dengan `SIGN_REQUIRED=1`, skrip gagal bila ada file yang tidak `Valid`.
- **Sudah diuji:**
  - unit test `app/test/sign.test.mjs` untuk mode, galat, dan rahasia yang tidak pernah tercetak;
  - satu `npm run dist` sungguhan dengan penanda tangan tiruan (`SIGN_MODE=command`, `SIGN_COMMAND="node e2e/fake-sign.cjs {file}"`): hook dipanggil untuk keenam file.

  Penandatanganan dengan sertifikat asli **belum bisa diuji**, karena sertifikatnya belum ada.

## Pilihan sertifikat (perlu dicek ulang harga dan syaratnya)

| Pilihan | Untuk Anda (individu di Indonesia) | Catatan |
|---|---|---|
| **Sertifikat OV** dari CA (SSL.com, Sectigo, DigiCert, dll.) | **Ya**, ini jalur utama | Sumber pihak ketiga menyebut kisaran ±USD 300–500 per tahun. Sejak Juni 2023, kunci OV wajib disimpan di token hardware atau di HSM cloud milik CA, jadi tidak ada lagi file `.pfx` biasa. Pakai `SIGN_MODE=store` untuk token USB, atau `SIGN_MODE=command` untuk alat cloud CA (mis. eSigner CodeSignTool di SSL.com, `smctl` di DigiCert KeyLocker). Reputasi SmartScreen dibangun perlahan, seiring jumlah unduhan. |
| **Sertifikat EV** | Ya | Lebih mahal. Sejak 2024 Microsoft tidak lagi memberi reputasi SmartScreen instan untuk EV, jadi untuk satu atau beberapa klien OV biasanya cukup. Cek lagi sebelum membeli. |
| **Azure Artifact Signing** (dulu Trusted Signing) | **Tidak, untuk individu.** Menurut beberapa sumber, individu hanya bisa dari AS/Kanada, dan organisasi dari negara tertentu (AS, Kanada, UE, Inggris; daftar lain menyebut ±12 negara). Indonesia tidak disebut. | Murah (Basic USD 9,99/bulan). Bisa relevan nanti bila penjualan lewat perusahaan di negara yang memenuhi syarat. electron-builder 26 mendukungnya (`win.azureSignOptions`). |

Sumber (dicek 8 Des 2026; kebanyakan pihak ketiga, jadi verifikasi di halaman resmi sebelum membeli):

- [Microsoft Learn: Code signing options for Windows app developers](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)
- [William J. Bowman: So you want to sign up for Azure Artifact Signing](https://www.williamjbowman.com/blog/2026/11/19/so-you-want-to-sign-up-for-azure-artifact-signing-formerly-trusted-signing/)
- [DEV Community: Selling a Windows App Outside the Microsoft Store](https://dev.to/permitcore/selling-a-windows-app-outside-the-microsoft-store-code-signing-smartscreen-and-license-keys-786)
- [dawloom: Code signing certificate cost 2026](https://dawloom.com/blog/code-signing-certificate-cost/)
- [electron-builder: Windows code signing (v26)](https://www.electron.build/v26/docs/features/code-signing/code-signing-win)

## Cara pakai setelah sertifikat ada

Pasang **Windows SDK** (komponen *Signing Tools for Desktop Apps*) bila memakai `store`.

**Token USB / certificate store:**

```powershell
cd C:\Project\AnimasiKita-2.0\app
$env:SIGN_MODE = 'store'; $env:SIGN_CERT_SHA1 = '<thumbprint sertifikat>'; $env:SIGN_REQUIRED = '1'
npm run dist
npm run sign:verify
```

Cari thumbprint dengan `Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Format-List Subject, Thumbprint`. PIN token diminta oleh driver token, bukan oleh skrip ini.

**Alat cloud CA** (contoh bentuknya; ikuti dokumentasi CA Anda untuk argumen persisnya):

```powershell
$env:SIGN_MODE = 'command'; $env:SIGN_REQUIRED = '1'
$env:SIGN_COMMAND = 'smctl sign --keypair-alias <alias> --input {file}'
npm run dist
npm run sign:verify
```

Kredensial alat itu (API key, PIN) diisi lewat env-nya sendiri sesuai dokumentasi CA, bukan di `SIGN_COMMAND`.

**Selesai bila** `npm run sign:verify` menampilkan `Valid … timestamped` untuk semua exe versi baru. Sesudah itu, jalankan `npm run e2e:installed`.
