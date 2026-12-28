import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer, TileLayer, GeoJSON, ZoomControl, useMap, Polyline, Marker, Popup,
  CircleMarker,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import './RiskMap.css';
import { kategoriHujan } from '../data/weather.js';
import { WARNA_KELAS, LABEL_KELAS } from '../data/config.js';
import { useBahasa } from '../data/bahasa.js';
import { labelKelas, namaHujan } from '../data/terjemahan.js';
import { cariKoordinat, ambilRute } from '../data/routing.js';
import { cariKecamatanRute } from '../data/routeDistricts.js';

const INDONESIA = [[-11.2, 94.8], [6.3, 141.2]];

// Ikon bawaan Leaflet gagal dimuat setelah di-build Vite, jadi gambarnya diimpor langsung.
const IKON_LOKASI = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Saat layar penuh, wilayah dipusatkan di sela panel yang mengambang.
const RUANG_BIASA = { padding: [24, 24] };
const RUANG_BERPANEL = { paddingTopLeft: [330, 40], paddingBottomRight: [360, 230] };

// Layar penuh halaman rute: hanya ada panel di kanan
const RUANG_RUTE = { padding: [36, 36] };
const RUANG_RUTE_BERPANEL = { paddingTopLeft: [40, 70], paddingBottomRight: [420, 170] };

function fokuskanPeta(map, fiturFokus, ruang = RUANG_BIASA) {
  if (fiturFokus.length > 0) {
    const bounds = L.geoJSON({ type: 'FeatureCollection', features: fiturFokus }).getBounds();
    if (bounds.isValid()) {
      map.flyToBounds(bounds, { ...ruang, maxZoom: 12, duration: 0.8 });
      return;
    }
  }
  map.fitBounds(INDONESIA, ruang);
}

// Titik di peta rute: rawan tinggi sekaligus diperkirakan hujan
const WARNA_WASPADA = '#2563eb';

// Beberapa batas kecamatan menyertakan titik; jangan digambar sebagai pin.
function titikTersembunyi(_fitur, latlng) {
  return L.circleMarker(latlng, { radius: 0, opacity: 0, fillOpacity: 0, interactive: false });
}

function namaRapi(teks) {
  return String(teks ?? '').toLowerCase().replace(/(^|\s)\S/g, (h) => h.toUpperCase());
}

function FokuskanRute({ route, layarPenuh, ruang }) {
  const map = useMap();

  useEffect(() => {
    if (!route?.geometry?.coordinates?.length) return;
    map.invalidateSize();
    const bounds = L.geoJSON(route.geometry).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { ...ruang, maxZoom: 13 });
  }, [map, route, layarPenuh, ruang]);

  return null;
}

function ZoomKeWilayah({ fiturFokus, adaRute, ruang, layarPenuh }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize(); // ukuran peta berubah saat masuk / keluar layar penuh
    if (adaRute) return;
    fokuskanPeta(map, fiturFokus, ruang);
  }, [map, fiturFokus, adaRute, ruang, layarPenuh]);

  return null;
}

function TombolPusatkanPeta({ fiturFokus, ruang, keterangan }) {
  const map = useMap();

  useEffect(() => {
    let button;
    const control = L.control({ position: 'topright' });
    const centerMap = () => fokuskanPeta(map, fiturFokus, ruang);

    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control map-center-control');
      button = L.DomUtil.create('button', 'map-center-button', container);
      button.type = 'button';
      button.title = keterangan;
      button.setAttribute('aria-label', keterangan);
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"></circle><circle cx="12" cy="12" r="2"></circle><path d="M12 2v3m0 14v3M2 12h3m14 0h3"></path></svg>';
      button.addEventListener('click', centerMap);
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      return container;
    };

    control.onRemove = () => button?.removeEventListener('click', centerMap);
    control.addTo(map);

    return () => control.remove();
  }, [map, fiturFokus, ruang, keterangan]);

  return null;
}

/**
 * Peta kerawanan per kecamatan berdasarkan hasil model TERRA.
 *
 * - jenis       : 'banjir' / 'longsor'
 * - geo         : FeatureCollection batas kecamatan (properti: kode_kec, nama)
 * - kerawanan   : Map kode_kec (tanpa titik) → { kelas, skor, faktor }
 * - kodeFokus   : Set kode kecamatan yang dipakai untuk zoom (kecamatan / kabupaten terpilih)
 * - kodeTerpilih: kode 1 kecamatan yang diberi garis tebal (boleh null)
 * - titikWaspada: kecamatan rawan tinggi yang diperkirakan hujan; jika diisi, hanya ini yang diberi titik
 */
