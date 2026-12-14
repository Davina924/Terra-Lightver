import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import RiskMap from '../components/RiskMap.jsx';
import EditPerjalanan from '../components/EditPerjalanan.jsx';
import { loadKerawanan, loadGeoProvinsi } from '../data/loadDatasets.js';
import { PAKAI_DATA_CONTOH } from '../data/config.js';
import { cariKecamatanRute } from '../data/routeDistricts.js';
import './RoutePage.css';

// Musim hujan di Indonesia umumnya Oktober–April
function musimHujan(tanggal) {
  if (!tanggal) return false;
  const bulan = Number(tanggal.split('-')[1]);
  return bulan >= 10 || bulan <= 4;
}

function buatRekomendasi({ jenis, hujan, jumlahTinggi, jumlahSedang }) {
  const tips = [];
  if (hujan && jumlahTinggi > 0) {
    tips.push('Pertimbangkan untuk berangkat pagi hari dan hindari perjalanan malam hari saat musim hujan di wilayah dengan kerawanan tinggi.');
  }
  if (jenis === 'longsor' && jumlahTinggi + jumlahSedang > 0) {
    tips.push('Waspadai retakan tanah, pohon miring, atau material jatuh di tebing sepanjang jalan; jangan berhenti di bawah lereng curam.');
  }
  if (jenis === 'banjir' && jumlahTinggi + jumlahSedang > 0) {
    tips.push('Jangan menerobos genangan yang kedalamannya tidak diketahui; siapkan rute alternatif bila jalan utama tergenang.');
  }
  if (hujan) {
    tips.push('Pantau prakiraan cuaca BMKG sebelum berangkat dan tunda perjalanan bila ada peringatan hujan lebat.');
  }
  if (tips.length === 0) {
    tips.push('Jalur ini relatif aman dari sisi kerawanan. Tetap periksa kondisi cuaca dan lalu lintas sebelum berangkat.');
  }
  return tips;
}

