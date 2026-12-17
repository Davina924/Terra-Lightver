import { useLocation } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  // Di beranda (desktop) footer menempel di dasar layar
  const diBeranda = useLocation().pathname === '/';

  return (
    <footer className={`footer-container ${diBeranda ? 'is-fixed' : ''}`}>
      <p>
        Informasi Kerawanan Bencana ini ditujukan sebagai media edukasi dan mitigasi bagi masyarakat. Saat kondisi darurat, ikuti arahan BPBD setempat atau hubungi 112.
      </p>
    </footer>
  );
}