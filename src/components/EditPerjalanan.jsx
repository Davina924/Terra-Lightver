import { useState } from 'react';
import LocationAutocomplete from './LocationAutocomplete.jsx';
import { cariKoordinat, ambilRute } from '../data/routing.js';

// Form ubah perjalanan langsung di halaman hasil rute
export default function EditPerjalanan({ route, onSimpan, onBatal }) {
  const [asal, setAsal] = useState(route.origin.label);
  const [tujuan, setTujuan] = useState(route.destination.label);
  const [titikAsal, setTitikAsal] = useState(route.origin);
  const [titikTujuan, setTitikTujuan] = useState(route.destination);
  const [tanggal, setTanggal] = useState(route.departureDate ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const simpan = async (event) => {
    event.preventDefault();
    if (!asal.trim() || !tujuan.trim() || !tanggal) {
      setError('Isi asal, tujuan, dan tanggal keberangkatan terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [origin, destination] = await Promise.all([
        titikAsal || cariKoordinat(asal),
        titikTujuan || cariKoordinat(tujuan),
      ]);
      const ruteBaru = await ambilRute(origin, destination);
      onSimpan({ ...ruteBaru, origin, destination, departureDate: tanggal });
    } catch (gagal) {
      setError(gagal.message || 'Rute gagal dicari.');
      setLoading(false);
    }
  };

  return (
    <form className="route-edit" onSubmit={simpan} aria-label="Ubah perjalanan">
      <div className="route-edit-fields">
        <LocationAutocomplete
          label="Berangkat dari"
          value={asal}
          onChange={setAsal}
          onSelect={setTitikAsal}
          placeholder="Contoh: Stasiun Bandung"
          sudahDipilih
        />
        <LocationAutocomplete
          label="Menuju"
          value={tujuan}
          onChange={setTujuan}
          onSelect={setTitikTujuan}
          placeholder="Contoh: Kawah Putih"
          sudahDipilih
        />
        <label className="route-edit-date">
          <span>Tanggal keberangkatan</span>
          <input type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required />
        </label>
      </div>
      {error && <p className="route-edit-error" role="alert">{error}</p>}
      <div className="route-edit-actions">
        <button type="button" className="route-edit-cancel" onClick={onBatal} disabled={loading}>Batal</button>
        <button type="submit" className="route-edit-save" disabled={loading}>
          {loading ? 'Mencari rute...' : 'Perbarui rute'}
        </button>
      </div>
    </form>
  );
}
