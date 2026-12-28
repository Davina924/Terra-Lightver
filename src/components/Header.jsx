import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import './Header.css';
import { useBahasa } from '../data/bahasa.js';
import logoBpbd from '../assets/logo_bpbd.png';
import logoTerra from '../assets/logo_terra.png';
import logoRDIB from '../assets/logo_rdib.jpeg';

const MENU = [
  { to: '/', label: 'Beranda', en: 'Home', end: true },
  { to: '/tentang', label: 'Tentang', en: 'About' },
  { to: '/metodologi', label: 'Metodologi', en: 'Methodology' },
  { to: '/disclaimer', label: 'Disclaimer', en: 'Disclaimer' },
];

export default function Header() {
  const { bahasa, setBahasa, t } = useBahasa();
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [sudahScroll, setSudahScroll] = useState(false);
  const diBeranda = useLocation().pathname === '/';

  // Di beranda header transparan, jadi putih setelah halaman di-scroll
  useEffect(() => {
    const cek = () => setSudahScroll(window.scrollY > 8);
    cek();
    window.addEventListener('scroll', cek, { passive: true });
    return () => window.removeEventListener('scroll', cek);
  }, []);

  const transparan = diBeranda && !sudahScroll && !menuTerbuka;

  return (
    <>
    {/* Hanya tampil di HP, karena blok kanan header disembunyikan di sana */}
    <div className="header-attribution">
      <span><img src={logoRDIB} alt="" />{t('Lab RDIB · Departemen Sistem Informasi ITS', 'RDIB Lab · Information Systems, ITS')}</span>
      <span><img src={logoBpbd} alt="" />{t('Didampingi BPBD Jawa Timur', 'Supported by BPBD East Java')}</span>
    </div>
    <header className={`header-container ${transparan ? 'is-transparent' : ''}`}>
      <div className="header-main">
        <Link to="/" className="header-left" onClick={() => setMenuTerbuka(false)}>
          <img src={logoTerra} alt="Logo TERRA" className="header-logo" />
          <div className="header-title-wrapper">
            <h1 className="header-title">TERRA</h1>
            <p className="header-subtitle">Disaster Susceptibility Information System</p>
          </div>
        </Link>

        <button
          type="button"
          className="header-menu-toggle"
          aria-expanded={menuTerbuka}
          aria-controls="menu-utama"
          onClick={() => setMenuTerbuka((buka) => !buka)}
        >
          {menuTerbuka ? '✕' : '☰'}
          <span className="sr-only">Menu</span>
        </button>

        <nav id="menu-utama" className={`header-nav ${menuTerbuka ? 'is-open' : ''}`} aria-label="Menu utama">
          {MENU.map(({ to, label, en, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `header-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={() => setMenuTerbuka(false)}
            >
              {t(label, en)}
            </NavLink>
          ))}
          <div className="header-bahasa" role="group" aria-label={t('Pilih bahasa', 'Choose language')}>
            {['id', 'en'].map((kode) => (
              <button type="button" key={kode} aria-pressed={bahasa === kode} onClick={() => setBahasa(kode)}>
                {kode.toUpperCase()}
              </button>
            ))}
          </div>
        </nav>

        <div className="header-right">
          <div className="header-instansi">
            <img src={logoRDIB} alt="Logo Lab RDIB"/>
            <span>
              <small>{t('Tugas Akhir Lab RDIB', 'RDIB Lab Final Project')}</small>
              <strong>{t('Departemen Sistem Informasi ITS', 'Information Systems, ITS')}</strong>
            </span>
          </div>
          <div className="header-partner">
            <img src={logoBpbd} alt="Logo BPBD Jawa Timur" />
            <span>
              <small>{t('Dalam pendampingan', 'Supported by')}</small>
              <strong>{t('BPBD Jawa Timur', 'BPBD East Java')}</strong>
            </span>
          </div>
        </div>
      </div>
    </header>
    </>
  );
}