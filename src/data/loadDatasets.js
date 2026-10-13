import Papa from 'papaparse';
import provincesCsvUrl from './provinsi.csv?url';
import districtsCsvUrl from './kabupaten.csv?url';
import subdistrictsCsvUrl from './kecamatan_Indo_2026-07-03.csv?url';
import floodWorkbookUrl from './cleaned_data_banjir_v2.xlsx?url';

let locationsPromise;
let floodEventsPromise;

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

export { normalizeRegionName };