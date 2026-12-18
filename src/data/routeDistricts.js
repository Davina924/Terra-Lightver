function titikDalamPolygon([lng, lat], polygon) {
  let diDalam = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const memotong = ((yi > lat) !== (yj > lat))
      && (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    if (memotong) diDalam = !diDalam;
  }
  return diDalam;
}

// Semua poligon di dalam geometri, termasuk yang terbungkus GeometryCollection
function daftarPoligon(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  if (geometry.type === 'GeometryCollection') return geometry.geometries.flatMap(daftarPoligon);
  return [];
}

function buatBbox(coordinates) {
  return coordinates.reduce((bbox, [lng, lat]) => ({
    minLng: Math.min(bbox.minLng, lng),
    maxLng: Math.max(bbox.maxLng, lng),
    minLat: Math.min(bbox.minLat, lat),
    maxLat: Math.max(bbox.maxLat, lat),
  }), {
    minLng: Infinity, maxLng: -Infinity, minLat: Infinity, maxLat: -Infinity,
  });
}

function dalamBbox([lng, lat], bbox) {
  return lng >= bbox.minLng && lng <= bbox.maxLng && lat >= bbox.minLat && lat <= bbox.maxLat;
}

function titikRuteBerjarak(coordinates) {
  if (coordinates.length < 2) return coordinates;
  const hasil = [coordinates[0]];
  const jarakMaksimumDerajat = 0.002; // sekitar 220 meter

  for (let index = 1; index < coordinates.length; index += 1) {
    const sebelumnya = coordinates[index - 1];
    const sekarang = coordinates[index];
    const jarak = Math.max(
      Math.abs(sekarang[0] - sebelumnya[0]),
      Math.abs(sekarang[1] - sebelumnya[1]),
    );
    const jumlahBagian = Math.max(1, Math.ceil(jarak / jarakMaksimumDerajat));
    for (let bagian = 1; bagian <= jumlahBagian; bagian += 1) {
      const proporsi = bagian / jumlahBagian;
      hasil.push([
        sebelumnya[0] + ((sekarang[0] - sebelumnya[0]) * proporsi),
        sebelumnya[1] + ((sekarang[1] - sebelumnya[1]) * proporsi),
      ]);
    }
  }
  return hasil;
}

// Rute ditelusuri titik demi titik, jadi hasilnya berurutan dari asal ke tujuan.
// Hanya kecamatan yang kotak batasnya memuat titik itu yang diperiksa, sehingga rute jauh tetap cepat.
export function cariKecamatanRute(route, features, kerawanan) {
  const coordinates = route?.geometry?.coordinates ?? [];
  if (coordinates.length === 0 || !features?.length) return [];

  const bboxRute = buatBbox(coordinates);
  const kandidat = features.flatMap((feature) => {
    const kode = feature.properties?.kode_kec;
    if (!kode) return [];
    const poligon = daftarPoligon(feature.geometry);
    if (poligon.length === 0) return [];
    const bbox = buatBbox(poligon.flat(2));
    const jauh = bbox.minLng > bboxRute.maxLng || bbox.maxLng < bboxRute.minLng
      || bbox.minLat > bboxRute.maxLat || bbox.maxLat < bboxRute.minLat;
    return jauh ? [] : [{ kode, feature, poligon, bbox }];
  });
  const memuat = (titik, k) => dalamBbox(titik, k.bbox)
    && k.poligon.some((rings) => rings.some((ring) => titikDalamPolygon(titik, ring)));

  const ditemukan = new Map();
  let terakhir = null;
  titikRuteBerjarak(coordinates).forEach((titik) => {
    if (terakhir && memuat(titik, terakhir)) return;
    const cocok = kandidat.find((k) => memuat(titik, k));
    if (!cocok) return;
    terakhir = cocok;
    if (ditemukan.has(cocok.kode)) return;
    ditemukan.set(cocok.kode, {
      kode: cocok.kode,
      nama: String(cocok.feature.properties.nama ?? '').toLowerCase().replace(/(^|\s)\S/g, (h) => h.toUpperCase()),
      data: kerawanan?.get(cocok.kode),
      titik: [titik[1], titik[0]],
    });
  });
  return [...ditemukan.values()];
}
