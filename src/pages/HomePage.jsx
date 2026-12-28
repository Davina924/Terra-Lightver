import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';
import SearchModal from '../components/SearchModal.jsx'; 
import LocationAutocomplete from '../components/LocationAutocomplete.jsx';
import { loadLocations } from '../data/loadDatasets.js';
import { cariKoordinat, ambilRute } from '../data/routing.js';
import { batasPrakiraan } from '../data/weather.js';
import { useBahasa } from '../data/bahasa.js';
import { pesan } from '../data/terjemahan.js';

export default function HomePage() {
  const navigate = useNavigate();
  const { bahasa, t } = useBahasa();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [locationsData, setLocationsData] = useState([]);
  const [locationsLoadError, setLocationsLoadError] = useState('');
  const [selection, setSelection] = useState({ provinsi: null, kabupaten: null, kecamatan: null });
  const [searchQuery, setSearchQuery] = useState('');
  const [checkMode, setCheckMode] = useState('wilayah');
  const [routeOrigin, setRouteOrigin] = useState('');
  const [routeDestination, setRouteDestination] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [departureDate, setDepartureDate] = useState('');
  const [routeError, setRouteError] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    loadLocations()
      .then((locations) => {
        if (isMounted) setLocationsData(locations);
      })
      .catch(() => {
        if (isMounted) setLocationsLoadError('Data wilayah gagal dibaca.');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isModalOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (event.target instanceof Element && !event.target.closest('.input-box, .modal-content')) {
        setIsModalOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, [isModalOpen]);

  const handleSelectionChange = (newSelection) => setSelection(newSelection);
  const handleQuickSelect = (prov) => navigate('/detail', {
    state: { dataTarget: { provinsi: { name: prov }, kabupaten: null, kecamatan: null } },
  });
  const handleQuickSelectIndonesia = () => navigate('/detail', {
    state: { dataTarget: { scope: 'indonesia' } },
  });
  
  const clearAll = (e) => {
    e.stopPropagation();
    setSelection({ provinsi: null, kabupaten: null, kecamatan: null });
    setSearchQuery('');
    setIsModalOpen(false);
  };

  const isReadyToSubmit = selection.provinsi !== null || selection.scope === 'indonesia';
  const displayLocation = selection.scope === 'indonesia'
    ? t('Seluruh Indonesia', 'All of Indonesia')
    : selection.kecamatan?.name
    || selection.kabupaten?.name
    || selection.provinsi?.name
    || '';

  const handleRouteSubmit = async (event) => {
    event.preventDefault();
    if (!routeOrigin.trim() || !routeDestination.trim()) {
      setRouteError('Isi lokasi asal dan tujuan terlebih dahulu.');
      return;
    }
    if (!departureDate) {
      setRouteError('Isi tanggal keberangkatan terlebih dahulu.');
      return;
    }
    setRouteLoading(true);
    setRouteError('');
    try {
      const [origin, destination] = await Promise.all([
        selectedOrigin || cariKoordinat(routeOrigin),
        selectedDestination || cariKoordinat(routeDestination),
      ]);
      const route = await ambilRute(origin, destination);
      navigate('/route', {
        state: {
          route: {
            ...route,
            origin,
            destination,
            departureDate,
          },
        },
      });
    } catch (error) {
      setRouteError(error.message || 'Rute gagal dicari.');
    } finally {
      setRouteLoading(false);
    }
  };

  const isRouteReady = Boolean(
    routeOrigin.trim()
    && routeDestination.trim()
    && departureDate,
  );

  return (
    <div className="home-container">
      <div className="home-map-bg" aria-hidden="true" />
      <div className="home-overlay">
        <div className="home-hero">
          <h1 className="hero-title">{t('Bagaimana tingkat kerawanan banjir dan tanah longsor di wilayahmu?', 'How susceptible is your area to floods and landslides?')}</h1>
          <p className="hero-subtitle">{t('Cek kerawanan wilayah atau rute perjalananmu.', 'Check the susceptibility of an area or your travel route.')}</p>
        </div>

        <div className="check-mode-card">
          <p className="check-mode-label">{t('MAU CEK APA HARI INI?', 'WHAT WOULD YOU LIKE TO CHECK?')}</p>
          <div className="check-mode-options" role="tablist" aria-label={t('Pilih jenis pengecekan', 'Choose what to check')}>
            <button
              type="button"
              role="tab"
              aria-selected={checkMode === 'wilayah'}
              className={`check-mode-option ${checkMode === 'wilayah' ? 'active' : ''}`}
              onClick={() => setCheckMode('wilayah')}
            >
              <span className="check-mode-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M12 21s7-6.1 7-12A7 7 0 0 0 5 9c0 5.9 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.4" />
                </svg>
              </span>
              <span>
                <strong>{t('Cek Wilayah', 'Check an Area')}</strong>
                <small>{t('Lihat kerawanan satu kecamatan, kabupaten, atau provinsi.', 'See a district, regency, or province.')}</small>
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={checkMode === 'perjalanan'}
              className={`check-mode-option ${checkMode === 'perjalanan' ? 'active' : ''}`}
              onClick={() => setCheckMode('perjalanan')}
            >
              <span className="check-mode-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M5 19 19 5M9 5h10v10" />
                </svg>
              </span>
              <span>
                <strong>{t('Cek Perjalanan', 'Check a Trip')}</strong>
                <small>{t('Analisis kecamatan yang dilewati dari asal ke tujuan.', 'Review the districts you pass through.')}</small>
              </span>
            </button>
          </div>
        </div>

        {checkMode === 'wilayah' ? (
        <div className="search-card" style={{ position: 'relative' }}>
          <label className="search-label">{t('PILIH LOKASI WILAYAH', 'CHOOSE AN AREA')}</label>

          <div className="input-box" onClick={() => setIsModalOpen(true)} style={{ cursor: 'pointer' }}>
            <input
              type="text" 
              placeholder={t('Ketik nama wilayah', 'Type an area name')}
              className="location-input"
              value={isModalOpen ? searchQuery : displayLocation}
              onFocus={() => {
                setSearchQuery('');
                setIsModalOpen(true);
              }}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setIsModalOpen(true);
              }}
              aria-label={t('Cari provinsi atau kabupaten/kota', 'Search province or regency/city')}
            />

            {(displayLocation || searchQuery) && (
              <button type="button" className="btn-clear-input" onClick={clearAll} aria-label={t('Hapus lokasi', 'Clear location')}>
                ✕
              </button>
            )}
          </div>

          {isModalOpen && (
            <SearchModal 
              onClose={() => setIsModalOpen(false)}
              onSelectionChange={handleSelectionChange}
              currentSelection={selection}
              locationsData={locationsData}
              locationsLoadError={locationsLoadError}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
            />
          )}

          <button 
            className={`btn-submit ${isReadyToSubmit ? 'active-emerald' : 'disabled'}`}
            disabled={!isReadyToSubmit}
            onClick={() => navigate('/detail', { state: { dataTarget: selection } })}
          >
            {isReadyToSubmit
              ? t(`Analisis Kerawanan ${displayLocation} ➔`, `Analyze ${displayLocation} ➔`)
              : t('Pilih wilayah untuk melanjutkan', 'Choose an area to continue')}
          </button>
        </div>
        ) : (
          <div className="search-card journey-start-card">
            <form onSubmit={handleRouteSubmit}>
              <p className="search-label">{t('PILIH RUTE PERJALANAN', 'CHOOSE YOUR ROUTE')}</p>
              <div className="journey-fields">
                <LocationAutocomplete
                  label={t('Berangkat dari', 'From')}
                  value={routeOrigin}
                  onChange={setRouteOrigin}
                  onSelect={setSelectedOrigin}
                  placeholder={t('Contoh: Stasiun Bandung', 'Example: Stasiun Bandung')}
                />
                <LocationAutocomplete
                  label={t('Menuju', 'To')}
                  value={routeDestination}
                  onChange={setRouteDestination}
                  onSelect={setSelectedDestination}
                  placeholder={t('Contoh: Kawah Putih', 'Example: Kawah Putih')}
                />
              </div>
              <div className="journey-schedule-fields">
                <label className="journey-schedule-field">
                  <span>{t('Tanggal keberangkatan', 'Departure date')}</span>
                  <input
                    type="date"
                    value={departureDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(event) => setDepartureDate(event.target.value)}
                    required
                  />
                </label>
                <p className="journey-hint">
                  {departureDate && departureDate > batasPrakiraan()
                    ? t('Prakiraan hujan untuk tanggal ini belum tersedia. Rute dan kerawanan tetap bisa dicek.', 'No rain forecast for this date yet. You can still check the route and susceptibility.')
                    : t(
                        `Prakiraan hujan tersedia sampai ${new Date(`${batasPrakiraan()}T00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' })} (16 hari ke depan).`,
                        `Rain forecasts are available until ${new Date(`${batasPrakiraan()}T00:00`).toLocaleDateString('en-GB', { dateStyle: 'long' })} (16 days ahead).`,
                      )}
                </p>
              </div>
              {routeError && <p className="journey-error" role="alert">{pesan(routeError, bahasa)}</p>}
              <button
                className={`btn-submit ${isRouteReady ? 'active-emerald' : 'disabled'}`}
                type="submit"
                disabled={routeLoading || !isRouteReady}
              >
                {routeLoading ? t('Mencari rute...', 'Finding route...') : t('Cek rute dan kerawanan ➔', 'Check route and susceptibility ➔')}
              </button>
              <p className="journey-note">{t('Rute mobil melalui jalan darat dan feri, berdasarkan data OpenStreetMap. Kemacetan dan penutupan jalan tidak diperhitungkan.', 'Car route by road and ferry, based on OpenStreetMap data. Traffic and road closures are not considered.')}</p>
            </form>
          </div>
        )}

        {checkMode === 'wilayah' && <div className="quick-select-section">
          <p className="quick-select-title">{t('Pilihan cepat', 'Quick picks')}</p>
          <div className="quick-buttons">
            <button className="btn-quick" onClick={handleQuickSelectIndonesia}>{t('Seluruh Indonesia', 'All of Indonesia')}</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Sumatera Utara")}>Sumatera Utara</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Barat")}>Jawa Barat</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Tengah")}>Jawa Tengah</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Timur")}>Jawa Timur</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Banten")}>Banten</button>
          </div>
        </div>}

      </div>
    </div>
  );
}