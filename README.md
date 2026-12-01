# Smart Community Complaint Management System — D01

Sistem pengurusan aduan Rukun Tetangga untuk penduduk taman Malaysia. Penduduk menghantar aduan tanpa
akaun, menerima rujukan dan e-mel pengesahan, menyemak status, manakala AJK mengurus aduan melalui
dashboard yang dilindungi.

- **Kod peserta:** D01
- **Folder projek:** `C:\Users\Admin\Documents\smart-community-complaint-D01`
- **n8n instance:** <n8n-host>
- **Projek n8n:** `AZHJjbIReGMqJtxU` (projek peribadi, team project tidak diaktifkan)
- **Folder n8n:** `smart-community-complaint-D01` (`uRVoo4bEpbJ6Izmt`)

## 1. Masalah

Aduan penduduk disalurkan melalui WhatsApp, panggilan dan sembang kumpulan. Tiada rujukan, tiada rekod
berpusat, tiada status, dan aduan mudah tercicir. AJK sukar membuktikan tindakan yang telah diambil.

## 2. Objektif

1. Membolehkan penduduk menghantar aduan tanpa akaun dan menerima rujukan unik.
2. Memberi cadangan kategori, keutamaan dan ringkasan melalui AI sebagai bantuan, bukan keputusan.
3. Merekod semua aduan dalam satu Data Table yang boleh diaudit.
4. Membolehkan penduduk menyemak status dengan rujukan sahaja, tanpa mendedahkan rekod lain.
5. Memberi AJK dashboard selamat untuk menapis, menugaskan PIC dan mengemas kini status.
6. Menghantar e-mel pengesahan dan e-mel penyelesaian secara automatik, dengan kawalan had kadar.

## 3. Ciri sistem

**Penduduk**

- Navigasi gaya SPA: tiga skrin (Hantar Aduan, Semak Status, Dashboard AJK), satu skrin kelihatan pada satu masa, tanpa muat semula halaman.
- Halaman utama, borang aduan tanpa pendaftaran.
- Nama, lokasi, aduan wajib; e-mel pilihan + checkbox persetujuan.
- Pengesahan medan di pelayar dan di pelayan.
- Indikator memuatkan, mesej ralat yang boleh tindak, pengesahan kejayaan.
- Rujukan unik dijana oleh pelayan (`RT-D01-YYYYMMDD-XXXXXXXX`).
- Kad keputusan: kategori AI, keutamaan AI, ringkasan AI, status e-mel.
- Semakan status: empat medan sahaja.
- Perlindungan hantar dua kali (butang dilumpuhkan + pengesanan pendua pelayan).

**AJK**

- Dashboard dengan Header Auth pelayan (kunci tidak disimpan dalam fail atau localStorage).
- Statistik: jumlah, Baharu, Dalam Tindakan, Selesai.
- Taburan kategori dengan bar CSS.
- Carian rujukan, tapisan kategori/status/keutamaan.
- Kad aduan: rujukan, tarikh, lokasi, aduan, kategori AI, keutamaan AI, ringkasan AI, PIC, status,
  status e-mel dan status notifikasi penyelesaian.
- Tugasan PIC: AJK Kebersihan, AJK Infrastruktur, AJK Keselamatan, AJK Komuniti.
- Kemas kini status dengan pengesahan (`confirm`) sebelum simpan.

### 3.1 Navigasi SPA

- Tiga skrin dalam satu dokumen: `#borang` (lalai), `#status`, `#ajk`.
- Butang navigasi di kepala halaman; butang aktif ditanda `aria-current="page"` dan berlatar matcha `#B8C9A3`.
- Skrin tidak aktif menggunakan atribut `hidden`, jadi ia dipadamkan daripada susunan fokus papan kekunci dan pembaca skrin.
- Pertukaran skrin menatal ke atas (`window.scrollTo(0, 0)`) dan tidak memuat semula halaman.
- Input borang yang belum dihantar kekal apabila bertukar skrin kerana DOM tidak dimusnahkan.
- Pautan dalam kandungan (contoh "Semak Status" pada kad keputusan) menukar skrin, bukan menatal.
- Hash URL dikemas kini dengan `replaceState`; butang belakang pelayar berfungsi antara skrin.
- Sesi AJK kekal dalam memori tab semasa bertukar skrin; kunci tidak disimpan ke storan.

