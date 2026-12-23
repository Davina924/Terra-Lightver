import { useLocation } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const diBeranda = useLocation().pathname === '/';

  return (
    <footer className={`footer-container ${diBeranda ? 'is-fixed' : ''}`}>
      <p className="footer-kredit">
        <span>Dikembangkan oleh <strong>Nadia Ayula Assyaputri</strong> dan <strong>Davina Almeira</strong></span>
        <span> | Pembimbing: <strong>Assoc. Prof. Amalia Utamima, S.Kom, M.BA, Ph.D.</strong></span>
      </p>
    </footer>
  );
}