export const DESIGN_TYPES = [
  "Poster atau pamflet kegiatan",
  "Pengumuman dan informasi kampus",
  "Prestasi mahasiswa",
  "Ucapan hari besar nasional",
  "Ucapan hari jadi unit atau program studi",
  "Agenda kegiatan",
  "Promosi penerimaan mahasiswa baru",
  "Infografis dan edukasi kampus",
  "Kampanye layanan atau sosial",
  "Informasi beasiswa atau lomba",
  "Konten feed Instagram",
  "Instagram Story",
  "Carousel Instagram",
  "Sampul Reels atau video",
  "Sertifikat digital",
  "Lainnya",
] as const;

export type DesignType = (typeof DESIGN_TYPES)[number];
