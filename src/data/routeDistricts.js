function titikDalamPolygon([lng, lat], polygon) {
  let diDalam = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const memotong = ((yi > lat) !== (yj > lat))
      && (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    if (memotong) diDalam = !diDalam;
  }
  return diDalam;
}

function titikDalamFitur(titik, feature) {
  const { type, coordinates } = feature.geometry ?? {};
  if (type === 'Polygon') return coordinates.some((ring) => titikDalamPolygon(titik, ring));
  if (type === 'MultiPolygon') {
    return coordinates.some((polygon) => polygon.some((ring) => titikDalamPolygon(titik, ring)));
  }
  return false;
}

function orientasi([ax, ay], [bx, by], [cx, cy]) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function beradaDiSegmen(a, b, titik) {
  return titik[0] >= Math.min(a[0], b[0]) - 1e-10
    && titik[0] <= Math.max(a[0], b[0]) + 1e-10
    && titik[1] >= Math.min(a[1], b[1]) - 1e-10
    && titik[1] <= Math.max(a[1], b[1]) + 1e-10;
}

function segmenBeririsan(a, b, c, d) {
  const abC = orientasi(a, b, c);
  const abD = orientasi(a, b, d);
  const cdA = orientasi(c, d, a);
  const cdB = orientasi(c, d, b);

  if (((abC > 0 && abD < 0) || (abC < 0 && abD > 0))
    && ((cdA > 0 && cdB < 0) || (cdA < 0 && cdB > 0))) return true;

  return (Math.abs(abC) < 1e-10 && beradaDiSegmen(a, b, c))
    || (Math.abs(abD) < 1e-10 && beradaDiSegmen(a, b, d))
    || (Math.abs(cdA) < 1e-10 && beradaDiSegmen(c, d, a))
    || (Math.abs(cdB) < 1e-10 && beradaDiSegmen(c, d, b));
}

function ringBeririsanDenganRute(rute, ring) {
  for (let index = 1; index < rute.length; index += 1) {
    const awal = rute[index - 1];
    const akhir = rute[index];
    for (let ringIndex = 1; ringIndex < ring.length; ringIndex += 1) {
      if (segmenBeririsan(awal, akhir, ring[ringIndex - 1], ring[ringIndex])) return true;
    }
  }
  return false;
}

function fiturBeririsanDenganRute(rute, feature) {
  const geometry = feature.geometry ?? {};
  if (geometry.type === 'Polygon') {
    return geometry.coordinates.some((ring) => ringBeririsanDenganRute(rute, ring));
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((polygon) => (
      polygon.some((ring) => ringBeririsanDenganRute(rute, ring))
    ));
  }
  return false;
}

function ambilKoordinatRing(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates.flat();
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat(2);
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

function bboxBeririsan(a, b) {
  return a.minLng <= b.maxLng && a.maxLng >= b.minLng
    && a.minLat <= b.maxLat && a.maxLat >= b.minLat;
}

function titikRuteBerjarak(coordinates) {
  if (coordinates.length < 2) return coordinates;
  const hasil = [coordinates[0]];
  const jarakMaksimumDerajat = 0.005;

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

export function cariKecamatanRute(route, features, kerawanan) {
  const coordinates = route?.geometry?.coordinates ?? [];
  if (coordinates.length === 0 || !features?.length) return [];

  const titikRute = titikRuteBerjarak(coordinates);
  const bboxRute = buatBbox(coordinates);
  const ditemukan = new Map();
  features.forEach((feature) => {
    const kode = feature.properties?.kode_kec;
    if (!kode) return;
    const bboxKecamatan = buatBbox(ambilKoordinatRing(feature.geometry ?? {}));
    if (!bboxBeririsan(bboxRute, bboxKecamatan)) return;
    const tersentuh = titikRute.some((titik) => titikDalamFitur(titik, feature))
      || fiturBeririsanDenganRute(coordinates, feature);
    if (!tersentuh) return;
    const titikLabel = titikRute.find((titik) => titikDalamFitur(titik, feature)) ?? coordinates[0];
    ditemukan.set(kode, {
      kode,
      nama: String(feature.properties.nama ?? '').toLowerCase().replace(/(^|\s)\S/g, (h) => h.toUpperCase()),
      data: kerawanan?.get(kode),
      titik: [titikLabel[1], titikLabel[0]],
    });
  });
  return [...ditemukan.values()];
}
