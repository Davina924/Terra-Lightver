import { useState } from 'react';
import LocationAutocomplete from './LocationAutocomplete.jsx';
import { cariKoordinat, ambilRute } from '../data/routing.js';
import { useBahasa } from '../data/bahasa.js';
import { pesan } from '../data/terjemahan.js';

// Form ubah perjalanan langsung di halaman hasil rute
export default function EditPerjalanan({ route, onSimpan, onBatal }) {
  const { bahasa, t } = useBahasa();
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
      setError(t('Isi asal, tujuan, dan tanggal keberangkatan terlebih dahulu.', 'Fill in the origin, destination, and departure date first.'));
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
    <form className="route-edit" onSubmit={simpan} aria-label={t('Ubah perjalanan', 'Edit trip')}>
      <div className="route-edit-fields">
        <LocationAutocomplete
          label={t('Berangkat dari', 'From')}
          value={asal}
          onChange={setAsal}
          onSelect={setTitikAsal}
          placeholder={t('Contoh: Stasiun Bandung', 'Example: Stasiun Bandung')}
          sudahDipilih
        />
        <LocationAutocomplete
          label={t('Menuju', 'To')}
          value={tujuan}
          onChange={setTujuan}
          onSelect={setTitikTujuan}
          placeholder={t('Contoh: Kawah Putih', 'Example: Kawah Putih')}
          sudahDipilih
        />
        <label className="route-edit-date">
          <span>{t('Tanggal keberangkatan', 'Departure date')}</span>
          <input type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required />
        </label>
      </div>
      {error && <p className="route-edit-error" role="alert">{pesan(error, bahasa)}</p>}
      <div className="route-edit-actions">
        <button type="button" className="route-edit-cancel" onClick={onBatal} disabled={loading}>{t('Batal', 'Cancel')}</button>
        <button type="submit" className="route-edit-save" disabled={loading}>
          {loading ? t('Mencari rute...', 'Finding route...') : t('Perbarui rute', 'Update route')}
        </button>
      </div>
    </form>
  );
}
