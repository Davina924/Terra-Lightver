import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './DisasterDetailPage.css';
import { loadFloodEvents, normalizeRegionName } from '../data/loadDatasets.js';

export default function DisasterDetailPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [floodEvents, setFloodEvents] = useState([]);
  const [isFloodDataLoaded, setIsFloodDataLoaded] = useState(false);
  const [floodDataError, setFloodDataError] = useState('');

  useEffect(() => {
    let isMounted = true;

    loadFloodEvents()
      .then((events) => {
        if (isMounted) setFloodEvents(events);
      })
      .catch(() => {
        if (isMounted) setFloodDataError('Data banjir gagal dibaca.');
      })
      .finally(() => {
        if (isMounted) setIsFloodDataLoaded(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);
  
  // 1. TANGKAP DATA DARI HALAMAN SEBELUMNYA
  const dataTarget = state?.dataTarget;
  const dataCepat = state?.lokasi; 

  const provName = dataTarget?.provinsi?.name || (dataCepat ? dataCepat : 'Jawa Barat');
  const kabName = dataTarget?.kabupaten?.name || '';
  const kecName = dataTarget?.kecamatan?.name || '';
  const matchingFloodEvents = floodEvents.filter((event) => (
    normalizeRegionName(event.province) === normalizeRegionName(provName)
    && (!kabName || normalizeRegionName(event.district) === normalizeRegionName(kabName))
    && (!kecName || normalizeRegionName(event.subdistrict) === normalizeRegionName(kecName))
  ));
  const yearlyFloodCounts = Array.from(
    matchingFloodEvents.reduce((counts, event) => {
      if (event.year) counts.set(event.year, (counts.get(event.year) ?? 0) + 1);
      return counts;
    }, new Map()),
    ([year, count]) => ({ year, count }),
  ).sort((a, b) => a.year - b.year).slice(-5);
  const chartMaxCount = Math.max(...yearlyFloodCounts.map(({ count }) => count), 1);
  const floodYears = matchingFloodEvents.map((event) => event.year).filter(Boolean);
  const latestFloodYear = floodYears.length ? Math.max(...floodYears) : null;
  const latestYearFloodCount = latestFloodYear
    ? matchingFloodEvents.filter((event) => event.year === latestFloodYear).length
    : 0;
  const floodCountLabel = floodDataError
    ? 'Gagal memuat data'
    : isFloodDataLoaded
      ? `${matchingFloodEvents.length} kejadian`
      : 'Memuat data...';

  // 2. LOGIKA PENENTU LEVEL WILAYAH
  let targetName = provName;
  let subtitleName = 'Indonesia';
  let luasArea = '35.377 km²'; 
  let subWilayahTitle = 'Kabupaten / Kota';
  let subWilayahValue = '27 Kab/Kota'; 

  if (kecName) {
    targetName = kecName;
    subtitleName = `${kabName}, ${provName}`;
    luasArea = '155.62 km²';
    subWilayahTitle = 'Jumlah Desa / Kelurahan';
    subWilayahValue = '7 Desa';
  } else if (kabName) {
    targetName = kabName;
    subtitleName = provName;
    luasArea = '3.099 km²';
    subWilayahTitle = 'Jumlah Kecamatan';
    subWilayahValue = '31 Kecamatan';
  }

  // 3. STATE BENCANA
  const [disasterType, setDisasterType] = useState('longsor');
  const isLongsor = disasterType === 'longsor';
  const palette = isLongsor
    ? {
        primary: '#7c3f1d',
        secondary: '#b45309',
        soft: '#f7efe9',
        card: '#fffaf6',
        low: '#b45309',
        medium: '#c76d1b',
        high: '#7c3f1d',
        mute: '#8d6a52',
      }
    : {
        primary: '#2563eb',
        secondary: '#0ea5e9',
        soft: '#edf6ff',
        card: '#f8fbff',
        low: '#2563eb',
        medium: '#0ea5e9',
        high: '#1d4ed8',
        mute: '#5b728c',
      };

  const themeColor = palette.primary;
  const themeBg = palette.soft;
  const disasterName = isLongsor ? 'Tanah Longsor' : 'Banjir';

  let statusKerawanan = 'RENDAH';
  let iconStatus = isLongsor ? '⚠️' : '📊';
  let warnaStatus = palette.low;

  if (isLongsor) {
    if (kecName) {
      statusKerawanan = 'TINGGI';
      iconStatus = '⛰️';
      warnaStatus = palette.high;
    } else if (kabName) {
      statusKerawanan = 'SEDANG';
      iconStatus = '⚠️';
      warnaStatus = palette.medium;
    }
  } else if (kecName) {
    statusKerawanan = 'TINGGI';
    iconStatus = '⚠️';
    warnaStatus = palette.high;
  } else if (kabName) {
    statusKerawanan = 'SEDANG';
    iconStatus = '📈';
    warnaStatus = palette.medium;
  }

  return (
    <div className="dashboard-container">
      {/* Sub-Header Navigasi */}
      <div className="dashboard-subheader">
        <button className="btn-back" onClick={() => navigate('/')}>
          ❮ Kembali
        </button>
        <div className="breadcrumbs">
          <span style={{ color: !kabName ? themeColor : 'inherit', fontWeight: !kabName ? 700 : 400 }}>{provName}</span>
          {kabName && (
            <> / <span style={{ color: !kecName ? themeColor : 'inherit', fontWeight: !kecName ? 700 : 400 }}>{kabName}</span></>
          )}
          {kecName && (
            <> / <span style={{ color: themeColor, fontWeight: 700 }}>{kecName}</span></>
          )}
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* KOLOM KIRI */}
        <div className="col-left">
          <div className="toggle-container">
            <button 
              className={`toggle-btn ${!isLongsor ? 'active-banjir' : ''}`}
              onClick={() => setDisasterType('banjir')}
            >
            Banjir
            </button>
            <button 
              className={`toggle-btn ${isLongsor ? 'active-longsor' : ''}`}
              onClick={() => setDisasterType('longsor')}
            >
            Tanah Longsor
            </button>
          </div>

          <div className="dropdown-group">
            <div className="dropdown-mock">{provName} <span>▼</span></div>
            {kabName && <div className="dropdown-mock">{kabName} <span>▼</span></div>}
            {kecName && <div className="dropdown-mock">{kecName} <span>▼</span></div>}
          </div>

          <div className="history-section">
            <h3 className="section-title">Histori Kejadian {disasterName}</h3>
            <div className="history-stats">
              <div>
                <p className="stat-label">TOTAL KEJADIAN</p>
                <p className="stat-value">
                  {isLongsor ? 'Belum tersedia' : floodCountLabel}
                </p>
              </div>
              <div>
                <p className="stat-label">TAHUN TERBARU ({latestFloodYear || '-'})</p>
                <p className="stat-value" style={{ color: themeColor }}>
                  {isLongsor
                    ? 'Belum tersedia'
                    : isFloodDataLoaded && !floodDataError
                      ? latestFloodYear ? `${latestYearFloodCount} Kali` : 'Tidak ada catatan'
                      : floodCountLabel}
                </p>
              </div>
            </div>
            {isLongsor ? (
              <div className="annual-chart-state">Data historis tanah longsor belum tersedia.</div>
            ) : floodDataError ? (
              <div className="annual-chart-state" role="alert">{floodDataError}</div>
            ) : !isFloodDataLoaded ? (
              <div className="annual-chart-state" role="status">Memuat histori kejadian...</div>
            ) : yearlyFloodCounts.length === 0 ? (
              <div className="annual-chart-state">Belum ada catatan kejadian untuk wilayah ini.</div>
            ) : (
              <div className="annual-chart-wrap">
                <svg
                  className="annual-chart"
                  viewBox="0 0 320 156"
                  role="img"
                  aria-label={`Jumlah kejadian banjir per tahun untuk ${targetName}, menampilkan hingga lima tahun terbaru yang tercatat`}
                  style={{ color: themeColor }}
                >
                  <title>Jumlah kejadian banjir per tahun</title>
                  <desc>
                    {yearlyFloodCounts.map(({ year, count }) => `${year}: ${count} kejadian`).join('. ')}.
                  </desc>
                  {[24, 68, 112].map((y) => (
                    <line key={y} className="annual-chart-grid" x1="30" x2="310" y1={y} y2={y} />
                  ))}
                  {yearlyFloodCounts.map(({ year, count }, index) => {
                    const step = 280 / yearlyFloodCounts.length;
                    const barWidth = Math.min(34, step * 0.54);
                    const barHeight = Math.max(3, (count / chartMaxCount) * 84);
                    const x = 30 + step * index + (step - barWidth) / 2;
                    const y = 112 - barHeight;

                    return (
                      <g key={year}>
                        <rect className="annual-chart-bar" x={x} y={y} width={barWidth} height={barHeight} rx="4">
                          <title>{`${year}: ${count} kejadian`}</title>
                        </rect>
                        <text className="annual-chart-count" x={x + barWidth / 2} y={y - 7} textAnchor="middle">
                          {count}
                        </text>
                        <text className="annual-chart-year" x={x + barWidth / 2} y="136" textAnchor="middle">
                          {year}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="annual-chart-caption">5 tahun terakhir yang tercatat</p>
              </div>
            )}
          </div>
        </div>

        {/* KOLOM TENGAH */}
        <div className="col-center">
          <div className="map-card">
            <div className="map-image-mock" style={{ backgroundColor: themeBg }}>
              <div className="map-overlay-info">
                <h3>Fokus Wilayah {targetName.replace(/(Kec\. |Kab\. )/g, '')}</h3>
                <p>{subtitleName}</p>
                <div className="risk-badge" style={{ color: warnaStatus }}>
                  {isLongsor
                    ? <>Kerawanan {disasterName}: <strong>{statusKerawanan}</strong></>
                    : <>Kejadian banjir tercatat: <strong>{floodCountLabel}</strong></>}
                </div>
              </div>
            </div>
          </div>

          <div className="mitigation-card" style={{ backgroundColor: themeBg }}>
            <h3 className="section-title">Mitigasi & Rekomendasi — {disasterName}</h3>
            <div className="mitigation-grid">
              <div className="mitigation-item">
                <div className="mitigation-number" style={{ color: themeColor }}>1</div>
                <div>
                  <h4>{isLongsor ? 'Kenali Gejala Rekahan' : 'Pantau Ketinggian Air'}</h4>
                  <p>{isLongsor ? 'Waspadai adanya retakan tanah baru atau air lereng keruh.' : 'Waspadai kenaikan muka air sungai secara tiba-tiba.'}</p>
                </div>
              </div>
              <div className="mitigation-item">
                <div className="mitigation-number" style={{ color: themeColor }}>2</div>
                <div>
                  <h4>{isLongsor ? 'Hindari Bawah Lereng' : 'Amankan Dokumen'}</h4>
                  <p>{isLongsor ? 'Jangan mendirikan pemukiman di area rentan runtuhan.' : 'Simpan dokumen penting di tempat tinggi atau tahan air.'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN */}
        <div className="col-right">
          <div className="result-header">
            <h3 className="section-title">Hasil Klasifikasi Kerawanan</h3>
            <span style={{ color: themeColor, fontWeight: 600, fontSize: '14px' }}>{disasterName}</span>
          </div>

          <div className="classification-card" style={{ borderColor: warnaStatus }}>
            <h2>{targetName}</h2>
            <p>{subtitleName}</p>
            <div className="classification-score">
              <span>{isLongsor ? 'KERAWANAN' : 'KEJADIAN BANJIR'}</span>
              {/* Ini bagian Badge yang berubah sesuai status */}
              <div className="score-badge" style={{ backgroundColor: warnaStatus }}>
                {isLongsor ? `${iconStatus} ${statusKerawanan}` : floodCountLabel}
              </div>
            </div>
          </div>

          <div className="region-stats">
            <div className="stat-row"><span>Luas Wilayah</span> <strong>{luasArea}</strong></div>
            <div className="stat-row"><span>{subWilayahTitle}</span> <strong>{subWilayahValue}</strong></div>
            <div className="stat-row"><span>Elevasi Rata-rata</span> <strong>1.200 - 2.400 mdpl</strong></div>
          </div>

          <div className="factors-section">
            <h3 className="section-title">Faktor Penyebab Utama</h3>
            {!isLongsor && (
              <p style={{ color: '#6b7280', fontSize: '14px' }}>
                File XLSX berisi catatan kejadian, bukan data faktor atau skor kerawanan.
              </p>
            )}
            {isLongsor && <div className="factor-item">
              <div className="factor-label">
                <span>Kemiringan Lereng Curam</span>
                <strong>46.2%</strong>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: '46.2%', backgroundColor: themeColor }}></div>
              </div>
            </div>}
            {isLongsor && <div className="factor-item">
              <div className="factor-label">
                <span>Saturasi Tanah Jenuh Air</span>
                <strong>28.5%</strong>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: '28.5%', backgroundColor: themeColor }}></div>
              </div>
            </div>}
          </div>
        </div>

      </div>
    </div>
  );
}