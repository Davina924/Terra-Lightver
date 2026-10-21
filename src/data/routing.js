export async function cariLokasi(query) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&countrycodes=id&q=${encodeURIComponent(query)}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!response.ok) throw new Error('Lokasi tidak dapat dicari saat ini.');
  const hasil = await response.json();
  return hasil.map((lokasi) => ({
    lat: Number(lokasi.lat),
    lon: Number(lokasi.lon),
    label: lokasi.display_name,
  }));
}

export async function cariKoordinat(query) {
  const hasil = await cariLokasi(query);
  if (!hasil[0]) throw new Error(`Lokasi "${query}" tidak ditemukan.`);
  return hasil[0];
}

export async function ambilRute(origin, destination) {
  const response = await fetch(
    `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`,
  );
  if (!response.ok) throw new Error('Rute tidak dapat dihitung saat ini.');
  const hasil = await response.json();
  if (hasil.code !== 'Ok' || !hasil.routes?.[0]) throw new Error('Jalur berkendara tidak ditemukan.');
  return hasil.routes[0];
}
