import { useEffect, useRef, useState } from 'react';
import { cariLokasi } from '../data/routing.js';
import './LocationAutocomplete.css';
import { useBahasa } from '../data/bahasa.js';

export default function LocationAutocomplete({
  label, value, onChange, onSelect, placeholder, sudahDipilih = false,
}) {
  const { t } = useBahasa();
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  // Kata yang pencariannya kosong atau gagal, untuk ditampilkan sebagai peringatan
  const [masalah, setMasalah] = useState(null);
  // Label yang baru dipilih tidak perlu dicari ulang (kalau dicari, dropdown muncul lagi)
  const labelTerpilih = useRef(sudahDipilih ? value : null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3 || value === labelTerpilih.current) return undefined;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const hasil = await cariLokasi(query);
        setSuggestions(hasil);
        setMasalah(hasil.length ? null : { query, gagal: false });
      } catch {
        setSuggestions([]);
        setMasalah({ query, gagal: true });
      } finally {
        setLoading(false);
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [value]);

  const visibleSuggestions = open && value.trim().length >= 3 ? suggestions : [];

  const peringatan = !loading && masalah?.query === value.trim() ? masalah : null;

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
      {peringatan && (
        <small className="location-warning" role="alert">
          {peringatan.gagal
            ? t('Pencarian lokasi sedang bermasalah. Coba lagi sebentar.', 'Location search is having trouble. Try again shortly.')
            : t(
              `"${peringatan.query}" tidak ditemukan di OpenStreetMap. Coba nama lain, nama jalan, atau nama kotanya.`,
              `"${peringatan.query}" was not found on OpenStreetMap. Try another name, a street name, or the city name.`,
            )}
        </small>
      )}
      {open && (loading || visibleSuggestions.length > 0) && (
        <div className="location-suggestions" role="listbox">
          {loading && <p className="location-suggestions-state">{t('Mencari lokasi...', 'Searching locations...')}</p>}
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
