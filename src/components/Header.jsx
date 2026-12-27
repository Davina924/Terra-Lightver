import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import './Header.css';
import logoBpbd from '../assets/logo_bpbd.png';
import logoTerra from '../assets/logo_terra.png';
import logoRDIB from '../assets/logo_rdib.jpeg';

const MENU = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/tentang', label: 'Tentang' },
  { to: '/metodologi', label: 'Metodologi' },
  { to: '/disclaimer', label: 'Disclaimer' },
];

export default function Header() {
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
      <span><img src={logoRDIB} alt="" />Lab RDIB · Departemen Sistem Informasi ITS</span>
      <span><img src={logoBpbd} alt="" />Didampingi BPBD Jawa Timur</span>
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
          {MENU.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `header-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={() => setMenuTerbuka(false)}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="header-right">
          <div className="header-instansi">
            <img src={logoRDIB} alt="Logo Lab RDIB"/>
            <span>
              <small>Tugas Akhir Lab RDIB</small>
              <strong>Departemen Sistem Informasi ITS</strong>
            </span>
          </div>
          <div className="header-partner">
            <img src={logoBpbd} alt="Logo BPBD Jawa Timur" />
            <span>
              <small>Dalam pendampingan</small>
              <strong>BPBD Jawa Timur</strong>
            </span>
          </div>
        </div>
      </div>
    </header>
    </>
  );
}