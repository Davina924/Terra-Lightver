// Prakiraan curah hujan harian dari Open-Meteo (https://open-meteo.com), maksimal 16 hari termasuk hari ini
const JANGKAUAN_HARI = 15;

function geserTanggal(tanggal, hari) {
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  waktu.setUTCDate(waktu.getUTCDate() + hari);
  return waktu.toISOString().slice(0, 10);
}

export function tanggalHariIni() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

// Tanggal terjauh yang sudah punya prakiraan
export function batasPrakiraan() {
  return geserTanggal(tanggalHariIni(), JANGKAUAN_HARI);
}

// null = tanggal masih dalam jangkauan; selain itu alasan prakiraan tidak tersedia
export function alasanTanpaPrakiraan(tanggal) {
  const hariIni = tanggalHariIni();
  if (tanggal < hariIni) return { jenis: 'lewat' };
  if (tanggal > geserTanggal(hariIni, JANGKAUAN_HARI)) {
    return { jenis: 'belum', mulai: geserTanggal(tanggal, -JANGKAUAN_HARI) };
  }
  return null;
}

// Kategori curah hujan harian, mengacu Buletin Iklim Sumatera Selatan (BMKG), Desember 2025, hlm. 6
export function kategoriHujan(mm) {
  if (mm < 0.5) return 'tidak hujan';
  if (mm < 20) return 'hujan ringan';
  if (mm < 50) return 'hujan sedang';
  if (mm < 100) return 'hujan lebat';
  if (mm <= 150) return 'hujan sangat lebat';
  return 'hujan ekstrem';
}

// daftarTitik: [[lat, lng], ...] → [mm, ...] dengan urutan yang sama
export async function ambilHujan(daftarTitik, tanggal) {
  const hasil = [];
  for (let awal = 0; awal < daftarTitik.length; awal += 100) {
    const bagian = daftarTitik.slice(awal, awal + 100);
    const parameter = new URLSearchParams({
      latitude: bagian.map(([lat]) => lat.toFixed(4)).join(','),
      longitude: bagian.map(([, lng]) => lng.toFixed(4)).join(','),
      daily: 'precipitation_sum',
      timezone: 'Asia/Jakarta',
      start_date: tanggal,
      end_date: tanggal,
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${parameter}`);
    if (!response.ok) throw new Error('Prakiraan hujan gagal dimuat.');
    const data = await response.json();
    // Satu titik dibalas sebagai objek, beberapa titik sebagai daftar
    for (const lokasi of Array.isArray(data) ? data : [data]) {
      hasil.push(lokasi.daily?.precipitation_sum?.[0] ?? null);
    }
  }
  return hasil;
}
