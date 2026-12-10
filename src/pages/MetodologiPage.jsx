import { Link } from 'react-router-dom';
import { WARNA_KELAS } from '../data/config.js';
import './InfoPage.css';

const KELAS = [
  { kelas: 'rendah', label: 'Rendah', rentang: '0 sampai 0,333', arti: 'Kemungkinan banjir rendah, tetapi tetap perlu waspada saat hujan ekstrem.' },
  { kelas: 'sedang', label: 'Sedang', rentang: 'di atas 0,333 sampai 0,666', arti: 'Kemungkinan banjir sedang. Kondisi wilayah tidak cukup jelas mengarah ke rendah atau tinggi.' },
  { kelas: 'tinggi', label: 'Tinggi', rentang: 'di atas 0,666', arti: 'Kemungkinan banjir tinggi berdasarkan kondisi wilayah dan riwayat kejadian di wilayah yang serupa.' },
];

export default function MetodologiPage() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Metodologi</p>
        <h1>Bagaimana kelas kerawanan banjir dihitung?</h1>
        <p className="info-lead">
          Kelas kerawanan banjir di TERRA dihasilkan oleh model <em>machine learning</em> yang mempelajari hubungan
          antara kondisi wilayah dan riwayat kejadian banjir.
        </p>
      </section>

      <section className="info-section">
        <h2>Langkah penyusunan</h2>
        <ol className="info-steps">
          <li><h3>Mengumpulkan riwayat kejadian</h3><p>Data kejadian banjir diambil dari BNPB untuk tahun 2019 sampai 2025 dan dicocokkan dengan batas kecamatan.</p></li>
          <li><h3>Menghitung kondisi setiap kecamatan</h3><p>Kondisi wilayah dihitung dari citra satelit dan data spasial, meliputi ketinggian, kemiringan, curah hujan, tutupan lahan, jenis tanah, dan jarak ke jalan.</p></li>
          <li><h3>Melatih model</h3><p>Model menggabungkan beberapa algoritma <em>machine learning</em> dengan teknik <em>stacking ensemble</em>.</p></li>
          <li><h3>Menguji ketepatan model</h3><p>Model diuji pada kecamatan yang tidak digunakan saat pelatihan untuk mengukur kemampuan membedakan tingkat kerawanan.</p></li>
          <li><h3>Menentukan kelas kerawanan</h3><p>Nilai peluang model dibagi menjadi tiga kelas dengan ambang rendah, sedang, dan tinggi.</p></li>
          <li><h3>Menjelaskan faktor yang berpengaruh</h3><p>Pengaruh faktor ditampilkan per kelompok agar lebih mudah dipahami oleh pengguna.</p></li>
        </ol>
      </section>

      <section className="info-section">
        <h2>Arti kelas kerawanan</h2>
        <table className="info-table">
          <thead><tr><th>Kelas</th><th>Nilai peluang</th><th>Arti</th></tr></thead>
          <tbody>{KELAS.map(({ kelas, label, rentang, arti }) => (
            <tr key={kelas}>
              <td><span className="info-swatch" style={{ background: WARNA_KELAS[kelas] }} aria-hidden="true" />{label}</td>
              <td>{rentang}</td><td>{arti}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="info-note">Kelas kerawanan menggambarkan kemungkinan terjadinya banjir, bukan ketinggian genangan atau besarnya kerugian.</p>
      </section>

      <section className="info-section">
        <h2>Tanah longsor</h2>
        <p>Metodologi modul TERRA-LANDSLIDE akan dilengkapi setelah modul tersebut selesai dikembangkan.</p>
      </section>

      <section className="info-section">
        <p className="info-note">Sebelum menggunakan hasil TERRA, baca juga halaman <Link to="/disclaimer">Disclaimer</Link>.</p>
      </section>
    </div>
  );
}
