# QuizLab — AI Quiz Studio

Aplikasi web kuis interaktif berbasis AI (**Gemini 4 Helium** & **Gemini 4 Hydrogen**) yang mengubah topik teks dan lampiran multimodal menjadi pengalaman evaluasi yang cerdas, modern, dan responsif di seluruh perangkat.

## Fitur Utama

- **Input Materi Fleksibel & Multimodal**
  - Input topik bebas / tempel materi teks dan/atau unggah banyak file sekaligus (drag & drop maupun paste gambar `Ctrl+V`).
  - Mendukung format luas: **Gambar** (PNG, JPG, WebP, GIF, HEIC, SVG), **Video** (MP4, WebM, MOV, MKV, AVI), **Audio** (MP3, WAV, AAC, FLAC, OGG, M4A), **PDF**, **Dokumen Office** (DOCX, PPTX, XLSX, ODT, EPUB, RTF), hingga **Teks & Kode Sumber** (TXT, MD, CSV, JSON, HTML, JS/TS, Python, dll.).
- **Konfigurasi Kuis Lengkap & Presisi**
  - **4 Tipe Soal**: Pilihan Ganda (**5 opsi A–E**), Benar atau Salah, Isian Singkat, dan Esai.
  - **9 Tingkat Kesulitan**: Kalibrasi kognitif kuat dari Level 1 (*Pengenalan*) hingga Level 9 (*Grandmaster*), **diabaikan secara default**.
  - **Cara Mengerjakan**: Mode **Bebas** (navigasi bebas + tandai ragu-ragu + pintasan keyboard desktop) dan **Sekuensial** (berurutan satu arah dengan kunci otomatis).
  - **Durasi**: **Tidak terbatas** secara default, pilihan durasi preset, dan durasi kustom dengan auto-submit otomatis.
  - **Bahasa**: Bahasa Indonesia dan Bahasa Inggris.
  - **Kustomisasi Opsional**: Gaya Bahasa, Instruksi Tambahan, serta Larangan & Pencegahan (diabaikan sepenuhnya jika kosong).
  - **Mesin AI**: Input Gemini API Key lokal (langsung ke Google Gemini API tanpa server perantara), pilihan model **Gemini 4 Helium** (default) & **Gemini 4 Hydrogen**, serta **Effort AI** (`Low`, `Medium` [default], `High`, `Extra`).
- **Visual Loading Kustom**
  - Animasi pipeline khusus untuk proses **Generate Kuis** dan kalibrasi rubrik untuk **Evaluasi Jawaban AI** (Isian Singkat & Esai).
- **Pengerjaan Kuis Adaptif per Perangkat & Rasio Layar**
  - **PC / Layar Lebar**: Layout 2 kolom dengan panel sticky **Daftar Nomor Soal** di sisi kanan.
  - **Tablet Portrait**: Layout fokus 1 kolom dengan tombol akses **Slide-Over Drawer** kanan.
  - **Mobile / Layar Kecil**: Layout 1 kolom thumb-friendly dengan tombol akses **Bottom Sheet** daftar nomor soal.
- **Halaman Hasil Kuis Lengkap**
  - Nilai akhir animatif (`0–100`), ringkasan statistik, peta nomor soal, filter status, preview penuh setiap pertanyaan, umpan balik evaluasi AI (untuk Isian Singkat & Esai), serta **pembahasan lengkap** terintegrasi langsung dari proses generate kuis.

## Pengembangan Lokal

```bash
npm install
npm run dev
```

## Pengujian & Build Produksi

```bash
npm run test
npm run build
```

## Deployment GitHub Pages

Repositori ini dilengkapi workflow otomatis `.github/workflows/deploy.yml` untuk mempublikasikan aplikasi ke GitHub Pages setiap kali branch `main` diperbarui. Aktifkan **Settings → Pages → Source: GitHub Actions** di repositori GitHub Anda untuk mengakses situs di `https://darlayx1.github.io/QuizLab/`.
