import './Header.css';
// 1. Import gambar dari folder assets (pastikan nama file sesuai huruf besar/kecilnya)
import flagIndonesia from '../assets/Flag_of_Indonesia.png'; 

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
      </div>
    </header>
  );
}