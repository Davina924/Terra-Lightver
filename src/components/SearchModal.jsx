import { useState } from 'react';
import './SearchModal.css';

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('id-ID')
    .replace(/^(?:provinsi|kabupaten|kab\.?|kota administrasi|kota adm\.?|kota)\s*/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export default function SearchModal({
  onClose,
  onSelectionChange,
  currentSelection,
  locationsData,
  locationsLoadError,
  searchQuery,
  onSearchQueryChange,
}) {
  const [activeTab, setActiveTab] = useState(
    currentSelection.kabupaten ? 'kecamatan' : 
    currentSelection.provinsi ? 'kabupaten' : 'provinsi'
  );
  const [scopeQuery, setScopeQuery] = useState('');

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setScopeQuery('');
  };

  const handleSelectProvinsi = (prov) => {
    setScopeQuery('');
    onSelectionChange({ provinsi: prov, kabupaten: null, kecamatan: null });
    setActiveTab('kabupaten');
  };

  const handleSelectKabupaten = (kab, provinsi = currentSelection.provinsi) => {
    setScopeQuery('');
    onSelectionChange({ provinsi, kabupaten: kab, kecamatan: null });
    setActiveTab('kecamatan');
  };

  const handleSelectKecamatan = (kec, kabupaten = currentSelection.kabupaten, provinsi = currentSelection.provinsi) => {
    onSelectionChange({ provinsi, kabupaten, kecamatan: kec });
    onClose();
  };

  const kabList = currentSelection.provinsi ? currentSelection.provinsi.kabupaten : [];
  const kecList = currentSelection.kabupaten ? currentSelection.kabupaten.kecamatan : [];
  const activeList = activeTab === 'provinsi'
    ? locationsData
    : activeTab === 'kabupaten'
      ? kabList
      : kecList;
  const normalizedQuery = normalizeSearchText(searchQuery.trim());
  const normalizedScopeQuery = normalizeSearchText(scopeQuery.trim());
  const matchingProvinces = normalizedQuery
    ? locationsData.filter((province) => normalizeSearchText(province.name).includes(normalizedQuery))
    : [];
  const matchesIndonesia = normalizedQuery
    && normalizeSearchText('Indonesia').includes(normalizedQuery)
    && !matchingProvinces.length;
  const matchingDistricts = normalizedQuery && matchingProvinces.length === 0
    ? locationsData.flatMap((province) => province.kabupaten
      .filter((district) => normalizeSearchText(district.name).includes(normalizedQuery))
      .map((district) => ({ district, province })))
    : [];
  const matchingSubdistricts = normalizedQuery && matchingProvinces.length === 0 && matchingDistricts.length === 0
    ? locationsData.flatMap((province) => province.kabupaten.flatMap((district) => district.kecamatan
      .filter((subdistrict) => normalizeSearchText(subdistrict.name).includes(normalizedQuery))
      .map((subdistrict) => ({ subdistrict, district, province }))))
    : [];
  const filteredList = activeList.filter((location) => (
    !normalizedScopeQuery || normalizeSearchText(location.name).includes(normalizedScopeQuery)
  ));

  return (
    <div className="modal-overlay">
      <div className="modal-content">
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
            placeholder={`Cari ${activeTab === 'kabupaten' ? 'kabupaten/kota' : activeTab} di daftar ini...`}
            aria-label={`Cari ${activeTab} dalam daftar`}
            value={scopeQuery}
            onChange={(event) => setScopeQuery(event.target.value)}
          />
        </div>

        <div className="modal-list">
          {matchesIndonesia && (
            <button
              type="button"
              className="list-item"
              onClick={() => {
                onSelectionChange({ scope: 'indonesia', provinsi: null, kabupaten: null, kecamatan: null });
                onSearchQueryChange('');
                onClose();
              }}
            >
              <span>
                <span className="item-name">Seluruh Indonesia</span>
                <span className="item-desc">{locationsData.length} provinsi · Cakupan nasional</span>
              </span>
            </button>
          )}

          {normalizedQuery && matchingProvinces.map((prov) => (
            <button
              key={prov.id}
              type="button"
              className="list-item"
              onClick={() => {
                onSearchQueryChange('');
                onSelectionChange({ provinsi: prov, kabupaten: null, kecamatan: null });
                onClose();
              }}
            >
              <span>
                <span className="item-name">{prov.name}</span>
                <span className="item-desc">{prov.kabupaten.length} Kabupaten/Kota · Provinsi</span>
              </span>
            </button>
          ))}

          {normalizedQuery && matchingProvinces.length === 0 && matchingDistricts.map(({ district, province }) => (
            <button
              key={district.id}
              type="button"
              className="list-item"
              onClick={() => {
                onSearchQueryChange('');
                onSelectionChange({ provinsi: province, kabupaten: district, kecamatan: null });
                onClose();
              }}
            >
              <span>
                <span className="item-name">{district.name}</span>
                <span className="item-desc">{province.name} · Kabupaten/Kota</span>
              </span>
            </button>
          ))}

          {normalizedQuery && matchingProvinces.length === 0 && matchingDistricts.length === 0 && matchingSubdistricts.map(({ subdistrict, district, province }) => (
            <button
              key={subdistrict.id}
              type="button"
              className="list-item"
              onClick={() => {
                onSearchQueryChange('');
                onSelectionChange({ provinsi: province, kabupaten: district, kecamatan: subdistrict });
                onClose();
              }}
            >
              <span>
                <span className="item-name">{subdistrict.name}</span>
                <span className="item-desc">{district.name} · {province.name} · Kecamatan</span>
              </span>
            </button>
          ))}

          {!normalizedQuery && activeTab === 'provinsi' && filteredList.map((prov) => (
            <button key={prov.id} type="button" className="list-item" onClick={() => handleSelectProvinsi(prov)}>
              <span>
                <span className="item-name">{prov.name}</span>
                <span className="item-desc">{prov.kabupaten.length} Kabupaten/Kota</span>
              </span>
            </button>
          ))}

          {!normalizedQuery && activeTab === 'kabupaten' && filteredList.map((kab) => (
            <button key={kab.id} type="button" className="list-item" onClick={() => handleSelectKabupaten(kab)}>
              <span>
                <span className="item-name">{kab.name}</span>
                <span className="item-desc">{currentSelection.provinsi.name}</span>
              </span>
            </button>
          ))}

          {!normalizedQuery && activeTab === 'kecamatan' && filteredList.map((kec) => (
            <button key={kec.id} type="button" className="list-item" onClick={() => handleSelectKecamatan(kec)}>
              <span>
                <span className="item-name">{kec.name}</span>
                <span className="item-desc">{currentSelection.kabupaten.name}</span>
              </span>
            </button>
          ))}

          {locationsData.length === 0 && (
            <p className="empty-msg">{locationsLoadError || 'Memuat data wilayah...'}</p>
          )}

          {!normalizedQuery && !normalizedScopeQuery && activeTab === 'kabupaten' && kabList.length === 0 && <p className="empty-msg">Pilih provinsi terlebih dahulu.</p>}
          {!normalizedQuery && !normalizedScopeQuery && activeTab === 'kecamatan' && kecList.length === 0 && <p className="empty-msg">Pilih kabupaten/kota terlebih dahulu.</p>}
          {normalizedQuery && locationsData.length > 0 && matchingProvinces.length === 0 && (matchingDistricts.length > 0 || matchingSubdistricts.length > 0) && (
            <p className="search-fallback-msg">
              {matchingDistricts.length > 0
                ? 'Klik hasil untuk memilih kabupaten/kota beserta provinsinya.'
                : 'Klik hasil untuk memilih kecamatan beserta kabupaten/kota dan provinsinya.'}
            </p>
          )}
          {normalizedQuery && locationsData.length > 0 && matchingProvinces.length === 0 && matchingDistricts.length === 0 && matchingSubdistricts.length === 0 && (
            <p className="empty-msg">Provinsi, kabupaten/kota, atau kecamatan tidak ditemukan.</p>
          )}
          {!normalizedQuery && normalizedScopeQuery && filteredList.length === 0 && (
            <p className="empty-msg">Tidak ada {activeTab} yang cocok di daftar ini.</p>
          )}
        </div>

        <div className="modal-footer">
          <span className="footer-hint">Pilih berurutan: provinsi, kabupaten/kota, lalu kecamatan.</span>
          <button type="button" className="btn-close-modal" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}