## 4. Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | HTML, CSS, JavaScript vanilla (tiada npm, tiada rangka kerja) |
| Automasi | n8n (webhook, Code, IF, Data Table, EmailSend) |
| AI | DeepSeek Chat melalui Basic LLM Chain + Structured Output Parser |
| Storan | n8n Data Table `Hermes_Community_Complaints_D01` |
| E-mel | SMTP (kredential `SCD D01 SMTP`, Gmail) |
| Auth admin | Header Auth (`SCD AJK D01 Header Auth`, header `X-AJK-Key`) |
| Kos | RM0 — tiada langganan, tiada hosting berbayar |

## 5. Seni bina

```
Penduduk (index.html)
  │ POST JSON
  ▼
W03 Webhook /webhook/smart-community-complaint-d01
  ├─ Validate Input ──► tidak sah ──► Respond Error 400
  ├─ Edit Fields (rujukan, status Baharu, status e-mel Menunggu)
  ├─ Klasifikasi AI (DeepSeek + Structured Output Parser)
  ├─ Prepare Result ──► Cari Pendua ──► pendua? ──► Respond 200 (rujukan sedia ada)
  ├─ Insert Aduan Row (Data Table)
  ├─ Ada E-mel? ──tidak──┐
  │   └─ya─► Cari E-mel Sama ─► Kira Had ─► Perlu Hantar?
  │            ├─ya─► Sedia E-mel ─► Hantar E-mel (SMTP, continueOnFail)
  │            │        └─► berjaya? ─► Diterima SMTP / Gagal ─► Tandakan Status
  │            └─tidak─► Tandakan Status (Dihadkan)
  └─ Respond 201 (rujukan, kategori, keutamaan, ringkasan, status e-mel)

AJK (index.html#ajk)
  ├─ W05 GET /webhook/smart-community-admin-list-d01   (Header Auth)
  └─ W06 POST /webhook/smart-community-admin-update-d01 (Header Auth)
        └─ kemas kini pic/status ─► baca semula ─► Selesai? ─► e-mel penyelesaian ─► completion_email_status

Penduduk (index.html#status)
  └─ W04 POST /webhook/smart-community-status-d01  (awam, baca sahaja, 4 medan)
```

## 6. Workflow n8n

| Nama | ID | Nod | Aktif (live) |
|---|---|---|---|
| SCD D01 - 00 Hello World | `1zr4sbdO57glPr2a` | 2 | Tidak |
| SCD D01 - 01 Borang Aduan | `rjsQZkYKqCvNF1Ft` | 3 | Tidak |
| SCD D01 - 02 Aduan AI | `7PhxyrrE1MU4BqTw` | 7 | Tidak |
| SCD D01 - 03 Webhook API | `Os0TMqVZJB9GU8rZ` | 25 | Ya — diterbitkan 1 Disember 2026 |
| SCD D01 - 04 Semak Status | `elh0JnkFAbh92hoJ` | 9 | Ya |
| SCD D01 - 05 Admin Senarai | `MWBUU4A7QJQRUPKk` | 4 | Ya |
| SCD D01 - 06 Admin Kemas Kini | `CvnYtPWtmdNNRgEL` | 17 | Ya — diterbitkan 1 Disember 2026 |
| SCD D01 - 09 Ujian SMTP | `L7vGHeImOhUQmJeP` | 3 | Tidak (ujian manual) |

## 7. Struktur Data Table

`Hermes_Community_Complaints_D01` (`VH05hDX2DOT4F8M5`), 14 kolom string:

