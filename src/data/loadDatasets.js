import Papa from 'papaparse';
import provincesCsvUrl from './provinsi.csv?url';
import districtsCsvUrl from './kabupaten.csv?url';
import subdistrictsCsvUrl from './kecamatan_Indo_2026-07-03.csv?url';
import floodWorkbookUrl from './01_data_banjir_final.xlsx?url';
import landslideEventsUrl from './data_kejadian_longsor.csv?url';

let locationsPromise;
let floodEventsPromise;
let landslideEventsPromise;

function parseCsv(source) {
  const result = Papa.parse(source, { header: true, skipEmptyLines: true });

  if (result.errors.length > 0) {
    throw new Error(`CSV tidak bisa dibaca: ${result.errors[0].message}`);
  }

  return result.data;
}

function displayName(value) {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('id-ID')
    .replace(/(^|[\s-])([a-z])/g, (_, prefix, letter) => prefix + letter.toLocaleUpperCase('id-ID'))
    .replace(/\bDki\b/g, 'DKI')
    .replace(/\bDi\b/g, 'DI');
}

function buildLocations(provincesCsv, districtsCsv, subdistrictsCsv) {
  const provinces = parseCsv(provincesCsv).map((row) => ({
    id: String(row.provinsi_id).trim(),
    name: displayName(row.provinsi_name),
    type: 'provinsi',
    kabupaten: [],
  }));
  const provincesById = new Map(provinces.map((province) => [province.id, province]));
  const districtsById = new Map();

  for (const row of parseCsv(districtsCsv)) {
    const province = provincesById.get(String(row.provinsi_id).trim());
    if (!province) continue;

    const district = {
      id: String(row.kabupaten_id).trim(),
      name: displayName(row.kabupaten_name),
      type: 'kabupaten',
      kecamatan: [],
    };

    province.kabupaten.push(district);
    districtsById.set(district.id, district);
  }

  for (const row of parseCsv(subdistrictsCsv)) {
    const district = districtsById.get(String(row.kabupaten_id).trim());
    if (!district) continue;

    district.kecamatan.push({
      id: String(row.kode_bps || row.kode_kemendagri).trim(),
      // Kode Kemendagri (mis. 35.22.11) = kunci penghubung ke peta & hasil model
      kode: String(row.kode_kemendagri ?? '').trim(),
      name: displayName(row.nama_bps || row.nama_kemendagri),
      type: 'kecamatan',
    });
  }

  return provinces;
}

function normalizeRegionName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleUpperCase('id-ID')
    .replace(/^(DAERAH ISTIMEWA|DI|DIY)\s+/, '')
    .replace(/^(PROVINSI|KABUPATEN|KOTA ADMINISTRASI|KOTA ADM\.?|KAB\.?|KOTA)\s+/, '')
    .replace(/[^A-Z0-9]/g, '');
}

function getYear(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.getFullYear();
  }

  const match = String(value ?? '').match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

async function readFloodEvents() {
  const { readSheet } = await import('read-excel-file/browser');
  const response = await fetch(floodWorkbookUrl);
  if (!response.ok) throw new Error('File data banjir gagal dimuat.');

  const rows = await readSheet(await response.arrayBuffer());
  const headers = rows[0]?.map((header) => String(header ?? '').trim()) ?? [];
  const column = Object.fromEntries(headers.map((header, index) => [header, index]));
  const requiredColumns = ['Tanggal Kejadian', 'Kecamatan', 'Kabupaten', 'Provinsi'];

  if (requiredColumns.some((header) => column[header] === undefined)) {
    throw new Error('Kolom XLSX banjir tidak sesuai. Periksa header di baris pertama.');
  }

  return rows.slice(1).flatMap((row) => {
    const province = String(row[column.Provinsi] ?? '').trim();
    const district = String(row[column.Kabupaten] ?? '').trim();
    const subdistrict = String(row[column.Kecamatan] ?? '').trim();
    const date = row[column['Tanggal Kejadian']] ?? null;

    if (!province && !district && !subdistrict) return [];

    return [{
      date,
      year: getYear(date),
      province,
      district,
      subdistrict,
      kode: column['ID Kecamatan'] === undefined ? '' : kodeTanpaTitik(row[column['ID Kecamatan']]),
      idKejadian: column['No. Kejadian'] === undefined ? '' : String(row[column['No. Kejadian']] ?? '').trim(),
      location: String(row[column.Lokasi] ?? '').trim(),
    }];
  });
}

export function loadLocations() {
  if (!locationsPromise) {
    const csvUrls = [provincesCsvUrl, districtsCsvUrl, subdistrictsCsvUrl];
    locationsPromise = Promise.all(csvUrls.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('File data wilayah gagal dimuat.');
      return response.text();
    }))
      .then(([provincesCsv, districtsCsv, subdistrictsCsv]) => (
        buildLocations(provincesCsv, districtsCsv, subdistrictsCsv)
      ))
      .catch((error) => {
        locationsPromise = undefined;
        throw error;
      });
  }

  return locationsPromise;
}

