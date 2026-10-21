import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer, TileLayer, GeoJSON, ZoomControl, useMap, Polyline, Marker, Popup,
  CircleMarker,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './RiskMap.css';
import { WARNA_KELAS, LABEL_KELAS } from '../data/config.js';
import InariskLayer from './InariskLayer.jsx';
import { cariKoordinat, ambilRute } from '../data/routing.js';
import { cariKecamatanRute } from '../data/routeDistricts.js';

const INDONESIA = [[-11.2, 94.8], [6.3, 141.2]];

function fokuskanPeta(map, fiturFokus) {
  if (fiturFokus.length > 0) {
    const bounds = L.geoJSON({ type: 'FeatureCollection', features: fiturFokus }).getBounds();
    if (bounds.isValid()) {
      map.flyToBounds(bounds, { padding: [24, 24], maxZoom: 12, duration: 0.8 });
      return;
    }
  }
  map.fitBounds(INDONESIA);
}

function namaRapi(teks) {
  return String(teks ?? '').toLowerCase().replace(/(^|\s)\S/g, (h) => h.toUpperCase());
}

function FokuskanRute({ route }) {
  const map = useMap();

  useEffect(() => {
    if (!route?.geometry?.coordinates?.length) return;
    const bounds = L.geoJSON(route.geometry).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }, [map, route]);

  return null;
}

function ZoomKeWilayah({ fiturFokus, adaRute }) {
  const map = useMap();

  useEffect(() => {
    if (adaRute) return;
    fokuskanPeta(map, fiturFokus);
  }, [map, fiturFokus, adaRute]);

  return null;
}

function TombolPusatkanPeta({ fiturFokus }) {
  const map = useMap();

  useEffect(() => {
    let button;
    const control = L.control({ position: 'topright' });
    const centerMap = () => fokuskanPeta(map, fiturFokus);

    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control map-center-control');
      button = L.DomUtil.create('button', 'map-center-button', container);
      button.type = 'button';
      button.title = 'Pusatkan peta ke wilayah terpilih';
      button.setAttribute('aria-label', 'Pusatkan peta ke wilayah terpilih');
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"></circle><circle cx="12" cy="12" r="2"></circle><path d="M12 2v3m0 14v3M2 12h3m14 0h3"></path></svg>';
      button.addEventListener('click', centerMap);
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      return container;
    };

    control.onRemove = () => button?.removeEventListener('click', centerMap);
    control.addTo(map);

    return () => control.remove();
  }, [map, fiturFokus]);

  return null;
}

/**
 * Peta kerawanan per kecamatan, dengan pilihan sumber peta:
 *   'terra'   → warna kecamatan dari hasil model TERRA
 *   'inarisk' → peta bahaya resmi inaRISK BNPB (garis kecamatan tetap tampil)
 *
 * - jenis       : 'banjir' / 'longsor'
 * - geo         : FeatureCollection batas kecamatan (properti: kode_kec, nama)
 * - kerawanan   : Map kode_kec (tanpa titik) → { kelas, skor, faktor }
 * - kodeFokus   : Set kode kecamatan yang dipakai untuk zoom (kecamatan / kabupaten terpilih)
 * - kodeTerpilih: kode 1 kecamatan yang diberi garis tebal (boleh null)
 */
