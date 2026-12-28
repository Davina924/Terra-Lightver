import { useEffect, useState } from 'react';
import { BahasaContext } from '../data/bahasa.js';

export default function BahasaProvider({ children }) {
  const [bahasa, setBahasa] = useState(() => localStorage.getItem('terra-bahasa') || 'id');

  useEffect(() => {
    localStorage.setItem('terra-bahasa', bahasa);
    document.documentElement.lang = bahasa;
  }, [bahasa]);

  return <BahasaContext.Provider value={{ bahasa, setBahasa }}>{children}</BahasaContext.Provider>;
}
