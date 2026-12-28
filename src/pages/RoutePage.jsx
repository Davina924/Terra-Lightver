import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import RiskMap from '../components/RiskMap.jsx';
import EditPerjalanan from '../components/EditPerjalanan.jsx';
import { loadKerawanan, loadGeoProvinsi, loadLocations, kodeTanpaTitik } from '../data/loadDatasets.js';
import { PAKAI_DATA_CONTOH } from '../data/config.js';
import { cariKecamatanRute } from '../data/routeDistricts.js';
import { alasanTanpaPrakiraan, ambilHujan, kategoriHujan } from '../data/weather.js';
import './RoutePage.css';

function buatRekomendasi({ jenis, hujan, jumlahTinggi, jumlahSedang }) {
  const tips = [];
  if (hujan && jumlahTinggi > 0) {
    tips.push('Pertimbangkan untuk berangkat pagi hari dan hindari perjalanan malam hari saat hujan di wilayah dengan kerawanan tinggi.');
  }
  if (jenis === 'longsor' && jumlahTinggi + jumlahSedang > 0) {
    tips.push('Waspadai retakan tanah, pohon miring, atau material jatuh di tebing sepanjang jalan. Jangan berhenti di bawah lereng curam.');
  }
  if (jenis === 'banjir' && jumlahTinggi + jumlahSedang > 0) {
    tips.push('Jangan menerobos genangan yang kedalamannya tidak diketahui. Siapkan rute alternatif bila jalan utama tergenang.');
  }
  if (hujan || jumlahTinggi > 0) {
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
  const formatTanggal = (nilai) => new Date(`${nilai}T00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' });
  const namaBencana = jenis === 'longsor' ? 'tanah longsor' : 'banjir';

  let kalimatHujan = '';
  let waspada = null;
  let labelHujan = 'Prakiraan hujan';
  if (tanpaPrakiraan?.jenis === 'belum') {
    kalimatHujan = `Prakiraan hujan untuk tanggal ini belum tersedia. Cek lagi mulai ${formatTanggal(tanpaPrakiraan.mulai)}.`;
    labelHujan = 'Belum ada prakiraan';
  } else if (tanpaPrakiraan?.jenis === 'lewat') {
    kalimatHujan = 'Tanggal ini sudah lewat, sehingga prakiraan hujan tidak ditampilkan.';
    labelHujan = 'Sudah lewat';
  } else if (hasilSiap && (prakiraan.gagal || !terderas)) {
    kalimatHujan = 'Prakiraan hujan sedang tidak bisa dimuat. Coba lagi sebentar.';
    labelHujan = 'Gagal dimuat';
  } else if (terderas) {
    labelHujan = kategoriHujan(terderas.mm).replace(/^./, (huruf) => huruf.toUpperCase());
    kalimatHujan = terderas.mm < 0.5
      ? 'Tidak diperkirakan hujan di kecamatan yang dilewati.'
      : `Hujan paling deras di rute: ${namaLengkap(terderas)}, ${Math.round(terderas.mm)} mm (${kategoriHujan(terderas.mm)}).`;
    if (rawanDanHujan.length > 0) {
      const utama = rawanDanHujan[0];
      const lainnya = rawanDanHujan.length - 1;
      // Sudah ada peringatan: kalimat "paling deras" tidak ditampilkan supaya tidak ada dua nama yang membingungkan
      kalimatHujan = lainnya > 0 ? `${lainnya} kecamatan lain juga perlu diwaspadai, lihat titik biru di peta.` : '';
      waspada = {
        judul: `Waspadai ${utama.namaLengkap}`,
        alasan: `Rawan ${namaBencana} tinggi, diperkirakan ${kategoriHujan(utama.mm)} (${Math.round(utama.mm)} mm).`,
      };
    }
  } else if (tanggal) {
    kalimatHujan = 'Memuat prakiraan hujan...';
  }
  const jumlahTinggi = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'tinggi').length;
  const jumlahSedang = kecamatanRute.filter((kecamatan) => kecamatan.data?.kelas === 'sedang').length;
  const rekomendasi = buatRekomendasi({
    jenis, hujan, jumlahTinggi, jumlahSedang,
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
        <h1>Rute belum dipilih</h1>
        <button type="button" onClick={() => navigate('/')}>Kembali ke halaman depan</button>
      </main>
    );
  }

  return (
    <main className={`route-page${layarPenuh ? ' rute-penuh' : ''}${panelTampil ? '' : ' panel-sembunyi'}`}>
      <header className="route-page-header">
        <button type="button" className="route-back" onClick={() => navigate('/')}>❮ Kembali</button>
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

      {/* HP: hasil dalam kalimat lengkap di bawah judul */}
      {kecamatanRute.length > 0 && (
        <div className="route-ringkas">
          <div className="route-risk-switch" role="group" aria-label="Pilih jenis bencana">
            <button type="button" className={jenis === 'banjir' ? 'active' : ''} onClick={() => setJenis('banjir')}>Banjir</button>
            <button type="button" className={jenis === 'longsor' ? 'active' : ''} onClick={() => setJenis('longsor')}>Longsor</button>
          </div>
          <p>
            {jumlahTinggi + jumlahSedang > 0 ? (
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
            )}
          </p>
          {(kalimatHujan || waspada) && (
            <p className="route-hujan-hp">
              {waspada && <><b className="route-waspada">{waspada.judul}</b> {waspada.alasan}<br /></>}
              <b>Prakiraan hujan {formatTanggal(tanggal)}.</b> {kalimatHujan}
              <small>
                Sumber: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, kategori hujan BMKG.
              </small>
            </p>
          )}
          <button
            type="button"
            className="route-ringkas-link"
            onClick={() => document.querySelector('.route-side')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Lihat daftar kecamatan
          </button>
        </div>
      )}

      <section className="route-page-content">
        <div className="route-page-map">
          <div className="route-map-tools">
            {layarPenuh && (
              <button type="button" onClick={() => setPanelTampil((tampil) => !tampil)}>
                {panelTampil ? 'Sembunyikan panel' : 'Tampilkan panel'}
              </button>
            )}
            <button type="button" onClick={() => { setLayarPenuh((penuh) => !penuh); setPanelTampil(true); }}>
              {layarPenuh ? '✕ Keluar layar penuh' : '⛶ Layar penuh'}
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
            <h2>Rekomendasi perjalanan</h2>
            <ul>
              {rekomendasi.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>

        <aside className="route-side">
        <div className="route-metrics">
          <div className="route-metric"><strong>{(route.distance / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km</strong><span>jarak berkendara</span></div>
          <div className="route-metric"><strong>± {Math.round(route.duration / 60)} menit</strong><span>perkiraan waktu</span></div>
          {route.departureDate && (
            <div className="route-metric">
              <strong>{new Date(`${route.departureDate}T00:00`).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</strong>
              <span>{labelHujan}</span>
            </div>
          )}
        </div>

          {(kalimatHujan || waspada) && (
            <div className="route-panel route-hujan">
              <h2>Prakiraan hujan {formatTanggal(tanggal)}</h2>
              {waspada && (
                <p>
                  <strong className="route-waspada">{waspada.judul}</strong>
                  {waspada.alasan}
                </p>
              )}
              {kalimatHujan && <p>{kalimatHujan}</p>}
              <small>
                Sumber: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, kategori hujan BMKG.
                Prakiraan dapat berubah, cek lagi menjelang berangkat.
              </small>
            </div>
          )}

          <div className="route-panel">
            <div className="route-panel-head">
              <h2>Rekap kerawanan jalur</h2>
              <div className="route-risk-switch" role="group" aria-label="Pilih jenis bencana">
                <button type="button" className={jenis === 'banjir' ? 'active' : ''} onClick={() => setJenis('banjir')}>Banjir</button>
                <button type="button" className={jenis === 'longsor' ? 'active' : ''} onClick={() => setJenis('longsor')}>Longsor</button>
              </div>
            </div>
            <p className="route-asumsi">
              Rute dihitung untuk perjalanan mobil melalui jalan darat, termasuk penyeberangan feri jika ada.
              TERRA memakai rute utama dari data OpenStreetMap sehingga hasilnya dapat berbeda dari Google Maps.
              Kemacetan dan penutupan jalan tidak diperhitungkan.
            </p>
            {!geoRute && !dataError && <p className="route-summary-note">Memuat kecamatan yang dilewati rute...</p>}
            {dataError && <p className="route-sample-note" role="alert">{dataError}</p>}
            {geo && kecamatanRute.length === 0 && (
              <p className="route-summary-note">Belum menemukan irisan jalur dengan batas kecamatan.</p>
            )}
            {kecamatanRute.length > 0 && (
              <>
                <p className="route-summary-note">Melewati {kecamatanRute.length} kecamatan</p>
                <div className="route-risk-counts">
                  {['tinggi', 'sedang', 'rendah'].map((kelas) => (
                    <div key={kelas} className={`route-risk-count route-risk-count-${kelas}`}>
                      <strong>{jumlahKelas(kelas)}</strong>
                      <span>{kelas}</span>
                    </div>
                  ))}
                </div>
                <h3 className="route-subtitle">Paling perlu diwaspadai</h3>
                {palingRawan.length === 0 && (
                  <p className="route-summary-note">Tidak ada kecamatan berkerawanan tinggi di jalur ini.</p>
                )}
                {palingRawan.map((kecamatan) => (
                  <div className="route-danger-item" key={kecamatan.kode}>
                    <strong>{[kecamatan.nama, wilayah.get(kecamatan.kode)].filter(Boolean).join(', ')}</strong>
                    <span>{kecamatan.data.faktor?.slice(0, 2).map((faktor) => faktor.nama).join(', ') || 'Tidak ada faktor yang menonjol'}</span>
                  </div>
                ))}
              </>
            )}
            {PAKAI_DATA_CONTOH[jenis] && <p className="route-sample-note">Data kerawanan yang tampil masih data contoh.</p>}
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
              <span>{detailTerbuka ? 'Sembunyikan detail' : `Lihat detail ${kecamatanRute.length} kecamatan`}</span>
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
                        Kerawanan {kecamatan.data?.kelas ?? 'belum ada data'}
                      </small>
                      {jenis === 'longsor' && kecamatan.data?.faktor?.length === 0 && (
                        <small className="route-district-factors">Tidak ada faktor yang menonjol</small>
                      )}
                      {kecamatan.data?.faktor?.length > 0 && (
                        <small className="route-district-factors">
                          {kecamatan.data.faktor.slice(0, 2).map((faktor) => faktor.nama).join(', ')}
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
