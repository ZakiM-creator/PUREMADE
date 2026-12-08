export type ReferenceGuide = {
  id: string;
  title: string;
  summary: string;
  category: string;
  readingTime: string;
  sections: { title: string; paragraphs: string[]; tips?: string[] }[];
  sources: { name: string; url: string }[];
};

// Educational examples, researched 8 December 2026. Platform specifications can change.
export const referenceGuides: ReferenceGuide[] = [
  {
    id: "layout", title: "Dasar tata letak", category: "Fundamental", readingTime: "5 menit",
    summary: "Susun hierarki, perataan, dan jarak agar informasi mudah dipahami.",
    sections: [
      { title: "Mulai dari tujuan", paragraphs: ["Tentukan siapa yang akan membaca dan tindakan yang diharapkan. Untuk poster acara, urutkan informasi: nama acara, manfaat, waktu dan tempat, lalu cara mendaftar.", "Buat sketsa sederhana sebelum menghias. Satu pesan utama yang jelas lebih mudah dipahami daripada banyak elemen yang bersaing."] },
      { title: "Hierarki dan pengelompokan", paragraphs: ["Gunakan ukuran, ketebalan, warna, dan kontras untuk menunjukkan urutan baca. Jadikan judul sebagai titik awal, kemudian arahkan mata ke informasi pendukung dan ajakan bertindak.", "Dekatkan elemen yang saling berhubungan. Misalnya tanggal, jam, dan lokasi berada dalam satu kelompok; beri jarak lebih besar dari kelompok penyelenggara."] },
      { title: "Perataan dan ruang kosong", paragraphs: ["Gunakan garis bantu atau grid untuk menyelaraskan tepi teks dan gambar. Ruang kosong memberi batas antarbagian dan membantu pembaca beristirahat; ruang kosong tidak harus berwarna putih."], tips: ["Periksa apakah judul terbaca pertama kali dalam beberapa detik.", "Gunakan jarak dan gaya yang konsisten untuk elemen dengan fungsi yang sama.", "Lihat rancangan pada ukuran layar ponsel dan perbaiki informasi yang terlalu kecil."] },
    ],
    sources: [{ name: "Canva Design School — Hierarki visual", url: "https://www.canva.com/design-school/resources/visual-hierarchy/" }, { name: "Canva Design School — Kedekatan elemen", url: "https://www.canva.com/design-school/resources/proximity-in-design/" }, { name: "Canva Design School — Perataan dan ruang kosong", url: "https://www.canva.com/design-school/resources/balance-alignment-white-space/" }],
  },
  {
    id: "instagram", title: "Ukuran konten Instagram", category: "Media sosial", readingTime: "5 menit",
    summary: "Panduan rasio dan persiapan gambar untuk feed, Story, dan Reels.",
    sections: [
      { title: "Pahami rasio dan resolusi", paragraphs: ["Rasio adalah perbandingan lebar dan tinggi; resolusi adalah jumlah piksel. Misalnya, 1440 × 1800 piksel memiliki rasio 4:5. Ukuran kanvas yang lebih besar tidak memperbaiki gambar sumber yang buram.", "Sebagai titik awal, panduan iklan Meta untuk gambar Instagram Feed merekomendasikan rasio 4:5 dan 1440 × 1800 piksel. Untuk iklan gambar Instagram Stories, Meta merekomendasikan 9:16 dan 1440 × 2560 piksel."] },
      { title: "Story dan Reels", paragraphs: ["Untuk iklan video Reels, Meta merekomendasikan video vertikal 9:16 pada 1440 × 2560 piksel. Rasio 9:16 juga dapat digunakan sebagai titik awal desain vertikal; pastikan pengaturan sesuai format dan tujuan publikasi.", "Jauhkan teks penting dari area tepi dan bagian yang mungkin tertutup elemen antarmuka. Meta menyediakan panduan area aman khusus iklan; pratinjau tetap perlu diperiksa untuk setiap penempatan."] },
      { title: "Sebelum dipublikasikan", paragraphs: ["Angka di atas berasal dari panduan penempatan iklan Meta, bukan jaminan spesifikasi wajib untuk setiap unggahan organik. Platform dan tampilan profil dapat berubah, jadi periksa panduan resmi serta hasil pratinjau terbaru."], tips: ["Periksa keterbacaan pada ponsel, termasuk hasil potong di profil.", "Simpan versi sumber yang dapat diedit dan ekspor sesuai penempatan.", "Untuk video, pastikan subtitle dan informasi penting tidak tertutup kontrol layar."] },
    ],
    sources: [{ name: "Meta — Spesifikasi iklan gambar Instagram Feed", url: "https://en-gb.facebook.com/business/ads-guide/update/image/instagram-feed" }, { name: "Meta — Spesifikasi iklan Instagram Stories", url: "https://business-auth.facebook.com/business/ads-guide/update/image/instagram-story?locale=en_GB" }, { name: "Meta — Spesifikasi iklan Instagram Reels", url: "https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels/outcome-engagement/post" }],
  },
  {
    id: "typography", title: "Tipografi yang mudah dibaca", category: "Fundamental", readingTime: "4 menit",
    summary: "Pilih huruf, ukuran, dan jarak teks yang mendukung pesan.",
    sections: [
      { title: "Pilih fungsi sebelum gaya", paragraphs: ["Bedakan teks utama, subjudul, isi, dan keterangan melalui ukuran atau ketebalan. Batasi variasi jenis huruf agar poster tetap konsisten; pastikan karakter, angka, dan tanda baca mudah dibedakan."] },
      { title: "Atur paragraf dan jarak", paragraphs: ["Untuk teks panjang di layar, US Web Design System menyarankan ukuran isi yang nyaman, sekitar 16 piksel atau lebih untuk kebanyakan teks, serta tinggi baris setidaknya 1,5 kali ukuran teks. Angka ini adalah panduan untuk teks web, bukan ukuran wajib pada semua poster.", "Rata kiri membantu pembaca menemukan awal baris berikutnya. Hindari paragraf panjang dengan huruf kapital semua, italic, atau tebal; gunakan penekanan seperlunya."] },
      { title: "Latihan", paragraphs: ["Susun poster seminar dengan satu judul kuat, satu subjudul, dan informasi acara dalam kelompok yang rapi. Buka pada ukuran sebenarnya di ponsel, lalu perbesar teks yang sulit dibaca."], tips: ["Jangan hanya membedakan informasi dengan warna.", "Periksa ejaan, tanggal, nama, dan nomor kontak sebelum ekspor."] },
    ], sources: [{ name: "US Web Design System — Tipografi", url: "https://designsystem.digital.gov/components/typography/" }, { name: "US Web Design System — Jarak dan gaya teks", url: "https://designsystem.digital.gov/typography/" }],
  },
  {
    id: "color", title: "Warna dan kontras", category: "Fundamental", readingTime: "5 menit",
    summary: "Pilih palet yang konsisten dan pastikan teks tetap terbaca.",
    sections: [
      { title: "Bangun palet", paragraphs: ["Mulai dari warna identitas organisasi, warna pendukung, dan warna netral. Beri fungsi yang konsisten, misalnya satu warna aksen untuk ajakan bertindak dan warna netral untuk latar.", "Warna yang tampak menarik belum tentu mudah dibaca. Periksa perbedaan terang-gelap antara teks dan latarnya, termasuk bagian foto yang berada di belakang teks."] },
      { title: "Kontras dan aksesibilitas", paragraphs: ["WCAG 2.2 tingkat AA menetapkan rasio kontras minimum 4,5:1 untuk teks biasa dan 3:1 untuk teks berukuran besar, dengan pengecualian tertentu seperti logo. Ini standar untuk konten web dan dapat menjadi acuan praktis saat merancang gambar berisi teks.", "Untuk latar yang ramai, gunakan bidang warna atau lapisan yang membuat kontras lebih konsisten. Jangan mengandalkan warna sebagai satu-satunya penanda informasi."] },
      { title: "Layar dan cetak", paragraphs: ["RGB umum digunakan untuk tampilan layar; CMYK digunakan pada proses cetak tertentu. Hasil warna dapat berbeda antarperangkat dan mesin cetak, sehingga mintalah profil warna atau contoh cetak kepada penyedia cetak."], tips: ["Uji kombinasi teks dan latar dengan alat pemeriksa kontras.", "Periksa rancangan dalam tampilan skala abu-abu dan pada perangkat lain."] },
    ], sources: [{ name: "W3C — Kontras minimum WCAG 2.2", url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum" }, { name: "Adobe — Mode warna RGB dan CMYK", url: "https://helpx.adobe.com/photoshop/desktop/adjust-color/choose-colors/color-modes-in-photoshop.html" }],
  },
  {
    id: "formats", title: "Format dan ekspor berkas", category: "Alur kerja", readingTime: "4 menit",
    summary: "Kenali kapan memakai JPG, PNG, atau PDF untuk hasil akhir.",
    sections: [
      { title: "JPG dan PNG", paragraphs: ["JPG cocok untuk foto dan gambar bernuansa kompleks. Kompresinya bersifat lossy: penghematan ukuran dapat mengurangi detail, dan format ini tidak mendukung transparansi.", "PNG mendukung transparansi dan kompresi lossless; berguna untuk logo atau grafis yang membutuhkan latar transparan. Ukuran berkas dapat berbeda tergantung isi gambar dan pengaturan ekspor."] },
      { title: "PDF dan berkas sumber", paragraphs: ["PDF berguna untuk berbagi dokumen atau materi cetak. Untuk kebutuhan cetak, tanyakan ukuran akhir, bleed, profil warna, dan ketentuan PDF kepada percetakan; kebutuhan tiap penyedia dapat berbeda.", "Simpan pula berkas sumber yang dapat diedit beserta aset dan lisensinya agar revisi berikutnya tidak harus dimulai dari awal."] },
      { title: "Pemeriksaan sebelum menyerahkan", paragraphs: ["Buka hasil ekspor di perangkat lain. Periksa gambar tidak pecah, teks tidak terpotong, warna sesuai kebutuhan, dan nama berkas mudah dikenali."], tips: ["Gunakan nama yang menjelaskan proyek dan versi, misalnya seminar-poster-final-v2.pdf.", "Pastikan ukuran dan format memenuhi kebutuhan penerima sebelum mengirim."] },
    ], sources: [{ name: "Adobe — Format gambar yang didukung", url: "https://helpx.adobe.com/ph_en/photoshop/desktop/save-and-export/export-files-to-different-formats/image-file-formats-supported-in-photoshop.html" }],
  },
  {
    id: "copyright", title: "Lisensi dan atribusi aset", category: "Alur kerja", readingTime: "5 menit",
    summary: "Periksa izin penggunaan foto, ilustrasi, font, dan materi lain.",
    sections: [
      { title: "Periksa sebelum memakai", paragraphs: ["Temukan pemilik dan lisensi untuk setiap aset. Catat sumber, nama pencipta, versi lisensi, serta syarat penggunaannya. Aset yang mudah ditemukan di internet tidak otomatis bebas digunakan.", "Periksa juga izin untuk font, logo, foto orang, dan aset dari platform desain. Syarat platform dapat berbeda dari satu aset ke aset lain."] },
      { title: "Memahami Creative Commons", paragraphs: ["Creative Commons memiliki beberapa lisensi dengan syarat berbeda. CC BY 4.0 mengizinkan berbagi dan adaptasi, termasuk penggunaan komersial, dengan atribusi yang sesuai dan keterangan perubahan.", "Lisensi dengan NC membatasi penggunaan komersial; ND membatasi pembagian hasil adaptasi; SA mengatur lisensi ketika adaptasi dibagikan. Baca lisensi yang tepat dan ketentuan sumber sebelum menggunakan aset."] },
      { title: "Contoh pencatatan", paragraphs: ["Catatan internal dapat memuat nama karya, pencipta, tautan sumber, nama dan tautan lisensi, serta perubahan yang dilakukan. Bentuk atribusi akhir harus mengikuti ketentuan lisensi dan konteks penggunaan."], tips: ["Simpan bukti lisensi atau izin pada saat aset diperoleh.", "Jika izin tidak jelas, cari aset lain atau minta izin kepada pemilik."] },
    ], sources: [{ name: "Creative Commons — Ragam lisensi", url: "https://creativecommons.org/cc-licenses/" }, { name: "Creative Commons — Ketentuan CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }],
  },
];
