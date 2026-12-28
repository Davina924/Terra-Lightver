import { useLocation } from 'react-router-dom';
import './Footer.css';
import { useBahasa } from '../data/bahasa.js';

export default function Footer() {
  const { t } = useBahasa();
  const diBeranda = useLocation().pathname === '/';

  return (
    <footer className={`footer-container ${diBeranda ? 'is-fixed' : ''}`}>
      <p className="footer-kredit">
        <span>{t('Dikembangkan oleh', 'Developed by')} <strong>Nadia Ayula Assyaputri</strong> {t('dan', 'and')} <strong>Davina Almeira</strong></span>
        <span> | {t('Pembimbing', 'Supervisor')}: <strong>Assoc. Prof. Amalia Utamima, S.Kom, M.BA, Ph.D.</strong></span>
      </p>
    </footer>
  );
}