import './Header.css';
import flagIndonesia from '../assets/Flag_of_Indonesia.png'; 
import logoBpbd from '../assets/logo_bpbd.png';

export default function Header() {
  return (
    <header className="header-container">
      <div className="header-left">
        <div className="header-logo-box">
          <span className="shield-icon">🛡️</span>
        </div>
        <div className="header-title-wrapper">
          <h1 className="header-title">TERRA</h1>
          <p className="header-subtitle">Disaster Susceptibility Information System</p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-instansi">
          <img 
            src={flagIndonesia} 
            alt="Bendera Indonesia" 
            style={{ width: '24px', height: '16px', borderRadius: '2px', objectFit: 'cover', border: '1px solid #e5e7eb' }} 
          />
          {/* Bukan situs resmi BNPB, jadi jangan pakai nama instansi */}
          <span className="instansi-text">Tugas Akhir · Sistem Informasi ITS</span>
        </div>
        <div className="header-partner">
          <img src={logoBpbd} alt="Logo BPBD Jawa Timur" />
          <span>
            <small>Dalam pendampingan</small>
            <strong>BPBD Jawa Timur</strong>
          </span>
        </div>
      </div>
    </header>
  );
}