export default function RoutePage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const route = state?.route;
  const [jenis, setJenis] = useState('banjir');
  const [geo, setGeo] = useState(null);
  const [kerawanan, setKerawanan] = useState({});
  const [dataError, setDataError] = useState('');
  const [sedangUbah, setSedangUbah] = useState(false);

  useEffect(() => {
    if (!route) return undefined;
    let aktif = true;
    Promise.all([
      loadGeoProvinsi(['11', '12', '13', '14', '15', '16', '17', '18', '19', '21', '31', '32', '33', '34', '35', '36', '51', '52', '53', '61', '62', '63', '64', '65', '71', '72', '73', '74', '75', '76', '81', '82', '91', '92', '93', '94']),
      loadKerawanan('banjir'),
    ]).then(([boundaries, flood]) => {
      if (!aktif) return;
      setGeo(boundaries);
      setKerawanan((sebelumnya) => ({ ...sebelumnya, banjir: flood }));
    }).catch((error) => {
      if (aktif) setDataError(error.message || 'Data kecamatan gagal dimuat.');
    });
    return () => { aktif = false; };
  }, [route]);

  useEffect(() => {
    if (jenis !== 'longsor' || kerawanan.longsor) return undefined;
    let aktif = true;
    loadKerawanan('longsor')
      .then((data) => aktif && setKerawanan((sebelumnya) => ({ ...sebelumnya, longsor: data })))
      .catch((error) => aktif && setDataError(error.message || 'Data longsor gagal dimuat.'));
    return () => { aktif = false; };
  }, [jenis, kerawanan.longsor]);

  const riskMap = kerawanan[jenis];
  const kecamatanRute = useMemo(
    () => cariKecamatanRute(route, geo?.features, riskMap),
    [geo, riskMap, route],
  );
  const geoRute = useMemo(() => {
    if (!geo) return null;
    const kodeRute = new Set(kecamatanRute.map((kecamatan) => kecamatan.kode));
    return {
      ...geo,
      features: geo.features.filter((feature) => kodeRute.has(feature.properties?.kode_kec)),
    };
  }, [geo, kecamatanRute]);
  const routeGoogleUrl = route
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(route.origin.label)}&destination=${encodeURIComponent(route.destination.label)}&travelmode=driving`
    : '';

  const emptyFocus = useMemo(() => new Set(), []);

  const hujan = musimHujan(route?.departureDate);
  const jumlahTinggi = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'tinggi').length;
  const jumlahSedang = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'sedang').length;
  const rekomendasi = buatRekomendasi({
    jenis, hujan, jumlahTinggi, jumlahSedang,
  });
  let peringatanMusim = '';
  if (hujan && jumlahTinggi + jumlahSedang > 0) {
    const bagian = [
      jumlahTinggi > 0 && `${jumlahTinggi} kecamatan kerawanan tinggi`,
      jumlahSedang > 0 && `${jumlahSedang} kecamatan kerawanan sedang`,
    ].filter(Boolean).join(' dan ');
    const risiko = jenis === 'longsor' ? 'tanah longsor' : 'banjir';
    peringatanMusim = `Perjalanan ini melewati ${bagian} pada musim hujan — risiko ${risiko} meningkat.`;
  }

  if (!route) {
    return (
      <main className="route-page route-empty">
        <h1>Rute belum dipilih</h1>
        <button type="button" onClick={() => navigate('/')}>Kembali ke halaman depan</button>
      </main>
    );
  }

  return (
    <main className="route-page">
      <header className="route-page-header">
        <button type="button" className="route-back" onClick={() => navigate('/')}>← Beranda</button>
        <div>
          <p className="route-kicker">Analisis perjalanan</p>
          <h1>{route.origin.label.split(',')[0]} <span>→</span> {route.destination.label.split(',')[0]}</h1>
        </div>
        <div className="route-header-actions">
          <button
            type="button"
            className="route-edit-button"
            aria-expanded={sedangUbah}
            onClick={() => setSedangUbah((buka) => !buka)}
          >
            Ubah perjalanan
          </button>
          <a href={routeGoogleUrl} target="_blank" rel="noreferrer" className="route-google-button">Buka Google Maps ↗</a>
        </div>
      </header>

      {sedangUbah && (
        <EditPerjalanan
          route={route}
          onBatal={() => setSedangUbah(false)}
          onSimpan={(ruteBaru) => {
            setSedangUbah(false);
            navigate('/route', { replace: true, state: { route: ruteBaru } });
          }}
        />
      )}

      {peringatanMusim && (
        <div className={`route-season-banner${jumlahTinggi > 0 ? ' route-season-banner-tinggi' : ''}`} role="alert">
          <strong>Musim hujan</strong>
          <span>{peringatanMusim}</span>
        </div>
      )}

      <section className="route-page-grid">
        <div className="route-page-map">
          <RiskMap
            // RiskMap hanya membaca rute awal sekali, jadi digambar ulang saat rute berubah
            key={`${route.origin.lat},${route.origin.lon},${route.destination.lat},${route.destination.lon}`}
            jenis={jenis}
            geo={geoRute}
            kerawanan={riskMap}
            kodeFokus={emptyFocus}
            kodeTerpilih={null}
            dataContoh={PAKAI_DATA_CONTOH[jenis]}
            routeOnly
            initialRoute={route}
          />
        </div>
        <aside className="route-page-summary">
          <p className="route-kicker">Ringkasan jalur</p>
          <div className="route-metric"><strong>{(route.distance / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km</strong><span>jarak berkendara</span></div>
          <div className="route-metric"><strong>± {Math.round(route.duration / 60)} menit</strong><span>perkiraan waktu</span></div>
          {route.departureDate && (
            <div className="route-metric">
              <strong>{new Date(`${route.departureDate}T00:00`).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</strong>
              <span>tanggal berangkat</span>
            </div>
          )}
          {route.departureDate && (
            <p className={`route-season-tag${hujan ? ' route-season-tag-hujan' : ''}`}>
              {hujan ? 'Musim hujan (Oktober–April)' : 'Musim kemarau (Mei–September)'}
            </p>
          )}
          <div className="route-recommendation">
            <strong>Rekomendasi perjalanan</strong>
            <ul>
              {rekomendasi.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
          <div className="route-risk-switch" role="group" aria-label="Pilih jenis bencana">
            <button type="button" className={jenis === 'banjir' ? 'active' : ''} onClick={() => setJenis('banjir')}>Banjir</button>
            <button type="button" className={jenis === 'longsor' ? 'active' : ''} onClick={() => setJenis('longsor')}>Longsor</button>
          </div>
          <p className="route-summary-note">Warna kecamatan pada jalur menunjukkan tingkat kerawanan {jenis} berdasarkan data TERRA.</p>
          {!geoRute && !dataError && <p className="route-summary-note">Memuat kecamatan yang disentuh rute...</p>}
          {dataError && <p className="route-sample-note" role="alert">{dataError}</p>}
          {geo && kecamatanRute.length === 0 && (
            <p className="route-summary-note">
              Belum menemukan irisan jalur dengan batas kecamatan. Pastikan layer batas sudah selesai dimuat.
            </p>
          )}
          {kecamatanRute.length > 0 && (
            <div className="route-district-list">
              <strong>Kecamatan yang dilewati ({kecamatanRute.length})</strong>
              <div className="route-risk-counts">
                {['tinggi', 'sedang', 'rendah'].map((kelas) => (
                  <span key={kelas} className={`route-risk-count route-risk-count-${kelas}`}>
                    {kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === kelas).length} {kelas}
                  </span>
                ))}
              </div>
              {kecamatanRute.map((kecamatan, index) => (
                <div className="route-district-item" key={kecamatan.kode}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{kecamatan.nama}</strong>
                    <small>Kerawanan {kecamatan.data?.kelas ?? 'belum ada data'}</small>
                    {jenis === 'longsor' && kecamatan.data?.faktor?.length === 0 && (
                      <small className="route-district-factors">Tidak ada faktor yang menonjol</small>
                    )}
                    {kecamatan.data?.faktor?.length > 0 && (
                      <small className="route-district-factors">
                        {kecamatan.data.faktor.slice(0, 2).map((faktor) => faktor.nama).join(', ')}
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {PAKAI_DATA_CONTOH[jenis] && <p className="route-sample-note">Data kerawanan yang tampil masih data contoh.</p>}
        </aside>
      </section>
    </main>
  );
}
