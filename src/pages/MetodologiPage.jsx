import { Link } from 'react-router-dom';
import { WARNA_KELAS, TANGGAL_PEMBARUAN } from '../data/config.js';
import './InfoPage.css';

const KELAS = [
  { kelas: 'rendah', label: 'Rendah', rentang: '0 sampai 0,333', arti: 'Kemungkinan banjir rendah, tetapi tetap perlu waspada saat hujan ekstrem.' },
  { kelas: 'sedang', label: 'Sedang', rentang: 'di atas 0,333 sampai 0,666', arti: 'Kemungkinan banjir sedang. Kondisi wilayah tidak cukup jelas mengarah ke rendah atau tinggi.' },
  { kelas: 'tinggi', label: 'Tinggi', rentang: 'di atas 0,666', arti: 'Kemungkinan banjir tinggi berdasarkan kondisi wilayah dan riwayat kejadian di wilayah yang serupa.' },
];

// Kelas longsor dibagi dengan Natural Breaks (Jenks): batasnya mengikuti pengelompokan alami skor model,
// jadi jumlah kecamatan tiap kelas tidak sama. Persentase kecamatan longsor dari validasi_tingkat.csv (Jenks, semua kecamatan).
const KELAS_LONGSOR = [
  { kelas: 'rendah', label: 'Rendah', rentang: 'sampai 0,285', arti: 'Kelompok skor terendah, mencakup 65% kecamatan. Longsor tetap bisa terjadi: sekitar 27% kecamatan yang pernah longsor masuk kelas ini.' },
  { kelas: 'sedang', label: 'Sedang', rentang: 'di atas 0,285 sampai 0,602', arti: 'Kelompok skor menengah, mencakup 19% kecamatan. Sekitar 27% kecamatan yang pernah longsor masuk kelas ini.' },
  { kelas: 'tinggi', label: 'Tinggi', rentang: 'di atas 0,602', arti: 'Kelompok skor tertinggi, mencakup 16% kecamatan. Sekitar 47% kecamatan yang pernah longsor masuk kelas ini.' },
];

export default function MetodologiPage() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Metodologi</p>
        <h1>Bagaimana kelas kerawanan dihitung?</h1>
        <p className="info-lead">
          Kelas kerawanan di TERRA dihasilkan oleh model <em>machine learning</em> yang mempelajari hubungan
          antara kondisi wilayah dan riwayat kejadian. Banjir dan tanah longsor memakai model yang terpisah.
        </p>
      </section>

      <section className="info-section">
        <h2>Banjir: langkah penyusunan</h2>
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
        <h2>Banjir: arti kelas kerawanan</h2>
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
        <p className="info-note">Data hasil klasifikasi banjir diperbarui: {TANGGAL_PEMBARUAN.banjir ?? 'belum dicantumkan'}.</p>
      </section>

      <section className="info-section">
        <h2>Tanah longsor: langkah penyusunan</h2>
        <ol className="info-steps">
          <li><h3>Mengumpulkan riwayat kejadian</h3><p>Catatan longsor BNPB tahun 2019 sampai 2025 dicocokkan dengan kecamatan. Dari 7.282 kecamatan, 1.711 memiliki catatan kejadian.</p></li>
          <li><h3>Menghitung kondisi setiap kecamatan</h3><p>Ada 14 kondisi wilayah dari citra satelit dan data spasial, antara lain ketinggian, kemiringan dan bentuk lereng, aliran permukaan, curah hujan, kelembapan dan sifat tanah, jarak ke sungai, tutupan lahan, vegetasi, dan kepadatan bangunan.</p></li>
          <li><h3>Menyiapkan data latih dan data uji</h3><p>Semua kecamatan yang pernah longsor dipasangkan dengan kecamatan tanpa catatan longsor yang dipilih acak, dengan perbandingan 1:2. Sebanyak 80% dipakai untuk melatih model dan 20% disimpan untuk pengujian.</p></li>
          <li><h3>Melatih dan mengoptimasi model</h3><p>Model menggabungkan CatBoost dan jaringan saraf (MLP) dengan teknik <em>stacking ensemble</em>. Pengaturannya dioptimasi dengan <em>Variable Neighborhood Search</em> (VNS).</p></li>
          <li><h3>Menguji ketepatan model</h3><p>Pada 1.027 kecamatan data uji, nilai ROC-AUC model adalah 0,837. Model mengenali sekitar 63 dari setiap 100 kecamatan yang pernah longsor, sehingga masih ada yang terlewat.</p></li>
          <li><h3>Menentukan kelas kerawanan</h3><p>Seluruh 7.282 kecamatan diberi skor oleh model. Kecamatan yang dipakai melatih model dinilai ulang dengan validasi silang agar tidak sekadar dihafal. Skor lalu dibagi menjadi tiga kelas dengan metode <em>Natural Breaks (Jenks)</em>, yaitu mencari batas yang membuat skor dalam satu kelas semirip mungkin dan antar kelas sejauh mungkin.</p></li>
          <li><h3>Menjelaskan faktor yang berpengaruh</h3><p>Tiga faktor yang paling menaikkan skor kecamatan dihitung dengan analisis SHAP. Faktor yang sulit dipahami sebagai pemicu longsor, misalnya lereng landai, tidak ditampilkan.</p></li>
        </ol>
      </section>

      <section className="info-section">
        <h2>Tanah longsor: arti kelas kerawanan</h2>
        <table className="info-table">
          <thead><tr><th>Kelas</th><th>Skor model</th><th>Arti</th></tr></thead>
          <tbody>{KELAS_LONGSOR.map(({ kelas, label, rentang, arti }) => (
            <tr key={kelas}>
              <td><span className="info-swatch" style={{ background: WARNA_KELAS[kelas] }} aria-hidden="true" />{label}</td>
              <td>{rentang}</td><td>{arti}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="info-note">Batas kelas mengikuti pengelompokan alami skor, sehingga jumlah kecamatan tiap kelas tidak sama. Skor bukan peluang pasti terjadinya longsor. Faktor yang ditampilkan menjelaskan pola yang dipelajari model, bukan bukti sebab-akibat.</p>
        <p className="info-note">Data hasil klasifikasi tanah longsor diperbarui: {TANGGAL_PEMBARUAN.longsor ?? 'belum dicantumkan'}.</p>
      </section>

      <section className="info-section">
        <p className="info-note">Sebelum menggunakan hasil TERRA, baca juga halaman <Link to="/disclaimer">Disclaimer</Link>.</p>
      </section>
    </div>
  );
}