export default function RiskMap({
  jenis, geo, kerawanan, kodeFokus, kodeTerpilih, dataContoh, children,
  showRoutePlanner = false, routeOnly = false, initialRoute = null, adaPanel = false, layarPenuh = false, titikWaspada = null,
}) {
  const { bahasa, t } = useBahasa();
  const ruang = adaPanel ? RUANG_BERPANEL : RUANG_BIASA;
  const [asal, setAsal] = useState('');
  const [tujuan, setTujuan] = useState('');
  const [rute, setRute] = useState(initialRoute);
  const [ruteError, setRuteError] = useState('');
  const [ruteLoading, setRuteLoading] = useState(false);

  const fiturFokus = useMemo(
    () => (geo?.features ?? []).filter((f) => kodeFokus.has(f.properties.kode_kec)),
    [geo, kodeFokus],
  );

  const adaFokus = fiturFokus.length > 0 && fiturFokus.length < (geo?.features?.length ?? 0);
  const kunciFokus = adaFokus ? fiturFokus.map((f) => f.properties.kode_kec).sort().join(',') : 'semua';

  const style = (feature) => {
    const kode = feature.properties.kode_kec;
    const kelas = kerawanan?.get(kode)?.kelas;
    const terpilih = kode === kodeTerpilih;
    const diLuarFokus = adaFokus && !kodeFokus.has(kode);

    if (diLuarFokus) {
      return { fillColor: '#cbd5e1', fillOpacity: 0.35, color: '#ffffff', weight: 0.4 };
    }

    return {
      fillColor: WARNA_KELAS[kelas] ?? WARNA_KELAS.kosong,
      fillOpacity: terpilih ? 0.85 : 0.75,
      color: terpilih ? '#0f172a' : adaFokus ? '#334155' : '#ffffff',
      weight: terpilih ? 3 : adaFokus ? 1 : 0.6,
    };
  };

  const onEachFeature = (feature, layer) => {
    const nama = `<strong>${namaRapi(feature.properties.nama)}</strong>`;
    const data = kerawanan?.get(feature.properties.kode_kec);
    const kelas = data
      ? t(`Kerawanan ${labelKelas(data.kelas, bahasa)}`, `${labelKelas(data.kelas, bahasa)} susceptibility`)
      : t('Belum ada data', 'No data yet');
    layer.bindTooltip(`${nama}<br/>${kelas}`, { sticky: true });
  };

  // key memaksa layer digambar ulang saat data / pilihan / sumber berubah
  const geoKey = [
    jenis, geo?.features?.length ?? 0, kerawanan?.size ?? 0, kodeTerpilih ?? '', kerawanan ? 'ok' : 'x', kunciFokus, bahasa,
  ].join('-');

  const segmenRisiko = useMemo(() => {
    if (!rute?.geometry?.coordinates || !geo?.features?.length) return [];
    return cariKecamatanRute(rute, geo.features, kerawanan);
  }, [geo, kerawanan, rute]);

  const jalankanAnalisisRute = async (event) => {
    event.preventDefault();
    if (!asal.trim() || !tujuan.trim()) {
      setRuteError('Isi lokasi asal dan tujuan terlebih dahulu.');
      return;
    }
    setRuteLoading(true);
    setRuteError('');
    try {
      const [origin, destination] = await Promise.all([cariKoordinat(asal), cariKoordinat(tujuan)]);
      const route = await ambilRute(origin, destination);
      setRute({ ...route, origin, destination });
    } catch (error) {
      setRute(null);
      setRuteError(error.message || 'Analisis rute gagal dilakukan.');
    } finally {
      setRuteLoading(false);
    }
  };

  const googleMapsUrl = rute
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(rute.origin.label)}&destination=${encodeURIComponent(rute.destination.label)}&travelmode=driving`
    : '';

  return (
    <div className="risk-map">
      <MapContainer
        bounds={INDONESIA}
        scrollWheelZoom
        touchZoom
        zoomControl={false}
        className="risk-map-canvas"
      >
        <ZoomControl position="topright" />
        <TombolPusatkanPeta fiturFokus={fiturFokus} ruang={ruang} keterangan={t('Pusatkan peta ke wilayah terpilih', 'Center the map on the selected area')} />
        <FokuskanRute route={rute} layarPenuh={layarPenuh} ruang={adaPanel ? RUANG_RUTE_BERPANEL : RUANG_RUTE} />

        {/* Lapisan 1 (paling bawah): peta jalan */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Lapisan 2 (paling atas): kecamatan */}
        {geo?.features?.length > 0 && (
          <GeoJSON key={geoKey} data={geo} style={style} onEachFeature={onEachFeature} pointToLayer={titikTersembunyi} />
        )}

        {rute?.geometry?.coordinates?.length > 0 && (
          <>
            <Polyline
              positions={rute.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{ color: '#0f766e', weight: 6, opacity: 0.9 }}
            />
            <Marker position={[rute.origin.lat, rute.origin.lon]} icon={IKON_LOKASI}>
              <Popup>{t('Asal', 'Origin')}: {rute.origin.label}</Popup>
            </Marker>
            <Marker position={[rute.destination.lat, rute.destination.lon]} icon={IKON_LOKASI}>
              <Popup>{t('Tujuan', 'Destination')}: {rute.destination.label}</Popup>
            </Marker>
            {titikWaspada ? titikWaspada.map((kecamatan) => (
              <CircleMarker
                key={`waspada-${kecamatan.kode}`}
                center={kecamatan.titik}
                radius={9}
                pathOptions={{ color: '#fff', weight: 3, fillColor: WARNA_WASPADA, fillOpacity: 1 }}
              >
                <Popup>
                  <strong>{kecamatan.namaLengkap}</strong>
                  <br />
                  {jenis === 'longsor'
                    ? t('Rawan longsor tinggi', 'High landslide susceptibility')
                    : t('Rawan banjir tinggi', 'High flood susceptibility')}
                  , {namaHujan(kategoriHujan(kecamatan.mm), bahasa)} {Math.round(kecamatan.mm)} mm
                </Popup>
              </CircleMarker>
            )) : segmenRisiko.map((segmen, index) => (
              <CircleMarker
                key={`district-${segmen.kode}`}
                center={segmen.titik}
                radius={7}
                pathOptions={{ color: '#fff', weight: 2, fillColor: '#0f766e', fillOpacity: 0.95 }}
              >
                <Popup>
                  <strong>{index + 1}. {segmen.nama}</strong>
                  <br />
                  Kerawanan {LABEL_KELAS[segmen.data?.kelas] ?? 'belum ada data'}
                </Popup>
              </CircleMarker>
            ))}
          </>
        )}

        <ZoomKeWilayah fiturFokus={fiturFokus} adaRute={Boolean(rute)} ruang={ruang} layarPenuh={layarPenuh} />
      </MapContainer>

      {children /* kotak info "Fokus Wilayah" ditaruh di atas peta */}

      {showRoutePlanner && !routeOnly && <div className="route-planner">
        <div className="route-planner-heading">
          <div>
            <p className="route-eyebrow">Cek perjalanan</p>
            <h3>Analisis kerawanan rute</h3>
          </div>
          <span aria-hidden="true">↗</span>
        </div>
        {!routeOnly && <p className="route-description">
          Lihat kecamatan yang dilewati sebelum berangkat. Rute dapat dibuka kembali di Google Maps.
        </p>}
        {!routeOnly && <form className="route-form" onSubmit={jalankanAnalisisRute}>
          <label>
            <span>Asal</span>
            <input value={asal} onChange={(event) => setAsal(event.target.value)} placeholder="Contoh: Stasiun Bandung" />
          </label>
          <label>
            <span>Tujuan</span>
            <input value={tujuan} onChange={(event) => setTujuan(event.target.value)} placeholder="Contoh: Ciwidey" />
          </label>
          <button type="submit" disabled={ruteLoading}>
            {ruteLoading ? 'Mencari rute...' : 'Cek rute'}
          </button>
        </form>}
        {ruteError && !routeOnly && <p className="route-message route-error" role="alert">{ruteError}</p>}
        {rute && (
          <div className="route-result">
            <div className="route-summary">
              <strong>{(rute.distance / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km</strong>
              <span>± {Math.round(rute.duration / 60)} menit</span>
            </div>
            <p className="route-message">
              Rute melewati <strong>{segmenRisiko.length} kecamatan</strong>. Titik pada peta menandai kecamatan yang tersentuh jalur.
            </p>
            {segmenRisiko.length > 0 ? (
              <div className="route-districts">
                {segmenRisiko.map((segmen) => (
                  <span key={segmen.kode} className={`route-chip route-chip-${segmen.data?.kelas ?? 'kosong'}`}>
                    {segmen.nama}: {LABEL_KELAS[segmen.data?.kelas] ?? 'Belum ada data'}
                  </span>
                ))}
              </div>
            ) : (
              <p className="route-message">Belum ada batas kecamatan yang cocok dengan rute ini.</p>
            )}
            <a className="google-route-link" href={googleMapsUrl} target="_blank" rel="noreferrer">
              Buka rute ini di Google Maps <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>}

      {/* Legenda */}
      <div className="risk-map-legend">
        <p className="legend-title">{t('Tingkat kerawanan', 'Susceptibility level')}</p>
        {['tinggi', 'sedang', 'rendah'].map((kelas) => (
          <div key={kelas} className="legend-row">
            <span className="legend-swatch" style={{ background: WARNA_KELAS[kelas] }} />
            {labelKelas(kelas, bahasa)}
          </div>
        ))}
        <div className="legend-row">
          <span className="legend-swatch" style={{ background: WARNA_KELAS.kosong }} />
          {t('Belum ada data', 'No data yet')}
        </div>
        {titikWaspada?.length > 0 && (
          <div className="legend-row">
            <span className="legend-swatch legend-titik" style={{ background: WARNA_WASPADA }} />
            {t('Rawan tinggi dan hujan', 'High susceptibility and rain')}
          </div>
        )}
        {dataContoh && <p className="legend-note">{t('Data contoh, bukan hasil model', 'Sample data, not model results')}</p>}
      </div>
    </div>
  );
}
