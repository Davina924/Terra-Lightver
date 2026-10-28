import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';
import SearchModal from '../components/SearchModal.jsx'; 
import { loadLocations } from '../data/loadDatasets.js';
import indonesiaMapUrl from '../assets/indonesia-map.svg';
import { cariLokasi, cariKoordinat, ambilRute } from '../data/routing.js';

function LocationAutocomplete({ label, value, onChange, onSelect, placeholder }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  // Label yang baru dipilih tidak perlu dicari ulang (kalau dicari, dropdown muncul lagi)
  const labelTerpilih = useRef(null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3 || value === labelTerpilih.current) return undefined;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        setSuggestions(await cariLokasi(query));
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [value]);

  const visibleSuggestions = open && value.trim().length >= 3 ? suggestions : [];

  const pilih = (suggestion) => {
    labelTerpilih.current = suggestion.label;
    onChange(suggestion.label);
    onSelect(suggestion);
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <label className="journey-location-field">
      <span>{label}</span>
      <input
        value={value}
        onChange={(event) => {
          labelTerpilih.current = null;
          onChange(event.target.value);
          onSelect(null);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          // Tetap terbuka kalau fokus pindah ke item suggestion (navigasi Tab)
          if (!event.currentTarget.parentElement.contains(event.relatedTarget)) setOpen(false);
        }}
        placeholder={placeholder}
        autoComplete="off"
      />
      {open && (loading || visibleSuggestions.length > 0) && (
        <div className="location-suggestions" role="listbox">
          {loading && <p className="location-suggestions-state">Mencari lokasi...</p>}
          {!loading && visibleSuggestions.map((suggestion) => (
            <button
              type="button"
              key={`${suggestion.lat}-${suggestion.lon}-${suggestion.label}`}
              // onMouseDown + preventDefault: terpicu sebelum input blur, jadi cukup 1x klik
              onMouseDown={(event) => {
                event.preventDefault();
                pilih(suggestion);
              }}
              onClick={(event) => {
                // Fallback untuk keyboard (Enter/Spasi) yang tidak memicu mousedown
                if (event.detail === 0) pilih(suggestion);
              }}
            >
              <strong>{suggestion.label.split(',')[0]}</strong>
              <small>{suggestion.label}</small>
            </button>
          ))}
        </div>
      )}
    </label>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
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
  const [departureTime, setDepartureTime] = useState('');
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
    ? 'Seluruh Indonesia'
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
    if (!departureDate || !departureTime) {
      setRouteError('Isi tanggal dan jam keberangkatan terlebih dahulu.');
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
            departureTime,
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
    && departureDate
    && departureTime,
  );

  return (
    <div className="home-container">
      <div className="home-overlay">
        <div className="home-hero">
          <div className="hero-copy">
            <div className="hero-badge"><span className="badge-dot"></span> BANJIR · TANAH LONGSOR</div>
            <h1 className="hero-title">Kenali Kerawanan Bencana <span>Wilayahmu</span></h1>
            <p className="hero-subtitle">Pilih wilayah untuk melihat tingkat kerawanan banjir dan tanah longsor berdasarkan analisis geospasial nasional.</p>

            <div className="hero-highlights" aria-label="Ringkasan fitur utama">
              <span className="highlight-pill">Data per wilayah</span>
              <span className="highlight-pill">Analisis cepat</span>
              <span className="highlight-pill">Mitigasi jelas</span>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="indonesia-map-art">
              <img className="indonesia-map-image" src={indonesiaMapUrl} alt="" />
            </div>
          </div>
        </div>

        <div className="check-mode-card">
          <p className="check-mode-label">MAU CEK APA HARI INI?</p>
          <div className="check-mode-options" role="tablist" aria-label="Pilih jenis pengecekan">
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
                <strong>Cek Wilayah</strong>
                <small>Lihat kerawanan satu kecamatan, kabupaten, atau provinsi.</small>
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
                <strong>Cek Perjalanan</strong>
                <small>Analisis kecamatan yang dilewati dari asal ke tujuan.</small>
              </span>
            </button>
          </div>
        </div>

        {checkMode === 'wilayah' ? (
        <div className="search-card" style={{ position: 'relative' }}>
          <label className="search-label">PILIH LOKASI WILAYAH</label>

          <div className="input-box" onClick={() => setIsModalOpen(true)} style={{ cursor: 'pointer' }}>
            <input
              type="text" 
              placeholder="Cari provinsi, kabupaten/kota, atau kecamatan..."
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
              aria-label="Cari provinsi atau kabupaten/kota"
            />

            {(displayLocation || searchQuery) && (
              <button type="button" className="btn-clear-input" onClick={clearAll} aria-label="Hapus lokasi">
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
            {isReadyToSubmit ? `Analisis Kerawanan ${displayLocation} ➔` : 'Pilih minimal satu wilayah untuk melanjutkan'}
          </button>
        </div>
        ) : (
          <div className="journey-start-card">
            <form onSubmit={handleRouteSubmit}>
              <p className="search-label">CEK KERAWANAN SEPANJANG PERJALANAN</p>
              <h2>Masukkan asal dan tujuan perjalanan.</h2>
              <p>Gunakan nama tempat, alamat, atau lokasi yang mudah dikenali agar titik rute lebih spesifik.</p>
              <div className="journey-fields">
                <LocationAutocomplete
                  label="Berangkat dari"
                  value={routeOrigin}
                  onChange={setRouteOrigin}
                  onSelect={setSelectedOrigin}
                  placeholder="Contoh: Stasiun Bandung"
                />
                <LocationAutocomplete
                  label="Menuju"
                  value={routeDestination}
                  onChange={setRouteDestination}
                  onSelect={setSelectedDestination}
                  placeholder="Contoh: Kawah Putih"
                />
              </div>
              <div className="journey-schedule-fields">
                <label className="journey-schedule-field">
                  <span>Tanggal keberangkatan</span>
                  <input
                    type="date"
                    value={departureDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(event) => setDepartureDate(event.target.value)}
                    required
                  />
                </label>
                <label className="journey-schedule-field">
                  <span>Jam keberangkatan</span>
                  <input
                    type="time"
                    value={departureTime}
                    onChange={(event) => setDepartureTime(event.target.value)}
                    required
                  />
                </label>
              </div>
              {routeError && <p className="journey-error" role="alert">{routeError}</p>}
              <button
                className={`btn-submit ${isRouteReady ? 'active-emerald' : 'disabled'}`}
                type="submit"
                disabled={routeLoading || !isRouteReady}
              >
                {routeLoading ? 'Mencari rute...' : 'Cek rute dan kerawanan ➔'}
              </button>
            </form>
          </div>
        )}

        {checkMode === 'wilayah' && <div className="quick-select-section">
          <p className="quick-select-title">Pilihan cepat</p>
          <div className="quick-buttons">
            <button className="btn-quick" onClick={handleQuickSelectIndonesia}>Seluruh Indonesia</button>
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