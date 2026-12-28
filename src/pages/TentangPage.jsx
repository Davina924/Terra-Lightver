import { Link } from 'react-router-dom';
import './InfoPage.css';
import { useBahasa } from '../data/bahasa.js';
import TentangEn from './en/TentangEn.jsx';

export default function TentangPage() {
  const { bahasa } = useBahasa();
  if (bahasa === 'en') return <TentangEn />;

  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Tentang</p>
        <h1>Apa itu TERRA?</h1>
        <p className="info-lead">
          TERRA adalah sistem informasi kerawanan bencana berbasis peta untuk seluruh kecamatan di Indonesia.
          TERRA membantu masyarakat mengetahui seberapa rawan wilayahnya terhadap banjir dan tanah longsor,
          faktor yang paling memengaruhinya, serta hal yang perlu dipersiapkan.
        </p>
      </section>

      <section className="info-section">
        <h2>Dua modul kerawanan</h2>
        <div className="info-grid">
          <div className="info-card">
            <h3>TERRA-FLOOD</h3>
            <p>Klasifikasi kerawanan banjir luapan sungai dan genangan untuk 7.282 kecamatan di Indonesia.</p>
          </div>
          <div className="info-card">
            <h3>TERRA-LANDSLIDE</h3>
            <p>Klasifikasi kerawanan tanah longsor untuk 7.282 kecamatan di Indonesia.</p>
          </div>
        </div>
      </section>

      <section className="info-section">
        <h2>Yang bisa dilakukan di TERRA</h2>
        <ul>
          <li>Mencari provinsi, kabupaten/kota, atau kecamatan dan melihat kelas kerawanannya pada peta.</li>
          <li>Melihat kelompok faktor yang paling memengaruhi kerawanan di setiap kecamatan.</li>
          <li>Melihat riwayat kejadian banjir dan tanah longsor yang tercatat pada tahun 2019 sampai 2025.</li>
          <li>Membaca rekomendasi langkah persiapan sesuai kelas kerawanan.</li>
          <li>Memeriksa kerawanan wilayah yang dilalui pada rute perjalanan.</li>
        </ul>
      </section>

      <section className="info-section">
        <h2>Pengembang</h2>
        <p>
          TERRA dikembangkan sebagai tugas akhir di Laboratorium Rekayasa Data dan Intelegensi Bisnis (RDIB),
          Departemen Sistem Informasi, Institut Teknologi Sepuluh Nopember,
          dengan pendampingan dari BPBD Provinsi Jawa Timur. TERRA bukan situs resmi BNPB maupun BPBD.
        </p>
        <p className="info-note">
          Cara penyusunan hasil dijelaskan pada halaman <Link to="/metodologi">Metodologi</Link>, sedangkan batasan
          penggunaannya dijelaskan pada halaman <Link to="/disclaimer">Disclaimer</Link>.
        </p>
      </section>
    </div>
  );
}
