import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './DisasterDetailPage.css';
import RiskMap from '../components/RiskMap.jsx';
import {
  loadFloodEvents, loadLandslideEvents, loadLocations, loadKerawanan, loadGeoProvinsi,
  normalizeRegionName, kodeTanpaTitik,
} from '../data/loadDatasets.js';
import { PAKAI_DATA_CONTOH, WARNA_KELAS, LABEL_KELAS, TANGGAL_PEMBARUAN } from '../data/config.js';

// Rekomendasi mitigasi per jenis bencana & kelas kerawanan.
// Silakan disesuaikan setelah konsultasi dengan BPBD.
const MITIGASI = {
  banjir: {
    tinggi: [
      ['Siapkan Tas Siaga', 'Isi dengan dokumen penting, obat, senter, dan pakaian untuk 3 hari.'],
      ['Kenali Jalur Evakuasi', 'Ketahui lokasi pengungsian dan jalur tercepat menuju tempat yang lebih tinggi.'],
      ['Pantau Peringatan Dini', 'Ikuti informasi cuaca BMKG dan pengumuman BPBD saat musim hujan.'],
    ],
    sedang: [
      ['Pantau Ketinggian Air', 'Waspadai kenaikan muka air sungai atau saluran secara tiba-tiba.'],
      ['Bersihkan Saluran Air', 'Pastikan selokan dan gorong-gorong di sekitar rumah tidak tersumbat.'],
      ['Amankan Dokumen', 'Simpan dokumen penting di tempat tinggi atau wadah tahan air.'],
    ],
    rendah: [
      ['Tetap Waspada', 'Kerawanan rendah bukan berarti bebas banjir, terutama saat hujan ekstrem.'],
      ['Jaga Saluran Air', 'Tidak membuang sampah ke sungai dan selokan.'],
      ['Simpan Nomor Darurat', 'Catat nomor BPBD setempat dan layanan darurat 112.'],
    ],
  },
  longsor: {
    tinggi: [
      ['Kenali Gejala Rekahan', 'Waspadai retakan tanah baru, pohon miring, atau air lereng yang keruh.'],
      ['Hindari Bawah Lereng', 'Jangan berada di kaki lereng saat hujan deras berlangsung lama.'],
      ['Kenali Jalur Evakuasi', 'Ketahui lokasi aman yang jauh dari lereng dan aliran sungai.'],
    ],
    sedang: [
      ['Atur Aliran Air', 'Pastikan air hujan tidak meresap berlebihan ke lereng di sekitar rumah.'],
      ['Tanam Vegetasi Penahan', 'Tanaman berakar dalam membantu menahan tanah lereng.'],
      ['Pantau Saat Hujan', 'Perhatikan perubahan pada lereng setelah hujan lebat.'],
    ],
    rendah: [
      ['Tetap Waspada', 'Kerawanan rendah bukan berarti bebas longsor saat hujan ekstrem.'],
      ['Hindari Pemotongan Lereng', 'Konsultasikan dulu sebelum menggali atau memotong lereng.'],
      ['Simpan Nomor Darurat', 'Catat nomor BPBD setempat dan layanan darurat 112.'],
    ],
  },
};

const PALET = {
  longsor: { primary: '#7c3f1d', soft: '#f7efe9' },
  banjir: { primary: '#2563eb', soft: '#edf6ff' },
};

function cariNama(list, nama) {
  if (!nama) return null;
  // Nama persis didahulukan supaya "Kota Malang" tidak tertukar dengan "Kab. Malang"
  const persis = list?.find((item) => item.name === nama);
  if (persis) return persis;
  const target = normalizeRegionName(nama);
  return list?.find((item) => normalizeRegionName(item.name) === target) ?? null;
}

function formatLuas(km2) {
  if (!km2) return 'Belum tersedia';
  return `${km2.toLocaleString('id-ID', { maximumFractionDigits: km2 < 100 ? 2 : 0 })} km²`;
}