export default function RiskMap({
  jenis, geo, kerawanan, kodeFokus, kodeTerpilih, dataContoh, children,
  showRoutePlanner = false, routeOnly = false, initialRoute = null,
}) {
  const [sumber, setSumber] = useState('terra');
  const [asal, setAsal] = useState('');
  const [tujuan, setTujuan] = useState('');
  const [rute, setRute] = useState(initialRoute);
  const [ruteError, setRuteError] = useState('');
  const [ruteLoading, setRuteLoading] = useState(false);
  const pakaiInarisk = sumber === 'inarisk';

  const fiturFokus = useMemo(
    () => (geo?.features ?? []).filter((f) => kodeFokus.has(f.properties.kode_kec)),
    [geo, kodeFokus],
  );

  const style = (feature) => {
    const kode = feature.properties.kode_kec;
    const kelas = kerawanan?.get(kode)?.kelas;
    const terpilih = kode === kodeTerpilih;

    // Mode inaRISK: kecamatan tidak diwarnai, cuma garis batas supaya lokasi tetap kelihatan
    if (pakaiInarisk) {
      return {
        fillOpacity: 0,
        color: terpilih ? '#0f172a' : '#475569',
        weight: terpilih ? 3 : 0.4,
        opacity: terpilih ? 1 : 0.5,
      };
    }

    return {
      fillColor: WARNA_KELAS[kelas] ?? WARNA_KELAS.kosong,
      fillOpacity: terpilih ? 0.85 : 0.6,
      color: terpilih ? '#0f172a' : '#ffffff',
      weight: terpilih ? 3 : 0.6,
    };
  };

  const onEachFeature = (feature, layer) => {
    const nama = `<strong>${namaRapi(feature.properties.nama)}</strong>`;
    if (pakaiInarisk) {
      layer.bindTooltip(nama, { sticky: true });
      return;
    }
    const data = kerawanan?.get(feature.properties.kode_kec);
    const kelas = data ? `Kerawanan ${LABEL_KELAS[data.kelas] ?? data.kelas}` : 'Belum ada data';
    layer.bindTooltip(`${nama}<br/>${kelas}`, { sticky: true });
  };

  // key memaksa layer digambar ulang saat data / pilihan / sumber berubah
  const geoKey = [
    jenis, sumber, geo?.features?.length ?? 0, kerawanan?.size ?? 0, kodeTerpilih ?? '', kerawanan ? 'ok' : 'x',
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
        <TombolPusatkanPeta fiturFokus={fiturFokus} />
        <FokuskanRute route={rute} />

        {/* Lapisan 1 (paling bawah): peta jalan */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Lapisan 2: peta bahaya inaRISK (hanya saat dipilih) */}
        {pakaiInarisk && <InariskLayer jenis={jenis} />}

        {/* Lapisan 3 (paling atas): kecamatan */}
        {geo?.features?.length > 0 && (
          <GeoJSON key={geoKey} data={geo} style={style} onEachFeature={onEachFeature} />
        )}

        {rute?.geometry?.coordinates?.length > 0 && (
          <>
            <Polyline
              positions={rute.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{ color: '#0f766e', weight: 6, opacity: 0.9 }}
            />
            <Marker position={[rute.origin.lat, rute.origin.lon]}>
              <Popup>Asal: {rute.origin.label}</Popup>
            </Marker>
            <Marker position={[rute.destination.lat, rute.destination.lon]}>
              <Popup>Tujuan: {rute.destination.label}</Popup>
            </Marker>
            {segmenRisiko.map((segmen, index) => (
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

        <ZoomKeWilayah fiturFokus={fiturFokus} adaRute={Boolean(rute)} />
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

      {/* Tombol pilihan sumber peta */}
      <div className="map-source-toggle" role="group" aria-label="Pilih sumber peta">
        <button
          type="button"
          className={!pakaiInarisk ? 'active' : ''}
          aria-pressed={!pakaiInarisk}
          onClick={() => setSumber('terra')}
        >
          Hasil TERRA
        </button>
        <button
          type="button"
          className={pakaiInarisk ? 'active' : ''}
          aria-pressed={pakaiInarisk}
          onClick={() => setSumber('inarisk')}
        >
          Peta resmi inaRISK
        </button>
      </div>

      {/* Legenda */}
      <div className="risk-map-legend">
        {pakaiInarisk ? (
          <>
            <p className="legend-title">Peta bahaya inaRISK</p>
            <p className="legend-source">
              Sumber: <a href="https://inarisk.bnpb.go.id" target="_blank" rel="noreferrer">inaRISK BNPB</a>
              <br />Warna mengikuti klasifikasi BNPB.
            </p>
          </>
        ) : (
          <>
            <p className="legend-title">Tingkat kerawanan</p>
            {['tinggi', 'sedang', 'rendah'].map((kelas) => (
              <div key={kelas} className="legend-row">
                <span className="legend-swatch" style={{ background: WARNA_KELAS[kelas] }} />
                {LABEL_KELAS[kelas]}
              </div>
            ))}
            <div className="legend-row">
              <span className="legend-swatch" style={{ background: WARNA_KELAS.kosong }} />
              Belum ada data
            </div>
            {dataContoh && <p className="legend-note">Data contoh, bukan hasil model</p>}
          </>
        )}
      </div>
    </div>
  );
}