| Kolom | Keterangan |
|---|---|
| timestamp | Masa aduan diterima (ISO, +08:00) |
| complaint_id | Rujukan unik `RT-D01-YYYYMMDD-XXXXXXXX` |
| name | Nama penduduk (tidak dipaparkan secara awam) |
| location | Lokasi aduan |
| complaint | Teks aduan asal |
| category | Cadangan kategori AI |
| priority | Cadangan keutamaan AI |
| summary | Ringkasan AI (Bahasa Melayu) |
| status | Baharu / Dalam Tindakan / Selesai |
| pic | AJK yang dipertanggungjawabkan |
| email | E-mel penduduk (pilihan) |
| email_consent | ya / tidak |
| email_delivery_status | Menunggu / Diterima SMTP / Gagal / Dihadkan / Tidak Berkenaan |
| completion_email_status | Kosong / Diterima SMTP / Gagal |

Rekod: 18 baris semasa laporan ini (tiada rekod dipadam sepanjang pembangunan).

## 8. API

### 8.1 Hantar aduan — `POST /webhook/smart-community-complaint-d01`

```json
{ "name": "Penduduk Ujian", "location": "Blok A", "complaint": "Lampu lorong padam.",
  "email": "penduduk@contoh.my", "email_consent": "ya" }
```

201:

```json
{ "success": true, "duplicate": false, "complaint_id": "RT-D01-20261201-JQPDFPNR",
  "category": "Lampu Jalan", "priority": "Tinggi",
  "summary": "Lampu lorong padam sejak dua malam. Kawasan gelap pada waktu malam.",
  "status": "Baharu", "email_status": "Diterima SMTP" }
```

400 contoh: `{"valid": false, "error_message": "format e-mel tidak sah; persetujuan e-mel diperlukan jika e-mel diisi"}`
Pendua: 200 dengan `duplicate: true` dan rujukan sedia ada.

### 8.2 Semak status — `POST /webhook/smart-community-status-d01`

```json
{ "ref": "RT-D01-20261201-JQPDFPNR" }
```

200: `{"found": true, "complaint_id": "...", "category": "Lampu Jalan", "submitted_at": "2026-12-01T11:57:43.311+08:00", "status": "Selesai"}`
400 format salah · 404 tidak ditemui. Tiada nama, e-mel, lokasi atau teks aduan dikembalikan.

### 8.3 Admin senarai — `GET /webhook/smart-community-admin-list-d01`

Header: `X-AJK-Key: <kunci>` (disahkan oleh kredential Header Auth). 403 jika tiada/salah.
200: `{"success": true, "count": N, "complaints": [{...}]}` tanpa alamat e-mel.

### 8.4 Admin kemas kini — `POST /webhook/smart-community-admin-update-d01`

```json
{ "complaint_id": "RT-D01-20261201-JQPDFPNR", "status": "Selesai", "pic": "AJK Infrastruktur" }
```

200: `{"success": true, "complaint_id": "...", "status": "Selesai", "pic": "AJK Infrastruktur"}`
400 input tidak sah · 404 rekod tiada · 403 kunci ditolak.

## 9. E-mel

- Kredential: `SCD D01 SMTP` (jenis smtp). Kata laluan hanya dalam n8n.
- Pengirim: `Rukun Tetangga – Sistem Aduan Komuniti <penduduk@contoh.my>`.
- Subjek pengesahan: "Pengesahan Penerimaan Aduan Rukun Tetangga".
- Subjek penyelesaian: "Pengesahan Penyelesaian Aduan Rukun Tetangga".
- Kandungan: rujukan, kategori, keutamaan, tarikh, status. Tiada teks aduan, tiada nama, tiada pautan localhost.
- HTML statik berwarna pastel pink `#F8DCE5`, matcha `#B8C9A3`, cream `#FFF9EF`; semua nilai dinamik di-escape.
- `email_delivery_status` merekod **penerimaan pelayan SMTP** (250 OK), bukan pengesahan masuk inbox.
- Had kadar: maksimum 3 aduan bagi setiap e-mel dalam 60 minit; lebihan ditanda `Dihadkan` dan tiada e-mel dihantar.
- Notifikasi penyelesaian hanya dihantar sekali bagi setiap aduan (`completion_email_status`).
- Kegagalan e-mel tidak membatalkan aduan: nod e-mel `continueOnFail`, aduan kekal dan rujukan tetap dipulangkan.

