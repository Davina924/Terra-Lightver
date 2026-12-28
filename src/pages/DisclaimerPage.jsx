import { Link } from 'react-router-dom';
import './InfoPage.css';
import { useBahasa } from '../data/bahasa.js';
import DisclaimerEn from './en/DisclaimerEn.jsx';

export default function DisclaimerPage() {
  const { bahasa } = useBahasa();
  if (bahasa === 'en') return <DisclaimerEn />;

  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Disclaimer</p>
        <h1>Batasan penggunaan informasi</h1>
        <p className="info-lead">Informasi di TERRA disediakan untuk edukasi dan kesiapsiagaan. Mohon perhatikan hal-hal berikut sebelum menggunakannya.</p>
      </section>

      <section className="info-section">
        <div className="info-callout info-callout-danger">
          <p><strong>TERRA bukan sistem peringatan dini.</strong> Untuk kondisi darurat, hubungi <strong>112</strong> atau BPBD setempat. Ikuti informasi cuaca dari BMKG dan arahan resmi pemerintah daerah.</p>
        </div>
      </section>

      <section className="info-section">
        <h2>Hal yang perlu diperhatikan</h2>
        <ol>
          <li><strong>Bukan peta resmi.</strong> Kelas kerawanan di TERRA merupakan hasil model <em>machine learning</em> dalam tugas akhir, bukan peta resmi BNPB atau BPBD.</li>
          <li><strong>Hasil berupa perkiraan.</strong> Kelas Rendah tidak berarti wilayah tersebut bebas dari banjir atau tanah longsor.</li>
          <li><strong>Riwayat kejadian bergantung pada pencatatan.</strong> Riwayat banjir dan tanah longsor berasal dari kejadian yang tercatat pada tahun 2019 sampai 2025.</li>
          <li><strong>Satu nilai untuk satu kecamatan.</strong> Kondisi di tingkat desa, kelurahan, atau jalan dapat berbeda dari kelas kecamatannya.</li>
          <li><strong>Rekomendasi bersifat umum.</strong> Langkah persiapan yang ditampilkan tidak menggantikan arahan resmi dari BNPB, BPBD, maupun BMKG.</li>
          <li><strong>Prakiraan hujan dapat berubah.</strong> Angka pada Cek Perjalanan berasal dari Open-Meteo, bukan dari BMKG, dan makin jauh tanggalnya makin kurang pasti. Cek kembali menjelang berangkat.</li>
        </ol>
      </section>

      <section className="info-section">
        <p className="info-note">Penjelasan cara penyusunan hasil dapat dibaca pada halaman <Link to="/metodologi">Metodologi</Link>.</p>
      </section>
    </div>
  );
}
