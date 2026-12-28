// Terjemahan teks yang berasal dari data (nama faktor, kelas, kategori hujan, pesan error)
import { LABEL_KELAS } from './config.js';

const KELAS_EN = { rendah: 'Low', sedang: 'Moderate', tinggi: 'High' };

export function labelKelas(kelas, bahasa) {
  return (bahasa === 'en' ? KELAS_EN[kelas] : LABEL_KELAS[kelas]) ?? kelas;
}

const FAKTOR_EN = {
  'Arah hadap lereng': 'Slope aspect',
  'Bentuk permukaan lahan': 'Landform shape',
  'Kecenderungan lahan menampung air (TWI)': 'Tendency of land to collect water (TWI)',
  'Kekuatan aliran membawa tanah (STI)': 'Sediment transport strength (STI)',
  'Kerapatan sungai': 'River density',
  'Pola sebaran hujan dalam setahun': 'Rainfall distribution over the year',
  'Tidak ada faktor yang menaikkan kerawanan': 'No factor raises the susceptibility',
  'Bentuk lahan dan ketinggian': 'Landform and elevation',
  'Curah hujan': 'Rainfall',
  'Jarak ke jalan': 'Distance to roads',
  'Jaringan sungai': 'River network',
  'Jenis tanah': 'Soil type',
  'Tutupan lahan': 'Land cover',
  'Aliran permukaan kuat': 'Strong surface runoff',
  'Curah hujan tinggi': 'High rainfall',
  'Dekat sungai': 'Close to a river',
  'Elevasi tinggi': 'High elevation',
  'Jauh dari sungai': 'Far from rivers',
  'Kandungan lempung rendah': 'Low clay content',
  'Kandungan lempung tinggi': 'High clay content',
  'Kepadatan bangunan tinggi': 'High building density',
  'Lereng curam': 'Steep slopes',
  'Lereng menghadap barat': 'West-facing slopes',
  'Lereng menghadap selatan': 'South-facing slopes',
  'Lereng menghadap timur': 'East-facing slopes',
  'Lereng menghadap utara': 'North-facing slopes',
  'Permukaan lereng cekung': 'Concave slope surface',
  'Permukaan lereng cembung': 'Convex slope surface',
  'Tanah gembur': 'Loose soil',
  'Tanah lembap': 'Moist soil',
  'Tanah padat': 'Compact soil',
  'Tutupan lahan: lahan basah herba': 'Land cover: herbaceous wetland',
  'Tutupan lahan: lahan pertanian': 'Land cover: cropland',
  'Tutupan lahan: lahan terbangun': 'Land cover: built-up area',
  'Tutupan lahan: mangrove': 'Land cover: mangrove',
  'Tutupan lahan: padang rumput': 'Land cover: grassland',
  'Tutupan lahan: perairan permanen': 'Land cover: permanent water',
  'Tutupan lahan: semak belukar': 'Land cover: shrubland',
  'Tutupan lahan: tutupan pohon': 'Land cover: tree cover',
  'Vegetasi penahan tanah sedikit': 'Little soil-holding vegetation',
};

// Faktor banjir yang memuat angka
const FAKTOR_BERANGKA = [
  [/^Curah hujan rata-rata (.+) mm per tahun$/, (n) => `Average rainfall ${n} mm per year`],
  [/^Jarak rata-rata ke jalan (.+) km$/, (n) => `Average distance to roads ${n} km`],
  [/^Kandungan liat tanah (.+)%$/, (n) => `Soil clay content ${n}%`],
  [/^Kemiringan lereng rata-rata (.+) derajat$/, (n) => `Average slope ${n} degrees`],
  [/^Kerapatan vegetasi \(NDVI\) (.+)$/, (n) => `Vegetation density (NDVI) ${n}`],
  [/^Ketinggian rata-rata (.+) m$/, (n) => `Average elevation ${n} m`],
  [/^Lahan pertanian (.+)% dari luas kecamatan$/, (n) => `Cropland ${n}% of district area`],
  [/^Lahan terbangun (.+)% dari luas kecamatan$/, (n) => `Built-up land ${n}% of district area`],
];

// "1.603,5" (Indonesia) → "1,603.5" (Inggris)
const angkaEn = (teks) => teks.replace(/[.,]/g, (tanda) => (tanda === '.' ? ',' : '.'));

export function namaFaktor(nama, bahasa) {
  if (bahasa !== 'en') return nama;
  if (FAKTOR_EN[nama]) return FAKTOR_EN[nama];
  for (const [pola, susun] of FAKTOR_BERANGKA) {
    const cocok = nama.match(pola);
    if (cocok) return susun(angkaEn(cocok[1]));
  }
  return nama;
}

const HUJAN_EN = {
  'tidak hujan': 'no rain',
  'hujan ringan': 'light rain',
  'hujan sedang': 'moderate rain',
  'hujan lebat': 'heavy rain',
  'hujan sangat lebat': 'very heavy rain',
  'hujan ekstrem': 'extreme rain',
};

export function namaHujan(kategori, bahasa) {
  return bahasa === 'en' ? HUJAN_EN[kategori] ?? kategori : kategori;
}

const PESAN_EN = {
  'Lokasi tidak dapat dicari saat ini.': 'Location search is unavailable right now.',
  'Rute tidak dapat dihitung saat ini.': 'The route cannot be calculated right now.',
  'Jalur berkendara tidak ditemukan.': 'No driving route was found.',
  'Rute gagal dicari.': 'The route search failed.',
  'Data kecamatan gagal dimuat.': 'District data failed to load.',
  'Data longsor gagal dimuat.': 'Landslide data failed to load.',
  'Data banjir gagal dibaca.': 'Flood data could not be read.',
  'Data longsor gagal dibaca.': 'Landslide data could not be read.',
  'Data wilayah gagal dibaca.': 'Area data could not be read.',
  'File data wilayah gagal dimuat.': 'Area data failed to load.',
};

export function pesan(teks, bahasa) {
  if (bahasa !== 'en') return teks;
  const tidakAda = teks.match(/^Lokasi "(.*)" tidak ditemukan\.$/);
  if (tidakAda) return `Location "${tidakAda[1]}" was not found.`;
  return PESAN_EN[teks] ?? teks;
}
