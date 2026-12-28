import { createContext, useContext } from 'react';

export const BahasaContext = createContext({ bahasa: 'id', setBahasa: () => {} });

// t(teksIndonesia, teksInggris) memilih teks sesuai bahasa aktif
export function useBahasa() {
  const { bahasa, setBahasa } = useContext(BahasaContext);
  return { bahasa, setBahasa, t: (id, en) => (bahasa === 'en' ? en : id) };
}
