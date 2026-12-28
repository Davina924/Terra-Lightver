import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import RiskMap from '../components/RiskMap.jsx';
import EditPerjalanan from '../components/EditPerjalanan.jsx';
import { loadKerawanan, loadGeoProvinsi, loadLocations, kodeTanpaTitik } from '../data/loadDatasets.js';
import { PAKAI_DATA_CONTOH } from '../data/config.js';
import { cariKecamatanRute } from '../data/routeDistricts.js';
import { alasanTanpaPrakiraan, ambilHujan, kategoriHujan } from '../data/weather.js';
import './RoutePage.css';
import { useBahasa } from '../data/bahasa.js';
import { labelKelas, namaFaktor, namaHujan, pesan } from '../data/terjemahan.js';

function buatRekomendasi({ jenis, hujan, jumlahTinggi, jumlahSedang, t }) {
  const tips = [];
  if (hujan && jumlahTinggi > 0) {
    tips.push(t('Pertimbangkan untuk berangkat pagi hari dan hindari perjalanan malam hari saat hujan di wilayah dengan kerawanan tinggi.', 'Consider leaving in the morning and avoid night travel in rain through high-susceptibility areas.'));
  }
  if (jenis === 'longsor' && jumlahTinggi + jumlahSedang > 0) {
    tips.push(t('Waspadai retakan tanah, pohon miring, atau material jatuh di tebing sepanjang jalan. Jangan berhenti di bawah lereng curam.', 'Watch for ground cracks, leaning trees, or falling debris on roadside slopes. Do not stop below steep slopes.'));
  }
  if (jenis === 'banjir' && jumlahTinggi + jumlahSedang > 0) {
    tips.push(t('Jangan menerobos genangan yang kedalamannya tidak diketahui. Siapkan rute alternatif bila jalan utama tergenang.', 'Do not drive through water of unknown depth. Plan another route in case the main road floods.'));
  }
  if (hujan || jumlahTinggi > 0) {
    tips.push(t('Pantau prakiraan cuaca BMKG sebelum berangkat dan tunda perjalanan bila ada peringatan hujan lebat.', 'Check the BMKG forecast before leaving and postpone if there is a heavy rain warning.'));
  }
  if (tips.length === 0) {
    tips.push(t('Jalur ini relatif aman dari sisi kerawanan. Tetap periksa kondisi cuaca dan lalu lintas sebelum berangkat.', 'This route has relatively low susceptibility. Still check the weather and traffic before leaving.'));
  }
  return tips;
}

