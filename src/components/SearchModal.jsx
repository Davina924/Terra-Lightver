import { useState } from 'react';
import './SearchModal.css';

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('id-ID');
}

export default function SearchModal({ onClose, onSelectionChange, currentSelection, locationsData, locationsLoadError }) {
  // Tab aktif menyesuaikan dengan apa yang sudah dipilih
  const [activeTab, setActiveTab] = useState(
    currentSelection.kabupaten ? 'kecamatan' : 
    currentSelection.provinsi ? 'kabupaten' : 'provinsi'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
  };

  const handleSelectProvinsi = (prov) => {
    handleTabChange('kabupaten'); // Otomatis geser tab
    // Langsung tembak data ke HomePage tanpa nutup modal
    onSelectionChange({ provinsi: prov, kabupaten: null, kecamatan: null });
  };

  const handleSelectKabupaten = (kab) => {
    handleTabChange('kecamatan');
    onSelectionChange({ provinsi: currentSelection.provinsi, kabupaten: kab, kecamatan: null });
  };

  const handleSelectKecamatan = (kec) => {
    onSelectionChange({ provinsi: currentSelection.provinsi, kabupaten: currentSelection.kabupaten, kecamatan: kec });
    onClose(); // Mentok di kecamatan? Baru kita tutup otomatis.
  };

  const kabList = currentSelection.provinsi ? currentSelection.provinsi.kabupaten : [];
  const kecList = currentSelection.kabupaten ? currentSelection.kabupaten.kecamatan : [];
  const activeList = activeTab === 'provinsi'
    ? locationsData
    : activeTab === 'kabupaten'
      ? kabList
      : kecList;
  const normalizedQuery = normalizeSearchText(searchQuery.trim());
  const filteredList = activeList.filter((location) => (
    normalizeSearchText(location.name).includes(normalizedQuery)
  ));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        <div className="modal-tabs">
          <button className={`tab-btn ${activeTab === 'provinsi' ? 'active' : ''}`} onClick={() => handleTabChange('provinsi')}>
            Provinsi {currentSelection.provinsi && '✓'}
          </button>
          <button className={`tab-btn ${activeTab === 'kabupaten' ? 'active' : ''}`} onClick={() => currentSelection.provinsi && handleTabChange('kabupaten')} disabled={!currentSelection.provinsi}>
            Kabupaten / Kota {currentSelection.kabupaten && '✓'}
          </button>
          <button className={`tab-btn ${activeTab === 'kecamatan' ? 'active' : ''}`} onClick={() => currentSelection.kabupaten && handleTabChange('kecamatan')} disabled={!currentSelection.kabupaten}>
            Kecamatan {currentSelection.kecamatan && '✓'}
          </button>
        </div>

        <div className="modal-search">
          <input
            type="search"
            placeholder={`Cari ${activeTab}...`}
            aria-label={`Cari ${activeTab}`}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="modal-list">
          {activeTab === 'provinsi' && filteredList.map((prov) => (
            <div key={prov.id} className="list-item" onClick={() => handleSelectProvinsi(prov)}>
              <div>
                <p className="item-name">{prov.name}</p>
                <p className="item-desc">{prov.kabupaten.length} Kabupaten/Kota</p>
              </div>
            </div>
          ))}

          {activeTab === 'kabupaten' && filteredList.map((kab) => (
            <div key={kab.id} className="list-item" onClick={() => handleSelectKabupaten(kab)}>
              <div>
                <p className="item-name">{kab.name}</p>
                <p className="item-desc">{currentSelection.provinsi.name}</p>
              </div>
            </div>
          ))}

          {activeTab === 'kecamatan' && filteredList.map((kec) => (
            <div key={kec.id} className="list-item" onClick={() => handleSelectKecamatan(kec)}>
              <div>
                <p className="item-name">{kec.name}</p>
                <p className="item-desc">{currentSelection.kabupaten.name}</p>
              </div>
            </div>
          ))}

          {activeTab === 'provinsi' && locationsData.length === 0 && (
            <p className="empty-msg">{locationsLoadError || 'Memuat data wilayah...'}</p>
          )}

          {activeTab === 'kabupaten' && kabList.length === 0 && <p className="empty-msg">Pilih provinsi terlebih dahulu.</p>}
          {activeTab === 'kecamatan' && kecList.length === 0 && <p className="empty-msg">Pilih kabupaten/kota terlebih dahulu.</p>}
          {activeList.length > 0 && filteredList.length === 0 && (
            <p className="empty-msg">Tidak ada {activeTab} yang cocok dengan pencarian.</p>
          )}
        </div>

        <div className="modal-footer">
          <span className="footer-hint">Pilih minimal provinsi untuk menganalisis kerawanan</span>
          <button className="btn-close-modal" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}