export default function DisasterDetailPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [disasterType, setDisasterType] = useState('longsor');
  const [locations, setLocations] = useState([]);
  const [floodEvents, setFloodEvents] = useState([]);
  const [isFloodDataLoaded, setIsFloodDataLoaded] = useState(false);
  const [floodDataError, setFloodDataError] = useState('');
  const [landslideEvents, setLandslideEvents] = useState(null);
  const [landslideDataError, setLandslideDataError] = useState('');
  const [kerawanan, setKerawanan] = useState({});   // { banjir: Map, longsor: Map }
  const [geo, setGeo] = useState(null);
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [layarHp, setLayarHp] = useState(() => window.matchMedia('(max-width: 640px)').matches);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 640px)');
    const ubah = () => setLayarHp(media.matches);
    media.addEventListener('change', ubah);
    return () => media.removeEventListener('change', ubah);
  }, []);
  const [panelTampil, setPanelTampil] = useState(true);

  // Mode peta layar penuh (desktop): kunci scroll dan keluar dengan tombol Esc
  useEffect(() => {
    if (!layarPenuh) return undefined;
    const tekan = (event) => { if (event.key === 'Escape') setLayarPenuh(false); };
    window.scrollTo(0, 0);
    document.body.classList.add('peta-penuh-aktif');
    window.addEventListener('keydown', tekan);
    return () => {
      document.body.classList.remove('peta-penuh-aktif');
      window.removeEventListener('keydown', tekan);
    };
  }, [layarPenuh]);

  // ── 1. Nama wilayah dari halaman sebelumnya ─────────────────────────
  const dataTarget = state?.dataTarget;
  const isJourneyMode = state?.mode === 'perjalanan';
  const isIndonesia = dataTarget?.scope === 'indonesia';
  const provName = isIndonesia ? 'Indonesia' : dataTarget?.provinsi?.name || state?.lokasi || 'Jawa Barat';
  const kabName = dataTarget?.kabupaten?.name || '';
  const kecName = dataTarget?.kecamatan?.name || '';

  // Cocokkan nama ke data wilayah lengkap (biar dapat daftar kecamatan + kode)
  const provObj = cariNama(locations, provName);
  const kabObj = cariNama(provObj?.kabupaten, kabName);
  const kecObj = cariNama(kabObj?.kecamatan, kecName);

  // Ganti wilayah langsung dari halaman ini lewat dropdown
  const gantiWilayah = (target) => navigate('/detail', { replace: true, state: { ...state, dataTarget: target } });
  const pilihProvinsi = (id) => {
    if (id === 'indonesia') return gantiWilayah({ scope: 'indonesia' });
    const provinsi = locations.find((item) => String(item.id) === id);
    return gantiWilayah({ provinsi, kabupaten: null, kecamatan: null });
  };
  const pilihKabupaten = (id) => gantiWilayah({
    provinsi: provObj,
    kabupaten: provObj.kabupaten.find((item) => String(item.id) === id) ?? null,
    kecamatan: null,
  });
  const pilihKecamatan = (id) => gantiWilayah({
    provinsi: provObj,
    kabupaten: kabObj,
    kecamatan: kabObj.kecamatan.find((item) => String(item.id) === id) ?? null,
  });

  const semuaKecProv = useMemo(
    () => (isIndonesia ? locations : provObj ? [provObj] : []).flatMap((prov) => (
      prov.kabupaten.flatMap((kabupaten) => kabupaten.kecamatan)
    )),
    [isIndonesia, locations, provObj],
  );
  const kecDalamCakupan = useMemo(() => {
    if (kecObj) return [kecObj];
    if (kabObj) return kabObj.kecamatan;
    return semuaKecProv;
  }, [kecObj, kabObj, semuaKecProv]);
  const kodeFokus = useMemo(
    () => new Set(kecDalamCakupan.map((k) => kodeTanpaTitik(k.kode))),
    [kecDalamCakupan],
  );
  const daftarKodeProv = useMemo(
    () => [...new Set(semuaKecProv.map((k) => kodeTanpaTitik(k.kode).slice(0, 2)).filter(Boolean))],
    [semuaKecProv],
  );

  // ── 2. Muat data ────────────────────────────────────────────────────
  useEffect(() => {
    let aktif = true;
    loadLocations().then((data) => aktif && setLocations(data)).catch(() => {});
    loadFloodEvents()
      .then((events) => aktif && setFloodEvents(events))
      .catch(() => aktif && setFloodDataError('Data banjir gagal dibaca.'))
      .finally(() => aktif && setIsFloodDataLoaded(true));
    loadLandslideEvents()
      .then((events) => aktif && setLandslideEvents(events))
      .catch(() => aktif && setLandslideDataError('Data longsor gagal dibaca.'));
    return () => { aktif = false; };
  }, []);

  useEffect(() => {
    let aktif = true;
    loadKerawanan(disasterType)
      .then((map) => aktif && setKerawanan((prev) => ({ ...prev, [disasterType]: map })))
      .catch(() => {});
    return () => { aktif = false; };
  }, [disasterType]);

  const kodeProvKey = daftarKodeProv.join(',');
  useEffect(() => {
    if (!kodeProvKey) return undefined;
    let aktif = true;
    loadGeoProvinsi(kodeProvKey.split(',')).then((fc) => aktif && setGeo(fc));
    return () => { aktif = false; };
  }, [kodeProvKey]);

  // ── 3. Hasil klasifikasi untuk wilayah terpilih ─────────────────────
  const isLongsor = disasterType === 'longsor';
  const disasterName = isLongsor ? 'Tanah Longsor' : 'Banjir';
  const palette = PALET[disasterType];
  const themeColor = palette.primary;
  const dataContoh = PAKAI_DATA_CONTOH[disasterType];
  const petaKerawanan = kerawanan[disasterType];

  const dataCakupan = isIndonesia
    ? [...(petaKerawanan?.values() ?? [])]
    : kecDalamCakupan
      .map((k) => petaKerawanan?.get(kodeTanpaTitik(k.kode)))
      .filter(Boolean);
  const jumlahPerKelas = { tinggi: 0, sedang: 0, rendah: 0 };
  dataCakupan.forEach((d) => { if (d.kelas in jumlahPerKelas) jumlahPerKelas[d.kelas] += 1; });

  // Kecamatan: kelasnya sendiri. Kabupaten/provinsi: kelas yang paling banyak.
  const kelasUtama = kecObj
    ? dataCakupan[0]?.kelas
    : dataCakupan.length
      ? Object.entries(jumlahPerKelas).sort((a, b) => b[1] - a[1])[0][0]
      : undefined;
  const warnaStatus = WARNA_KELAS[kelasUtama] ?? WARNA_KELAS.kosong;
  const labelStatus = kelasUtama ? LABEL_KELAS[kelasUtama] : 'Belum ada data';

  // Faktor dominan: kecamatan → dari datanya; wilayah lebih besar → faktor yang paling sering jadi nomor 1
  let faktorList = [];
  if (kecObj) {
    faktorList = dataCakupan[0]?.faktor ?? [];
  } else if (dataCakupan.length) {
    const hitung = new Map();
    dataCakupan.forEach((d) => {
      const nama = !isLongsor && d.faktor[0]?.kelompok ? d.faktor[0].kelompok : d.faktor[0]?.nama;
      if (nama) hitung.set(nama, (hitung.get(nama) ?? 0) + 1);
    });
    faktorList = [...hitung.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([nama, n]) => ({ nama, persen: Math.round((n / dataCakupan.length) * 100) }));
  }

  // ── 4. Info wilayah (dihitung dari data, bukan angka tetap) ─────────
  const luasKm2 = (geo?.features ?? [])
    .filter((f) => isIndonesia || kodeFokus.has(f.properties.kode_kec))
    .reduce((total, f) => total + (Number(f.properties.luas_km2) || 0), 0);

  let targetName = provName;
  let subtitleName = isIndonesia ? 'Seluruh wilayah Indonesia' : 'Indonesia';
  let subWilayah = isIndonesia
    ? ['Jumlah Kabupaten / Kota', `${locations.reduce((total, province) => total + province.kabupaten.length, 0)} Kab/Kota`]
    : ['Jumlah Kabupaten / Kota', provObj ? `${provObj.kabupaten.length} Kab/Kota` : '-'];
  if (kecName) {
    targetName = kecName;
    subtitleName = `${kabName}, ${provName}`;
    subWilayah = ['Kode Wilayah', kecObj?.kode || '-'];
  } else if (kabName) {
    targetName = kabName;
    subtitleName = provName;
    subWilayah = ['Jumlah Kecamatan', kabObj ? `${kabObj.kecamatan.length} Kecamatan` : '-'];
  }

  // ── 5. Histori kejadian, cara hitung banjir dan longsor sama (tahun tanpa kejadian tetap ditampilkan = 0) ──
  const matchingEvents = (isLongsor ? landslideEvents ?? [] : floodEvents).filter((event) => (
    event.kode
      ? isIndonesia || kodeFokus.has(event.kode)
      : (isIndonesia || normalizeRegionName(event.province) === normalizeRegionName(provName))
        && (!kabName || normalizeRegionName(event.district) === normalizeRegionName(kabName))
        && (!kecName || normalizeRegionName(event.subdistrict) === normalizeRegionName(kecName))
  ));
  const kejadianUnik = [...new Map(
    matchingEvents.map((event, i) => [event.idKejadian || `baris-${i}`, event]),
  ).values()];
  const eventYears = kejadianUnik.map((event) => event.year).filter(Boolean);
  const latestYear = eventYears.length ? Math.max(...eventYears) : null;
  const yearlyCounts = latestYear
    ? Array.from({ length: 5 }, (_, i) => latestYear - 4 + i).map((year) => ({
        year,
        count: eventYears.filter((y) => y === year).length,
      }))
    : [];
  const chartMaxCount = Math.max(...yearlyCounts.map(({ count }) => count), 1);
  const latestYearCount = latestYear ? eventYears.filter((y) => y === latestYear).length : 0;
  const historyError = isLongsor ? landslideDataError : floodDataError;
  const historyReady = isLongsor ? landslideEvents !== null : isFloodDataLoaded;
  const historyStatus = historyError ? 'Gagal memuat data' : 'Memuat data...';

  const mitigasi = MITIGASI[disasterType][kelasUtama ?? 'sedang'];

  return (
    <div className={`dashboard-container ${layarPenuh ? 'peta-penuh' : ''} ${panelTampil ? '' : 'panel-sembunyi'}`}>
      <div className="dashboard-subheader">
        <button className="btn-back" onClick={() => navigate('/')}>❮ Kembali</button>
        <div className="breadcrumbs">
          <span style={{ color: !kabName ? themeColor : 'inherit', fontWeight: !kabName ? 700 : 400 }}>{provName}</span>
          {kabName && (
            <> / <span style={{ color: !kecName ? themeColor : 'inherit', fontWeight: !kecName ? 700 : 400 }}>{kabName}</span></>
          )}
          {kecName && <> / <span style={{ color: themeColor, fontWeight: 700 }}>{kecName}</span></>}
        </div>
      </div>

      <div className="dashboard-grid">
        {/* KOLOM KIRI */}
        <div className="col-left">
          <div className="toggle-container">
            <button className={`toggle-btn ${!isLongsor ? 'active-banjir' : ''}`} onClick={() => setDisasterType('banjir')}>
              Banjir
            </button>
            <button className={`toggle-btn ${isLongsor ? 'active-longsor' : ''}`} onClick={() => setDisasterType('longsor')}>
              Tanah Longsor
            </button>
          </div>

          {/* Khusus layar ponsel: kelas terlihat tanpa scroll */}
          <div className="mobile-status" style={{ borderColor: warnaStatus }}>
            <span>{kecObj ? 'Kerawanan' : 'Kerawanan dominan'} {disasterName}</span>
            <strong
              className="score-badge"
              style={{ backgroundColor: warnaStatus, color: kelasUtama === 'sedang' ? '#3b2a00' : '#fff' }}
            >
              {labelStatus}
            </strong>
          </div>

          <div className="dropdown-group">
            <label className="dropdown-field">
              <span>Provinsi</span>
              <select
                className="dropdown-mock"
                aria-label="Provinsi"
                value={isIndonesia ? 'indonesia' : String(provObj?.id ?? '')}
                onChange={(event) => pilihProvinsi(event.target.value)}
                disabled={locations.length === 0}
              >
                <option value="indonesia">Seluruh Indonesia</option>
                {locations.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
              </select>
            </label>
            {!isIndonesia && provObj && (
              <label className="dropdown-field">
                <span>Kabupaten / Kota</span>
                <select
                  className="dropdown-mock"
                  aria-label="Kabupaten atau kota"
                  value={String(kabObj?.id ?? '')}
                  onChange={(event) => pilihKabupaten(event.target.value)}
                >
                  <option value="">{layarHp ? 'Semua' : 'Semua kabupaten/kota'}</option>
                  {provObj.kabupaten.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                </select>
              </label>
            )}
            {!isIndonesia && kabObj && (
              <label className="dropdown-field">
                <span>Kecamatan</span>
                <select
                  className="dropdown-mock"
                  aria-label="Kecamatan"
                  value={String(kecObj?.id ?? '')}
                  onChange={(event) => pilihKecamatan(event.target.value)}
                >
                  <option value="">{layarHp ? 'Semua' : 'Semua kecamatan'}</option>
                  {kabObj.kecamatan.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="history-section">
            <h3 className="section-title">Histori Kejadian {disasterName}</h3>
            <div className="history-stats">
              <div>
                <p className="stat-label">TOTAL KEJADIAN</p>
                {historyError || !historyReady ? (
                  <p className="stat-value">{historyStatus}</p>
                ) : (
                  <div className="stat-reading">
                    <span className="stat-value stat-number" style={{ color: themeColor }}>{kejadianUnik.length.toLocaleString('id-ID')}</span>
                    <span className="stat-unit">Kejadian</span>
                  </div>
                )}
              </div>
              <div>
                <p className="stat-label">TAHUN TERBARU ({latestYear || '-'})</p>
                {historyError || !historyReady ? (
                  <p className="stat-value">{historyStatus}</p>
                ) : latestYear ? (
                  <div className="stat-reading">
                    <span className="stat-value stat-number" style={{ color: themeColor }}>{latestYearCount}</span>
                    <span className="stat-unit">Kali</span>
                  </div>
                ) : (
                  <p className="stat-value">Tidak ada catatan</p>
                )}
              </div>
            </div>
            {historyError ? (
              <div className="annual-chart-state" role="alert">{historyError}</div>
            ) : !historyReady ? (
              <div className="annual-chart-state" role="status">Memuat histori kejadian...</div>
            ) : yearlyCounts.length === 0 ? (
              <div className="annual-chart-state">Belum ada catatan kejadian pada data BNPB 2019 sampai 2025 untuk wilayah ini. Bukan berarti tidak pernah terjadi.</div>
            ) : (
              <div className="annual-chart-wrap">
                <svg
                  className="annual-chart"
                  viewBox="0 0 320 156"
                  role="img"
                  aria-label={`Jumlah kejadian ${disasterName.toLowerCase()} per tahun untuk ${targetName}, lima tahun hingga ${latestYear}`}
                  style={{ color: themeColor }}
                >
                  <title>{`Jumlah kejadian ${disasterName.toLowerCase()} per tahun`}</title>
                  <desc>{yearlyCounts.map(({ year, count }) => `${year}: ${count} kejadian`).join('. ')}.</desc>
                  {[24, 68, 112].map((y) => (
                    <line key={y} className="annual-chart-grid" x1="30" x2="310" y1={y} y2={y} />
                  ))}
                  {yearlyCounts.map(({ year, count }, index) => {
                    const step = 280 / yearlyCounts.length;
                    const barWidth = Math.min(34, step * 0.54);
                    const barHeight = count === 0 ? 0 : Math.max(3, (count / chartMaxCount) * 84);
                    const x = 30 + step * index + (step - barWidth) / 2;
                    const y = 112 - barHeight;
                    return (
                      <g key={year}>
                        <rect className="annual-chart-bar" x={x} y={y} width={barWidth} height={barHeight} rx="4">
                          <title>{`${year}: ${count} kejadian`}</title>
                        </rect>
                        <text className="annual-chart-count" x={x + barWidth / 2} y={y - 7} textAnchor="middle">{count}</text>
                        <text className="annual-chart-year" x={x + barWidth / 2} y="136" textAnchor="middle">{year}</text>
                      </g>
                    );
                  })}
                </svg>
                <p className="annual-chart-caption">5 tahun hingga {latestYear}</p>
                <p className="annual-chart-caption">Berdasarkan catatan BNPB, <span className="caption-lanjut">bisa saja belum lengkap.</span></p>
              </div>
            )}
          </div>
        </div>

        {/* KOLOM TENGAH */}
        <div className="col-center">
          <div className="map-card">
            <div className="map-tools">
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
              jenis={disasterType}
              geo={geo}
              kerawanan={petaKerawanan}
              kodeFokus={kodeFokus}
              kodeTerpilih={kecObj ? kodeTanpaTitik(kecObj.kode) : null}
              dataContoh={dataContoh}
              showRoutePlanner={isJourneyMode}
              adaPanel={layarPenuh && panelTampil}
              layarPenuh={layarPenuh}
            >
              <div className="map-overlay-info">
                <h3>Fokus Wilayah {targetName.replace(/(Kec\. |Kab\. )/g, '')}</h3>
                <p>{subtitleName}</p>
                <div className="risk-badge" style={{ color: warnaStatus }}>
                  Kerawanan {disasterName}: <strong>{labelStatus}</strong>
                </div>
              </div>
            </RiskMap>
          </div>

          {/* RINGKASAN WILAYAH: rata di bawah peta */}
          <div className="col-right summary-strip">
          <div className="summary-result">
          <div className="result-header">
            <h3 className="section-title">Hasil Klasifikasi Kerawanan</h3>
            <span style={{ color: themeColor, fontWeight: 600, fontSize: '14px' }}>{disasterName}</span>
          </div>

          <div className="classification-card" style={{ borderColor: warnaStatus }}>
            {dataContoh && <span className="sample-tag">Data contoh</span>}
            <h2>{targetName}</h2>
            <p>{subtitleName}</p>
            <div className="classification-score">
              <span>{kecObj ? 'Kerawanan' : 'Kerawanan dominan'}</span>
              <div
                className="score-badge"
                style={{ backgroundColor: warnaStatus, color: kelasUtama === 'sedang' ? '#3b2a00' : '#fff' }}
              >
                {labelStatus}
              </div>
            </div>
            {!kecObj && dataCakupan.length > 0 && (
              <div className="class-breakdown">
                {['tinggi', 'sedang', 'rendah'].map((kelas) => (
                  <div key={kelas} className="class-breakdown-row">
                    <span className="legend-swatch" style={{ background: WARNA_KELAS[kelas] }} />
                    <span>{LABEL_KELAS[kelas]}</span>
                    <strong>{jumlahPerKelas[kelas]} kecamatan</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          </div>

          <div className="region-stats">
            <div className="stat-row"><span>Luas Wilayah</span> <strong>{formatLuas(luasKm2)}</strong></div>
            <div className="stat-row"><span>{subWilayah[0]}</span> <strong>{subWilayah[1]}</strong></div>
            <div className="stat-row"><span>Data Diperbarui</span> <strong>{TANGGAL_PEMBARUAN[disasterType] ?? 'Belum dicantumkan'}</strong></div>
          </div>

          <div className="factors-section">
            <h3 className="section-title">Faktor yang Memengaruhi</h3>
            {kecObj && !dataContoh && faktorList.length > 0 && (
              <p className="factors-note">Persentase menunjukkan besarnya pengaruh tiap faktor terhadap hasil klasifikasi kecamatan ini (analisis SHAP).</p>
            )}
            {!kecObj && faktorList.length > 0 && (
              <p className="factors-note">Persentase kecamatan yang faktor utamanya sama.</p>
            )}
            {faktorList.length === 0 && (
              <p className="factors-note">
                {isLongsor && dataCakupan.length > 0
                  ? 'Tidak ada faktor yang menonjol di wilayah ini.'
                  : 'Belum ada data faktor untuk wilayah ini.'}
              </p>
            )}
            {faktorList.map((f) => (
              <div className="factor-item" key={f.nama}>
                <div className="factor-label">
                  <span>{f.nama}</span>
                  <strong>{f.persen}%</strong>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${f.persen}%`, backgroundColor: themeColor }} />
                </div>
              </div>
            ))}
          </div>
          </div>

          <div className="mitigation-card" style={{ backgroundColor: palette.soft }}>
            <h3 className="section-title">Yang Perlu Dilakukan: {disasterName}</h3>
            <div className="mitigation-grid">
              {mitigasi.map(([judul, isi], i) => (
                <div className="mitigation-item" key={judul}>
                  <div className="mitigation-number" style={{ color: themeColor }}>{i + 1}</div>
                  <div>
                    <h4>{judul}</h4>
                    <p>{isi}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="emergency-line">Keadaan darurat? Hubungi <strong>112</strong> atau BPBD setempat.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