export function loadFloodEvents() {
  if (!floodEventsPromise) {
    floodEventsPromise = readFloodEvents().catch((error) => {
      floodEventsPromise = undefined;
      throw error;
    });
  }

  return floodEventsPromise;
}

// Satu baris = satu kejadian di satu kecamatan (kode_kec, tanggal)
export function loadLandslideEvents() {
  if (!landslideEventsPromise) {
    landslideEventsPromise = fetch(landslideEventsUrl)
      .then((response) => {
        if (!response.ok) throw new Error('File data longsor gagal dimuat.');
        return response.text();
      })
      .then((text) => parseCsv(text).map((row) => ({
        kode: kodeTanpaTitik(row.kode_kec),
        year: getYear(row.tanggal),
      })))
      .catch((error) => {
        landslideEventsPromise = undefined;
        throw error;
      });
  }

  return landslideEventsPromise;
}

// ── Hasil klasifikasi kerawanan ──
// Banjir dan longsor dibuat oleh dua orang, jadi cara bacanya dipisah.
// Apa pun format filenya, tiap pembaca harus menghasilkan bentuk yang SAMA:
//   Map kode_kec (tanpa titik) → { kelas: 'rendah'|'sedang'|'tinggi', skor, faktor: [{ nama, persen }] }

// Format CSV banjir: kode_kec, kelas, skor, faktor_1, persen_1, ... faktor_3, persen_3
function bacaBarisBanjir(row) {
  const faktor = [1, 2, 3]
    .filter((i) => row[`faktor_${i}`])
    .map((i) => ({
      nama: row[`faktor_${i}`],
      persen: Number(row[`persen_${i}`]) || 0,
      // kelompok faktor (mis. "Curah hujan"), untuk rangkuman kabupaten, provinsi, dan nasional
      kelompok: row[`kelompok_${i}`] || null,
    }));
  return {
    kode: kodeTanpaTitik(row.kode_kec),
    data: { kelas: String(row.kelas).trim().toLowerCase(), skor: Number(row.skor), faktor },
  };
}

// Format CSV longsor (hasil model, data_web_longsor.csv). Riwayat kejadiannya
// dibaca terpisah lewat loadLandslideEvents().
function bacaBarisLongsor(row) {
  const faktor = [1, 2, 3]
    .filter((i) => row[`faktor_${i}`])
    .map((i) => ({ nama: row[`faktor_${i}`], persen: Number(row[`persen_${i}`]) || 0 }));
  return {
    kode: kodeTanpaTitik(row.kode_kec),
    data: { kelas: String(row.kelas).trim().toLowerCase(), skor: Number(row.skor), faktor },
  };
}

const PEMBACA_KERAWANAN = {
  banjir: bacaBarisBanjir,
  longsor: bacaBarisLongsor,
};

const kerawananPromises = {};

export function loadKerawanan(jenis) {
  if (!kerawananPromises[jenis]) {
    kerawananPromises[jenis] = fetch(`/data/kerawanan_${jenis}.csv`)
      .then((response) => {
        if (!response.ok) throw new Error(`Data kerawanan ${jenis} gagal dimuat.`);
        return response.text();
      })
      .then((text) => {
        const map = new Map();
        for (const row of parseCsv(text)) {
          const { kode, data } = PEMBACA_KERAWANAN[jenis](row);
          map.set(kode, data);
        }
        return map;
      })
      .catch((error) => {
        delete kerawananPromises[jenis];
        throw error;
      });
  }
  return kerawananPromises[jenis];
}

// ── Batas kecamatan per provinsi: public/geo/<2 digit kode provinsi>.json ──
const geoPromises = {};

function loadGeoSatuProvinsi(kodeProv) {
  if (!geoPromises[kodeProv]) {
    geoPromises[kodeProv] = fetch(`/geo/${kodeProv}.json`)
      .then((response) => (response.ok ? response.json() : { features: [] }))
      .catch(() => ({ features: [] }));
  }
  return geoPromises[kodeProv];
}

// Satu provinsi bisa butuh >1 file (mis. provinsi hasil pemekaran Papua)
export async function loadGeoProvinsi(daftarKodeProv) {
  const hasil = await Promise.all(daftarKodeProv.map(loadGeoSatuProvinsi));
  return { type: 'FeatureCollection', features: hasil.flatMap((fc) => fc.features ?? []) };
}

// "35.22.11" → "352211" (format peta tidak pakai titik)
export function kodeTanpaTitik(kode) {
  return String(kode ?? '').replace(/\./g, '').trim();
}

export { normalizeRegionName };