export default function RoutePage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const route = state?.route;
  const { bahasa, t } = useBahasa();
  const lokal = bahasa === 'en' ? 'en-GB' : 'id-ID';
  const [jenis, setJenis] = useState('banjir');
  const [geo, setGeo] = useState(null);
  const [kerawanan, setKerawanan] = useState({});
  const [dataError, setDataError] = useState('');
  const [sedangUbah, setSedangUbah] = useState(false);
  const [detailTerbuka, setDetailTerbuka] = useState(false);
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [panelTampil, setPanelTampil] = useState(true);
  const [wilayah, setWilayah] = useState(new Map());   // kode kecamatan → nama kabupaten/kota

  useEffect(() => {
    let aktif = true;
    loadLocations().then((data) => {
      if (!aktif) return;
      setWilayah(new Map(data.flatMap((prov) => prov.kabupaten.flatMap((kab) => (
        kab.kecamatan.map((kec) => [kodeTanpaTitik(kec.kode), kab.name])
      )))));
    }).catch(() => {});
    return () => { aktif = false; };
  }, []);

  // Mode peta layar penuh (desktop): kunci scroll dan keluar dengan tombol Esc
  useEffect(() => {
    if (!layarPenuh) return undefined;
    const tekan = (event) => { if (event.key === 'Escape') setLayarPenuh(false); };
    window.scrollTo(0, 0);
    document.body.classList.add('rute-penuh-aktif');
    window.addEventListener('keydown', tekan);
    return () => {
      document.body.classList.remove('rute-penuh-aktif');
      window.removeEventListener('keydown', tekan);
    };
  }, [layarPenuh]);

  useEffect(() => {
    if (!route) return undefined;
    let aktif = true;
    Promise.all([
      loadGeoProvinsi(['11', '12', '13', '14', '15', '16', '17', '18', '19', '21', '31', '32', '33', '34', '35', '36', '51', '52', '53', '61', '62', '63', '64', '65', '71', '72', '73', '74', '75', '76', '81', '82', '91', '92', '93', '94', '95', '96']),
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

  // ── Prakiraan hujan di tiap kecamatan yang dilewati, pada tanggal berangkat ──
  const tanggal = route?.departureDate;
  const tanpaPrakiraan = tanggal ? alasanTanpaPrakiraan(tanggal) : null;
  const kunciHujan = tanggal && !tanpaPrakiraan && kecamatanRute.length > 0
    ? `${tanggal}|${kecamatanRute.map((kecamatan) => kecamatan.titik.join(',')).join(';')}`
    : '';
  const [prakiraan, setPrakiraan] = useState({ kunci: '', nilai: [], gagal: false });

  useEffect(() => {
    if (!kunciHujan) return undefined;
    let aktif = true;
    const [hari, titik] = kunciHujan.split('|');
    ambilHujan(titik.split(';').map((pasangan) => pasangan.split(',').map(Number)), hari)
      .then((nilai) => aktif && setPrakiraan({ kunci: kunciHujan, nilai, gagal: false }))
      .catch(() => aktif && setPrakiraan({ kunci: kunciHujan, nilai: [], gagal: true }));
    return () => { aktif = false; };
  }, [kunciHujan]);

  const hasilSiap = Boolean(kunciHujan) && prakiraan.kunci === kunciHujan;
  const hujanRute = hasilSiap
    ? kecamatanRute
      .map((kecamatan, index) => ({ ...kecamatan, mm: prakiraan.nilai[index] }))
      .filter((kecamatan) => Number.isFinite(kecamatan.mm))
      .sort((a, b) => b.mm - a.mm)
    : [];
  // "Papar, Kabupaten Kediri": nama kecamatan bisa sama di daerah lain
  const namaLengkap = (kecamatan) => [kecamatan.nama, wilayah.get(kecamatan.kode)].filter(Boolean).join(', ');
  const terderas = hujanRute[0];
  // Perlu diwaspadai: rawan tinggi sekaligus diperkirakan hujan sedang atau lebih deras
  const rawanDanHujan = hujanRute
    .filter((kecamatan) => kecamatan.data?.kelas === 'tinggi' && kecamatan.mm >= 20)
    .map((kecamatan) => ({ ...kecamatan, namaLengkap: namaLengkap(kecamatan) }));
  const hujan = Boolean(terderas && terderas.mm >= 20);
  const formatTanggal = (nilai) => new Date(`${nilai}T00:00`).toLocaleDateString(lokal, { dateStyle: 'long' });
  const namaBencana = jenis === 'longsor' ? t('tanah longsor', 'landslide') : t('banjir', 'flood');
  const namaPendek = jenis === 'longsor' ? t('longsor', 'landslide') : t('banjir', 'flood');

  let kalimatHujan = '';
  let waspada = null;
  let labelHujan = t('Prakiraan hujan', 'Rain forecast');
  if (tanpaPrakiraan?.jenis === 'belum') {
    kalimatHujan = t(
      `Prakiraan hujan untuk tanggal ini belum tersedia. Cek lagi mulai ${formatTanggal(tanpaPrakiraan.mulai)}.`,
      `No rain forecast for this date yet. Check again from ${formatTanggal(tanpaPrakiraan.mulai)}.`,
    );
    labelHujan = t('Belum ada prakiraan', 'No forecast yet');
  } else if (tanpaPrakiraan?.jenis === 'lewat') {
    kalimatHujan = t('Tanggal ini sudah lewat, sehingga prakiraan hujan tidak ditampilkan.', 'This date has passed, so no rain forecast is shown.');
    labelHujan = t('Sudah lewat', 'Date passed');
  } else if (hasilSiap && (prakiraan.gagal || !terderas)) {
    kalimatHujan = t('Prakiraan hujan sedang tidak bisa dimuat. Coba lagi sebentar.', 'The rain forecast cannot be loaded right now. Try again shortly.');
    labelHujan = t('Gagal dimuat', 'Failed to load');
  } else if (terderas) {
    labelHujan = namaHujan(kategoriHujan(terderas.mm), bahasa).replace(/^./, (huruf) => huruf.toUpperCase());
    kalimatHujan = terderas.mm < 0.5
      ? t('Tidak diperkirakan hujan di kecamatan yang dilewati.', 'No rain is expected in the districts along the route.')
      : t(
        `Hujan paling deras di rute: ${namaLengkap(terderas)}, ${Math.round(terderas.mm)} mm (${kategoriHujan(terderas.mm)}).`,
        `Heaviest rain on the route: ${namaLengkap(terderas)}, ${Math.round(terderas.mm)} mm (${namaHujan(kategoriHujan(terderas.mm), bahasa)}).`,
      );
    if (rawanDanHujan.length > 0) {
      const utama = rawanDanHujan[0];
      const lainnya = rawanDanHujan.length - 1;
      // Sudah ada peringatan: kalimat "paling deras" tidak ditampilkan supaya tidak ada dua nama yang membingungkan
      kalimatHujan = lainnya > 0
        ? t(`${lainnya} kecamatan lain juga perlu diwaspadai, lihat titik biru di peta.`, `${lainnya} other district(s) also need caution, see the blue dots on the map.`)
        : '';
      waspada = {
        judul: t(`Waspadai ${utama.namaLengkap}`, `Use caution in ${utama.namaLengkap}`),
        alasan: t(
          `Rawan ${namaBencana} tinggi, diperkirakan ${kategoriHujan(utama.mm)} (${Math.round(utama.mm)} mm).`,
          `High ${namaBencana} susceptibility, ${namaHujan(kategoriHujan(utama.mm), bahasa)} expected (${Math.round(utama.mm)} mm).`,
        ),
      };
    }
  } else if (tanggal) {
    kalimatHujan = t('Memuat prakiraan hujan...', 'Loading rain forecast...');
  }
  const jumlahTinggi = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'tinggi').length;
  const jumlahSedang = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'sedang').length;
  const rekomendasi = buatRekomendasi({
    jenis, hujan, jumlahTinggi, jumlahSedang, t,
  });
  const jumlahKelas = (kelas) => kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === kelas).length;
  // Sorotan: kecamatan berkerawanan tinggi dengan skor model paling besar
  const palingRawan = kecamatanRute
    .filter((kecamatan) => kecamatan.data?.kelas === 'tinggi')
    .sort((a, b) => b.data.skor - a.data.skor)
    .slice(0, 3);
  if (!route) {
    return (
      <main className="route-page route-empty">
        <h1>{t('Rute belum dipilih', 'No route selected')}</h1>
        <button type="button" onClick={() => navigate('/')}>{t('Kembali ke halaman depan', 'Back to home page')}</button>
      </main>
    );
  }

  return (
    <main className={`route-page${layarPenuh ? ' rute-penuh' : ''}${panelTampil ? '' : ' panel-sembunyi'}`}>
      <header className="route-page-header">
        <button type="button" className="route-back" onClick={() => navigate('/')}>❮ {t('Kembali', 'Back')}</button>
        <div>
          <p className="route-kicker">{t('Analisis perjalanan', 'Trip analysis')}</p>
          <h1>{route.origin.label.split(',')[0]} <span>→</span> {route.destination.label.split(',')[0]}</h1>
        </div>
        <div className="route-header-actions">
          <button
            type="button"
            className="route-edit-button"
            aria-expanded={sedangUbah}
            onClick={() => setSedangUbah((buka) => !buka)}
          >
            {t('Ubah perjalanan', 'Edit trip')}
          </button>
          <a href={routeGoogleUrl} target="_blank" rel="noreferrer" className="route-google-button">{t('Buka Google Maps ↗', 'Open Google Maps ↗')}</a>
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

      {/* HP: hasil dalam kalimat lengkap di bawah judul */}
      {kecamatanRute.length > 0 && (
        <div className="route-ringkas">
          <div className="route-risk-switch" role="group" aria-label={t('Pilih jenis bencana', 'Choose hazard type')}>
            <button type="button" className={jenis === 'banjir' ? 'active' : ''} onClick={() => setJenis('banjir')}>{t('Banjir', 'Flood')}</button>
            <button type="button" className={jenis === 'longsor' ? 'active' : ''} onClick={() => setJenis('longsor')}>{t('Longsor', 'Landslide')}</button>
          </div>
          <p>
            {bahasa === 'en' ? (
              jumlahTinggi + jumlahSedang > 0 ? (
                <>
                  This route passes{' '}
                  {jumlahTinggi > 0 && <b className="tinggi">{jumlahTinggi} district(s) with high {namaPendek} susceptibility</b>}
                  {jumlahTinggi > 0 && jumlahSedang > 0 && ' and '}
                  {jumlahSedang > 0 && (jumlahTinggi > 0
                    ? `${jumlahSedang} moderate`
                    : <b className="sedang">{jumlahSedang} district(s) with moderate {namaPendek} susceptibility</b>)}
                  .
                </>
              ) : `This route passes no district with high or moderate ${namaPendek} susceptibility.`
            ) : (
            jumlahTinggi + jumlahSedang > 0 ? (
              <>
                Rute ini melewati{' '}
                {jumlahTinggi > 0 && <b className="tinggi">{jumlahTinggi} kecamatan rawan {jenis === 'longsor' ? 'longsor' : 'banjir'} tinggi</b>}
                {jumlahTinggi > 0 && jumlahSedang > 0 && ' dan '}
                {jumlahSedang > 0 && (jumlahTinggi > 0
                  ? `${jumlahSedang} sedang`
                  : <b className="sedang">{jumlahSedang} kecamatan rawan {jenis === 'longsor' ? 'longsor' : 'banjir'} sedang</b>)}
                .
              </>
            ) : (
              `Rute ini tidak melewati kecamatan rawan ${jenis === 'longsor' ? 'longsor' : 'banjir'} tinggi atau sedang.`
            )
            )}
          </p>
          {(kalimatHujan || waspada) && (
            <p className="route-hujan-hp">
              {waspada && <><b className="route-waspada">{waspada.judul}</b> {waspada.alasan}<br /></>}
              <b>{t('Prakiraan hujan', 'Rain forecast,')} {formatTanggal(tanggal)}.</b> {kalimatHujan}
              <small>
                {t('Sumber', 'Source')}: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, {t('kategori hujan BMKG.', 'BMKG rain categories.')}
              </small>
            </p>
          )}
          <button
            type="button"
            className="route-ringkas-link"
            onClick={() => document.querySelector('.route-side')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {t('Lihat daftar kecamatan', 'See district list')}
          </button>
        </div>
      )}

      <section className="route-page-content">
        <div className="route-page-map">
          <div className="route-map-tools">
            {layarPenuh && (
              <button type="button" onClick={() => setPanelTampil((tampil) => !tampil)}>
                {panelTampil ? t('Sembunyikan panel', 'Hide panel') : t('Tampilkan panel', 'Show panel')}
              </button>
            )}
            <button type="button" onClick={() => { setLayarPenuh((penuh) => !penuh); setPanelTampil(true); }}>
              {layarPenuh ? t('✕ Keluar layar penuh', '✕ Exit full screen') : t('⛶ Layar penuh', '⛶ Full screen')}
            </button>
          </div>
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
            adaPanel={layarPenuh && panelTampil}
            layarPenuh={layarPenuh}
            titikWaspada={rawanDanHujan}
          />
        </div>

          <div className="route-panel route-recommendation route-tips">
            <h2>{t('Rekomendasi perjalanan', 'Travel recommendations')}</h2>
            <ul>
              {rekomendasi.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>

        <aside className="route-side">
        <div className="route-metrics">
          <div className="route-metric"><strong>{(route.distance / 1000).toLocaleString(lokal, { maximumFractionDigits: 1 })} km</strong><span>{t('jarak berkendara', 'driving distance')}</span></div>
          <div className="route-metric"><strong>± {Math.round(route.duration / 60)} {t('menit', 'min')}</strong><span>{t('perkiraan waktu', 'estimated time')}</span></div>
          {route.departureDate && (
            <div className="route-metric">
              <strong>{new Date(`${route.departureDate}T00:00`).toLocaleDateString(lokal, { dateStyle: 'medium' })}</strong>
              <span>{labelHujan}</span>
            </div>
          )}
        </div>

          {(kalimatHujan || waspada) && (
            <div className="route-panel route-hujan">
              <h2>{t('Prakiraan hujan', 'Rain forecast,')} {formatTanggal(tanggal)}</h2>
              {waspada && (
                <p>
                  <strong className="route-waspada">{waspada.judul}</strong>
                  {waspada.alasan}
                </p>
              )}
              {kalimatHujan && <p>{kalimatHujan}</p>}
              <small>
                {t('Sumber', 'Source')}: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, {t('kategori hujan BMKG.', 'BMKG rain categories.')}{' '}
                {t('Prakiraan dapat berubah, cek lagi menjelang berangkat.', 'Forecasts can change, so check again before leaving.')}
              </small>
            </div>
          )}

          <div className="route-panel">
            <div className="route-panel-head">
              <h2>{t('Rekap kerawanan jalur', 'Route susceptibility summary')}</h2>
              <div className="route-risk-switch" role="group" aria-label={t('Pilih jenis bencana', 'Choose hazard type')}>
                <button type="button" className={jenis === 'banjir' ? 'active' : ''} onClick={() => setJenis('banjir')}>{t('Banjir', 'Flood')}</button>
                <button type="button" className={jenis === 'longsor' ? 'active' : ''} onClick={() => setJenis('longsor')}>{t('Longsor', 'Landslide')}</button>
              </div>
            </div>
            <p className="route-asumsi">
              {t(
                'Rute dihitung untuk perjalanan mobil melalui jalan darat, termasuk penyeberangan feri jika ada. TERRA memakai rute utama dari data OpenStreetMap sehingga hasilnya dapat berbeda dari Google Maps. Kemacetan dan penutupan jalan tidak diperhitungkan.',
                'The route is calculated for car travel by road, including ferry crossings if any. TERRA uses the main route from OpenStreetMap data, so it may differ from Google Maps. Traffic and road closures are not considered.',
              )}
            </p>
            {!geoRute && !dataError && <p className="route-summary-note">{t('Memuat kecamatan yang dilewati rute...', 'Loading districts along the route...')}</p>}
            {dataError && <p className="route-sample-note" role="alert">{pesan(dataError, bahasa)}</p>}
            {geo && kecamatanRute.length === 0 && (
              <p className="route-summary-note">{t('Belum menemukan irisan jalur dengan batas kecamatan.', 'No district boundaries intersect this route yet.')}</p>
            )}
            {kecamatanRute.length > 0 && (
              <>
                <p className="route-summary-note">{t('Melewati', 'Passes')} {kecamatanRute.length} {t('kecamatan', 'districts')}</p>
                <div className="route-risk-counts">
                  {['tinggi', 'sedang', 'rendah'].map((kelas) => (
                    <div key={kelas} className={`route-risk-count route-risk-count-${kelas}`}>
                      <strong>{jumlahKelas(kelas)}</strong>
                      <span>{labelKelas(kelas, bahasa).toLowerCase()}</span>
                    </div>
                  ))}
                </div>
                <h3 className="route-subtitle">{t('Paling perlu diwaspadai', 'Needs the most caution')}</h3>
                {palingRawan.length === 0 && (
                  <p className="route-summary-note">{t('Tidak ada kecamatan berkerawanan tinggi di jalur ini.', 'No high-susceptibility districts on this route.')}</p>
                )}
                {palingRawan.map((kecamatan) => (
                  <div className="route-danger-item" key={kecamatan.kode}>
                    <strong>{[kecamatan.nama, wilayah.get(kecamatan.kode)].filter(Boolean).join(', ')}</strong>
                    <span>{kecamatan.data.faktor?.slice(0, 2).map((faktor) => namaFaktor(faktor.nama, bahasa)).join(', ') || t('Tidak ada faktor yang menonjol', 'No factor stands out')}</span>
                  </div>
                ))}
              </>
            )}
            {PAKAI_DATA_CONTOH[jenis] && <p className="route-sample-note">{t('Data kerawanan yang tampil masih data contoh.', 'The susceptibility data shown is sample data.')}</p>}
          </div>


        {kecamatanRute.length > 0 && (
          <div className={`route-panel route-detail${detailTerbuka ? '' : ' route-detail-tutup'}`}>
            <button
              type="button"
              className="route-detail-toggle"
              aria-expanded={detailTerbuka}
              onClick={(event) => {
                const panel = event.currentTarget.parentElement;
                setDetailTerbuka((buka) => !buka);
                // setelah daftar terbuka, geser panel supaya daftarnya langsung terlihat
                if (!detailTerbuka) requestAnimationFrame(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }));
              }}
            >
              <span>{detailTerbuka ? t('Sembunyikan detail', 'Hide details') : t(`Lihat detail ${kecamatanRute.length} kecamatan`, `See details of ${kecamatanRute.length} districts`)}</span>
              <span aria-hidden="true">{detailTerbuka ? '▲' : '▼'}</span>
            </button>
            {detailTerbuka && (
              <ol className="route-district-list">
                {kecamatanRute.map((kecamatan, index) => (
                  <li className="route-district-item" key={kecamatan.kode}>
                    <span>{index + 1}</span>
                    <div>
                      <strong>{kecamatan.nama}</strong>
                      <small className={`route-district-class route-district-class-${kecamatan.data?.kelas ?? 'kosong'}`}>
                        {kecamatan.data?.kelas
                          ? t(`Kerawanan ${kecamatan.data.kelas}`, `${labelKelas(kecamatan.data.kelas, bahasa)} susceptibility`)
                          : t('Kerawanan belum ada data', 'No susceptibility data')}
                      </small>
                      {jenis === 'longsor' && kecamatan.data?.faktor?.length === 0 && (
                        <small className="route-district-factors">{t('Tidak ada faktor yang menonjol', 'No factor stands out')}</small>
                      )}
                      {kecamatan.data?.faktor?.length > 0 && (
                        <small className="route-district-factors">
                          {kecamatan.data.faktor.slice(0, 2).map((faktor) => namaFaktor(faktor.nama, bahasa)).join(', ')}
                        </small>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
        </aside>
      </section>
    </main>
  );
}
