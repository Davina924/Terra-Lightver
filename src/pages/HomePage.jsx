import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';
import SearchModal from '../components/SearchModal.jsx'; 
import { loadLocations } from '../data/loadDatasets.js';
import indonesiaMapUrl from '../assets/indonesia-map.svg';

export default function HomePage() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [locationsData, setLocationsData] = useState([]);
  const [locationsLoadError, setLocationsLoadError] = useState('');
  const [selection, setSelection] = useState({ provinsi: null, kabupaten: null, kecamatan: null });
  const [searchQuery, setSearchQuery] = useState('');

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

        <div className="quick-select-section">
          <p className="quick-select-title">Pilihan cepat</p>
          <div className="quick-buttons">
            <button className="btn-quick" onClick={handleQuickSelectIndonesia}>Seluruh Indonesia</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Sumatera Utara")}>Sumatera Utara</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Barat")}>Jawa Barat</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Tengah")}>Jawa Tengah</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Jawa Timur")}>Jawa Timur</button>
            <button className="btn-quick" onClick={() => handleQuickSelect("Banten")}>Banten</button>
          </div>
        </div>

      </div>
    </div>
  );
}