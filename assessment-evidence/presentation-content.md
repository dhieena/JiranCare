# Kandungan Persembahan — Sistem Aduan Rukun Tetangga D01

Ahli kumpulan: Hasnaa, Irdhieena, Salsabila

## Slaid 1 — Tajuk Projek

**Smart Community Complaint Management System (AI-Assisted)**
Aduan penduduk Rukun Tetangga: tanpa akaun, dengan rujukan, AI sebagai pembantu dan AJK sebagai pembuat keputusan.

Kod peserta D01 · n8n + HTML/CSS/JS vanilla · RM0

## Slaid 2 — Pernyataan Masalah

- Aduan penduduk bertaburan di WhatsApp dan panggilan. Tiada satu rekod.
- Tiada nombor rujukan, jadi penduduk terpaksa bertanya berulang kali.
- AJK tidak dapat menunjukkan status dan tindakan secara sistematik.
- Aduan mudah tercicir kerana tiada pemilik tugas yang jelas.
- Sistem sedia ada selalunya memerlukan pendaftaran akaun, menghalang penduduk tua daripada menggunakannya.

## Slaid 3 — Penyelesaian Kami

1. **Borang tanpa akaun** — nama, lokasi, aduan; e-mel pilihan dengan persetujuan.
2. **Rujukan unik** dijana pelayan: `RT-D01-20261201-JQPDFPNR`.
3. **AI membantu** mencadangkan kategori, keutamaan dan ringkasan; AJK yang mengesahkan.
4. **E-mel pengesahan dan e-mel penyelesaian** dalam Bahasa Melayu, tema pastel pink, matcha dan cream.
5. **Semak status** dengan rujukan sahaja: kategori, tarikh, status.
6. **Dashboard AJK** dengan kunci pelayan: statistik, carian, tapisan, PIC dan status.
7. **Rekod tindakan** semua dalam satu Data Table yang boleh diaudit.

## Slaid 4 — Seni Bina Sistem

```
Penduduk ──HTML/CSS/JS──► n8n Webhook (W03)
                              ├─ pengesahan input
                              ├─ DeepSeek (kategori, keutamaan, ringkasan)
                              ├─ Data Table Hermes_Community_Complaints_D01
                              └─ SMTP (e-mel pengesahan)

Penduduk ──► Webhook Semak Status (W04) ──► 4 medan sahaja

AJK ──► Webhook Admin (W05 senarai, W06 kemas kini) ──► Header Auth ──► Data Table
                                   └─ Selesai? ──► e-mel penyelesaian
```

- Lapan workflow dalam satu folder n8n; hanya empat yang berkaitan demo.
- Tiga kredential: SMTP, Header Auth AJK, DeepSeek.
- Tiada pelayan tambahan, tiada pangkalan data berbayar, tiada hosting baharu.

## Slaid 5 — Demonstrasi Sistem

1. Hantar aduan tanpa e-mel → rujukan + status e-mel "Tiada e-mel diminta".
2. Hantar aduan dengan e-mel dan persetujuan → e-mel pengesahan masuk ke inbox.
3. Hantar semula aduan sama → sistem mengesan pendua, tiada e-mel kedua.
4. Semak status dengan rujukan → kategori AI, tarikh, status semasa.
5. Cuba rujukan palsu → mesej jelas, tiada data terbocor.
6. Cuba dashboard tanpa kunci → 403. Masuk dengan kunci → statistik sebenar.
7. Tukar status kepada Selesai dan tetapkan PIC → e-mel penyelesaian dihantar sekali sahaja.

## Slaid 6 — Pelaksanaan dan Keputusan Ujian

| Perkara | Bukti | Status |
|---|---|---|
| 18 ujian langsung (HTTP, SMTP, execution n8n) | execution 23034, 23080, 23087, 23089 | Lulus |
| 3 ujian logik dengan data dipin AI | execution 23079, 23087, 23089 | Lulus |
| 4 ujian memerlukan kunci AJK pemilik | disenaraikan sebagai manual | Manual |
| E-mel pengesahan | 250 OK, diterima Gmail | Lulus |
| E-mel penyelesaian | 250 OK, diterima Gmail | Lulus |
| Pendua dan had kadar | tiada baris/e-mel kedua | Lulus |
| Keselamatan | 403 tanpa/salah kunci, CORS terhad | Lulus |

Panggilan AI: 5 sepanjang projek, semuanya dalam fasa klasifikasi sebelum e-mel. Kos tambahan: RM0.

## Slaid 7 — Ke Arah Komuniti Lebih Pintar dan Kuat

- Rujukan dan rekod menjadikan aduan boleh dipertanggungjawabkan.
- AI mengurangkan kerja menyusun, manusia mengekalkan keputusan.
- Data terbuka untuk AJK, tertutup untuk penduduk lain.
- Langkah seterusnya: kod semakan dua lapis, had kadar per-IP, lampiran gambar, laporan bulanan AJK.
- Matlamat akhir: penduduk yakin melapor, AJK yakin bertindak, taman menjadi lebih selamat dan bersih.
