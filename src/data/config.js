// ============================================================
// PUSAT PENGATURAN DATA TERRA
// ============================================================
// Selama hasil model belum ada, website memakai DATA CONTOH dari
//   public/data/kerawanan_banjir.csv
//   public/data/kerawanan_longsor.csv
// (dibuat oleh scripts/buat_data_contoh.py, isinya acak).
//
// Kalau hasil model sudah jadi:
//   1. Timpa CSV di atas dengan hasil model (kolom harus sama, lihat
//      penjelasan di scripts/buat_data_contoh.py)
//   2. Ubah nilai di bawah jadi false → label "Data contoh" hilang
// Bisa diatur per jenis bencana, misalnya banjir sudah asli, longsor belum.
export const PAKAI_DATA_CONTOH = {
  banjir: false,
  longsor: false,
};

// Tanggal hasil model di CSV terakhir dibuat (bukan periode kejadian 2019 sampai 2025).
// Ubah setiap kali CSV diganti. null = belum dipastikan.
export const TANGGAL_PEMBARUAN = {
  banjir: '18 Desember 2026',
  longsor: '16 Desember 2026',
};

// Warna kelas kerawanan (hijau-kuning-merah, mudah dipahami awam)
export const WARNA_KELAS = {
  rendah: '#2e9d5b',
  sedang: '#e9a31b',
  tinggi: '#d64541',
  kosong: '#cbd5e1', // kecamatan yang belum ada datanya
};

export const LABEL_KELAS = {
  rendah: 'Rendah',
  sedang: 'Sedang',
  tinggi: 'Tinggi',
};
