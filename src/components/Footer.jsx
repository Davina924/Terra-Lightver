import './Footer.css';
import logoBpbd from '../assets/logo_bpbd.png';

export default function Footer() {
  return (
    <footer className="footer-container">
      <div className="footer-partner">
        <img className="partner-logo" src={logoBpbd} alt="Logo BPBD Jawa Timur" />
        <div className="partner-copy">
          <strong>BPBD JAWA TIMUR</strong>
          <span>Dikaji dan disusun dalam pendampingan BPBD Jawa Timur</span>
        </div>
      </div>
      <p>
        Informasi Kerentanan Bencana ini ditujukan untuk kebutuhan mitigasi, edukasi, dan pendukung keputusan otoritas setempat. Selalu konfirmasi dengan pihak berwenang (BNPB/BPBD) saat kondisi darurat aktual.
      </p>
    </footer>
  );
}