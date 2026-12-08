# Draf email ke LemoLab (lisensi komersial)

**Untuk owner.** Kirim sendiri dari email Anda. Alamatnya dari `LICENSE` upstream, bagian COMMERCIAL LICENCE: **lemomo.studio@gmail.com**. Isi bagian dalam [kurung] sebelum mengirim. Emailnya dalam bahasa Inggris karena LemoLab (SecondFirst Pty Ltd) berbasis di Australia.

Yang ditanyakan:
1. lisensi komersial untuk docs;
2. apakah model tanpa docs (Model 2 di `AUDIT-LISENSI.md`) sudah termasuk izin tambahan;
3. apakah lisensi bisa dialihkan ke pembeli;
4. kredit dan biaya.

---

**Subject:** Commercial licence request: product built on Lemo-Opuscar (fork at 439b98a)

Hello LemoLab team,

I am [name], an independent developer in [city], Indonesia. I forked Lemo-Opuscar at commit 439b98a (README thank-you cards, December 2026) and built a product on top of it for making short explainer and marketing films in Indonesian. I would like to make sure the way I plan to sell it respects your licence, and to ask for a commercial licence where one is needed.

**What I built**

- A Windows desktop app (Electron), written by me. It runs the library's build pipeline, shows a real-time preview, and starts a Claude Code agent that follows your guides (AGENTS.md, DIRECTOR.md, TECHNIQUE.md and a style's STYLE.md) to write and produce a film.
- Two personal styles made with MY-STYLES.md:
  - "KafeKita Flat", based on Tabletop App Flythrough;
  - "Doodle Cerita".

  Their engine code reuses parts of the Tabletop App Flythrough demo code (MIT, with the notice kept). Their STYLE.md and DEMO.md are mostly my own text, in your template's structure.
- A few additions of my own: an ElevenLabs TTS engine (core/tts/elevenlabs.py), a narration coverage check, and small edits to DIRECTOR.md and TECHNIQUE.md.

**What I would like to do**

I plan to sell the product to [one client / a small number of clients] [as an outright sale of my own code and rights / as a licence to use]. The buyer would use it to make their own films, including commercial ones.

**My questions**

1. **Commercial licence for the docs.** The product depends on your docs at run time, because the agent reads them. Selling it therefore seems to need the commercial licence described in your LICENSE. Could you tell me your terms and fee for:
   - the library version at 439b98a and the versions after it;
   - an adapted copy of DIRECTOR.md and TECHNIQUE.md;
   - my two personal styles' STYLE.md and DEMO.md?
2. **A version without your docs.** As an alternative, I could sell only my own code and my two styles' engine code (with your MIT notice), with my own guide rewritten from scratch. The buyer would then get Lemo-Opuscar themselves from GitHub and use your docs under the "Additional permission for the docs" to make their own films. Would that use be covered by the additional permission, with no commercial licence needed? Or would you still require one?
3. **Transfer to a buyer.** If I take a commercial licence and then sell the product outright, can the licence be assigned or sublicensed to the buyer? If it can, on what terms?
4. **Credit.** Is the credit line in your LICENSE ("Lemo-Opuscar by Lemomo (LemoLab)", with links to the repository and licence) enough in the app's About screen and in the client documentation?

I'm happy to share the repository or a short demo if that helps. Thank you for the library: it made this work possible.

Best regards,
[name]
[email] · [country: Indonesia]

---

**Sesudah ada jawaban:** simpan balasannya, dan perjanjian tertulis bila ada, di luar repo publik. Lalu perbarui bagian "Tiga model penjualan" di `AUDIT-LISENSI.md` sesuai jawaban itu.