## 10. Keselamatan dan privasi

- Tiada kunci API, kata laluan SMTP atau kunci AJK dalam `index.html`, `script.js`, `style.css` atau README.
- Kunci AJK ditaip oleh pengguna, disimpan dalam memori tab sahaja, tidak ditulis ke localStorage atau log.
- CORS dihadkan kepada `http://127.0.0.1:5500` dan `http://localhost:5500`. CORS bukan pengesahan.
- Endpoint admin menggunakan Header Auth n8n; 403 tanpa kunci dan dengan kunci salah (diuji).
- Semakan status awam memulangkan empat medan sahaja untuk rujukan tepat.
- Nama dan e-mel tidak dihantar kepada DeepSeek; hanya teks aduan.
- Teks pengguna dipaparkan melalui `textContent`, tidak pernah `innerHTML`.
- E-mel tidak dimasukkan ke dalam respons dashboard.

## 11. Ujian

Jadual penuh: `assessment-evidence/testing-results.html` dan `13-testing-results.png`.

| Kategori | Bilangan | Status |
|---|---|---|
| Diuji secara langsung (HTTP/SMTP/execution) | 18 | PASS |
| Diuji sebagai logik dengan data dipin | 3 | SIMULATED |
| Memerlukan kunci peribadi pemilik | 4 | MANUAL |

Titik penting:

- Hantar tanpa e-mel: rekod `WP18HRXR`, `email_delivery_status = Tidak Berkenaan`.
- E-mel format salah: 400, tiada baris ditulis.
- E-mel tanpa persetujuan: 400, tiada baris ditulis.
- E-mel pengesahan: execution `23080`, diterima `penduduk@contoh.my`, 250 OK.
- Pendua: execution `23082`, `duplicate: true`, tiada baris baharu, tiada e-mel kedua.
- Kegagalan e-mel: execution `23079`, rekod `RS1KNXQK`, `Gagal`, aduan kekal.
- Penyelesaian: execution `23087`, status Selesai, e-mel diterima, `completion_email_status = Diterima SMTP`.
- Ulangan penyelesaian: execution `23089`, cawangan e-mel dilangkau.
- Semak status: 200 / 400 / 404 disahkan melalui HTTP.
- Admin: 403 tanpa kunci, 403 kunci salah.
- CORS preflight: 204 dengan `Access-Control-Allow-Headers: x-ajk-key`.

**Panggilan AI semasa keseluruhan projek:** 5, semuanya sebelum fasa e-mel. Fasa ini menggunakan
pinData sahaja — 0 panggilan baharu.

**E-mel sebenar diterima oleh Gmail:** 3 yang dijangka (ujian SMTP `22940`, pengesahan `23080`,
penyelesaian `23087`). Dua lagi adalah cubaan simulasi kegagalan yang diterima oleh Gmail tetapi
dihantar ke domain tidak wujud (`example.com`, `invalid`). Lihat bahagian 13.

## 12. Had dan perkara belum selesai

- Ketiga-tiga workflow (`03`, `05`, `06`) telah diterbitkan dengan kebenaran; `activeVersionId` sepadan dengan draf.
- Dashboard admin tidak dapat diuji hujung-ke-hujung oleh pembangun kerana kunci adalah rahsia pemilik.
- `email_delivery_status` tidak membuktikan e-mel masuk inbox; tiada webhook bounce/delivery pihak Gmail.
- Had kadar adalah per-e-mel, bukan per-IP. Tiada CAPTCHA.
- Tiada endpoint awam untuk senarai atau muat turun data.
- Simulasi kegagalan SMTP dibuat dengan output nod dipin, bukan kegagalan pelayan sebenar.
- Tiada deployment awam, GitHub atau Vercel.

