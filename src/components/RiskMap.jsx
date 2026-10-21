import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, GeoJSON, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './RiskMap.css';
import { WARNA_KELAS, LABEL_KELAS } from '../data/config.js';
import InariskLayer from './InariskLayer.jsx';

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

function ZoomKeWilayah({ fiturFokus }) {
  const map = useMap();

  useEffect(() => {
    fokuskanPeta(map, fiturFokus);
  }, [map, fiturFokus]);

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
export default function RiskMap({ jenis, geo, kerawanan, kodeFokus, kodeTerpilih, dataContoh, children }) {
  const [sumber, setSumber] = useState('terra');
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

        {/* Lapisan 1 (paling bawah): peta jalan */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Lapisan 2: peta bahaya inaRISK (hanya saat dipilih) */}
        {pakaiInarisk && <InariskLayer jenis={jenis} />}

        {/* Lapisan 3 (paling atas): kecamatan */}
        {geo?.features?.length > 0 && (
          <GeoJSON key={geoKey} data={geo} style={style} onEachFeature={onEachFeature} />
        )}

        <ZoomKeWilayah fiturFokus={fiturFokus} />
      </MapContainer>

      {children /* kotak info "Fokus Wilayah" ditaruh di atas peta */}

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
