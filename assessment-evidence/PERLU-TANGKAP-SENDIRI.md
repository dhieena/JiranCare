# Tangkapan skrin yang perlu anda ambil sendiri

Lima daripada tiga belas tangkapan tidak boleh dibuat oleh pembangun tanpa kunci peribadi anda atau
tanpa panggilan AI tambahan. Ini senarai tepatnya, supaya tiada tangkapan direka.

## Sudah siap (8)

| Fail | Kandungan |
|---|---|
| `01-homepage.png` | Halaman utama D01 |
| `02-complaint-form.png` | Borang aduan dengan medan e-mel dan persetujuan |
| `04-email-confirmation.png` | Templat e-mel pengesahan sebenar yang dihantar |
| `05-status-tracking.png` | Semakan status rujukan `RT-D01-20261201-JQPDFPNR` (Selesai) |
| `06-ajk-dashboard-gate.png` | Skrin kunci akses AJK |
| `09-completion-email.png` | Templat e-mel penyelesaian sebenar |
| `12-mobile-responsive.png` | Susun atur 390×844 |
| `13-testing-results.png` | Jadual keputusan ujian |

## Perlu diambil oleh anda (5)

### 03-ai-analysis-result.png
1. Pastikan workflow `03` diterbitkan.
2. Hantar aduan sintetik pada borang.
3. Tangkap kad keputusan yang memaparkan kategori, keutamaan dan ringkasan AI.
   Ini memerlukan satu panggilan AI; anda belum meluluskannya untuk pembangun.

### 07-pic-assignment.png
1. Buka Dashboard AJK, masukkan kunci anda.
2. Pilih PIC pada satu kad aduan, tekan Simpan.
3. Tangkap kad itu selepas mesej "Disimpan" muncul.

### 08-completed-complaint.png
1. Tukar status aduan yang sama kepada Selesai, tekan Simpan.
2. Tangkap kad dengan pil status Selesai dan `Notifikasi selesai: Diterima SMTP`.

### 10-n8n-workflows.png
1. Buka <n8n-host> dan log masuk.
2. Tangkap kanvas `SCD D01 - 03 Webhook API` (25 nod).
3. Pastikan tiada token atau kredential kelihatan.

### 11-n8n-data-table.png
1. Buka Data Table `Hermes_Community_Complaints_D01`.
2. Tangkap senarai baris dengan 14 kolom.
3. Sembunyikan atau padamkan lajur `name` dan `email` sebelum tangkap jika ia mengandungi data sebenar.

## Peringatan

- Jangan tangkap skrin yang menunjukkan kunci AJK, kata laluan SMTP atau token n8n.
- Guna aduan sintetik sahaja.
- Jika mahu, tangkap semula `04` dan `09` daripada inbox Gmail anda sendiri untuk bukti penghantaran.