## 13. Nota ketelusan

Semasa cubaan mensimulasikan kegagalan SMTP, dua mesej diterima oleh Gmail (250 OK) walaupun
ditujukan kepada domain tidak wujud (`ujian.smtp.gagal@example.com`, `ujian@invalid`). Gmail tidak
menolak pengirim atau penerima tersebut, jadi tiada kegagalan berlaku dan status direkod sebagai
`Diterima SMTP`. Kedua-duanya tidak sampai ke peti masuk pihak ketiga kerana domain tidak wujud, tetapi
ia tetap percubaan keluar yang tidak dirancang. Selepas itu, ujian kegagalan dibuat dengan output nod
dipin supaya tiada mesej keluar.

## 14. Persediaan

1. Pastikan n8n instance hidup dan folder `smart-community-complaint-D01` wujud.
2. Frontend: buka folder projek dalam VS Code, klik kanan `index.html` → **Open with Live Server**
   (`http://127.0.0.1:5500`). Hanya satu pelayan boleh memegang port 5500.
3. Terbitkan workflow `03`, `05`, `06` sebelum demo e-mel sebenar.
4. Kredential yang diperlukan: `SCD D01 SMTP`, `SCD AJK D01 Header Auth`, `DeepSeek account 12`.

## 15. Panduan penduduk

1. Buka laman, isi Nama, Lokasi dan Aduan.
2. (Pilihan) Isi e-mel dan tandakan persetujuan untuk menerima e-mel pengesahan.
3. Tekan **Hantar aduan**. Simpan rujukan yang dipaparkan.
4. Untuk semak status: bahagian **Semak Status**, masukkan rujukan, tekan **Semak status**.
5. Jika e-mel dihantar, kad keputusan memaparkan status e-mel sebenar daripada pelayan.

## 16. Panduan AJK

1. Pergi ke **Dashboard AJK**, masukkan kunci akses, tekan **Masuk dashboard**.
2. Statistik dan senarai dimuatkan daripada Data Table sebenar.
3. Guna carian dan tapisan untuk mencari aduan.
4. Pilih PIC dan status, tekan **Simpan**, sahkan dialog.
5. Perubahan disahkan dengan bacaan semula; mesej kejayaan hanya muncul jika rekod benar-benar berubah.
6. **Muat semula** untuk data terkini, **Keluar** untuk memadam kunci daripada memori.

## 17. Senarai semak demo

1. Laman terbuka pada `http://127.0.0.1:5500`.
2. Tunjuk hantar aduan tanpa e-mel → rujukan + status e-mel "Tiada e-mel diminta".
3. Tunjuk hantar dengan e-mel dan consent → e-mel masuk, status "Diterima SMTP".
4. Hantar semula aduan sama → mesej pendua, tiada e-mel kedua.
5. Semak status dengan rujukan → kategori, tarikh, status.
6. Cuba rujukan palsu → 404 dipaparkan dengan mesej jelas.
7. Cuba dashboard tanpa kunci → ditolak.
8. Masuk dengan kunci → statistik, tapisan, tukar status kepada Selesai → e-mel penyelesaian.
9. Tunjuk Data Table dalam n8n → 14 kolom, rekod baharu.
10. Tunjuk `assessment-evidence/` untuk tangkapan skrin.

## 18. Penambahbaikan masa depan

- Pengesahan e-mel dua langkah untuk rujukan (kod semakan).
- Had kadar per-IP di peringkat proksi.
- Lampiran gambar dengan storan objek.
- Laporan bulanan automatik untuk AJK.
- Papan pemuka statistik trend mengikut masa.
