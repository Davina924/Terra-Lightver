import { Link } from 'react-router-dom';
import { WARNA_KELAS, TANGGAL_PEMBARUAN } from '../data/config.js';
import './InfoPage.css';
import { useBahasa } from '../data/bahasa.js';
import MetodologiEn from './en/MetodologiEn.jsx';

const KELAS = [
  { kelas: 'rendah', label: 'Rendah', rentang: 'sampai 0,38', arti: 'Kelompok skor terendah, mencakup 18% kecamatan. Banjir tetap bisa terjadi: sekitar 22% kecamatan di kelas ini pernah tercatat banjir.' },
  { kelas: 'sedang', label: 'Sedang', rentang: 'di atas 0,38 sampai 0,71', arti: 'Kelompok skor menengah, mencakup 22% kecamatan. Sekitar separuh (53%) kecamatan di kelas ini pernah tercatat banjir.' },
  { kelas: 'tinggi', label: 'Tinggi', rentang: 'di atas 0,71', arti: 'Kelompok skor tertinggi, mencakup 60% kecamatan. Sekitar 86% kecamatan di kelas ini pernah tercatat banjir, dan kelas ini memuat 77% dari seluruh kecamatan yang pernah banjir.' },
];

// Kelas longsor dibagi dengan Natural Breaks (Jenks): batasnya mengikuti pengelompokan alami skor model,
// jadi jumlah kecamatan tiap kelas tidak sama. Persentase kecamatan longsor dari validasi_tingkat.csv (Jenks, semua kecamatan).
const KELAS_LONGSOR = [
  { kelas: 'rendah', label: 'Rendah', rentang: 'sampai 0,285', arti: 'Kelompok skor terendah, mencakup 65% kecamatan. Longsor tetap bisa terjadi: sekitar 27% kecamatan yang pernah longsor masuk kelas ini.' },
  { kelas: 'sedang', label: 'Sedang', rentang: 'di atas 0,285 sampai 0,602', arti: 'Kelompok skor menengah, mencakup 19% kecamatan. Sekitar 27% kecamatan yang pernah longsor masuk kelas ini.' },
  { kelas: 'tinggi', label: 'Tinggi', rentang: 'di atas 0,602', arti: 'Kelompok skor tertinggi, mencakup 16% kecamatan. Sekitar 47% kecamatan yang pernah longsor masuk kelas ini.' },
];

export default function MetodologiPage() {
  const { bahasa } = useBahasa();
  if (bahasa === 'en') return <MetodologiEn />;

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
          <li><h3>Mengumpulkan riwayat kejadian</h3><p>Catatan banjir BNPB tahun 2019 sampai 2025 dicocokkan dengan kecamatan. Hanya banjir luapan sungai dan genangan yang dipakai. Dari 7.282 kecamatan, 4.886 (67%) memiliki catatan kejadian.</p></li>
          <li><h3>Menghitung kondisi setiap kecamatan</h3><p>Kondisi wilayah dihitung dari citra satelit dan data spasial, antara lain ketinggian, kemiringan dan bentuk lereng, curah hujan dan sebarannya sepanjang tahun, tutupan lahan, serta kemampuan tanah menyerap air. Dari 18 kondisi awal, dua yang informasinya tumpang tindih dibuang sehingga tersisa 16.</p></li>
          <li><h3>Menyiapkan data latih dan data uji</h3><p>Sebanyak 5.097 kecamatan dipakai untuk melatih model dan 2.185 kecamatan disimpan untuk pengujian. Karena kecamatan tanpa catatan banjir lebih sedikit, jumlahnya diseimbangkan dengan teknik SMOTE hanya pada data latih.</p></li>
          <li><h3>Melatih dan mengoptimasi model</h3><p>Model menggabungkan CatBoost dan jaringan saraf (MLP) dengan teknik <em>stacking ensemble</em>, lalu hasilnya disatukan oleh <em>Logistic Regression</em>. Pilihan kondisi wilayah dan pengaturan model dioptimasi bersamaan dengan <em>Particle Swarm Optimization</em> (PSO), yang akhirnya memakai 14 dari 16 kondisi.</p></li>
          <li><h3>Menguji ketepatan model</h3><p>Pada 2.185 kecamatan data uji, nilai F1-macro model adalah 0,738 dan ROC-AUC 0,819. Artinya, jika diambil satu kecamatan yang pernah banjir dan satu yang tidak, model memberi skor lebih tinggi pada kecamatan yang pernah banjir di sekitar 82 dari 100 pasangan.</p></li>
          <li><h3>Menentukan kelas kerawanan</h3><p>Seluruh 7.282 kecamatan diberi skor oleh model. Skor dikalibrasi dengan <em>Platt scaling</em> agar mendekati peluang sebenarnya, dan kecamatan yang dipakai melatih model dinilai ulang dengan validasi silang agar tidak sekadar dihafal. Skor lalu dibagi menjadi tiga kelas dengan metode <em>Natural Breaks (Jenks)</em>, yaitu mencari batas yang membuat skor dalam satu kelas semirip mungkin dan antar kelas sejauh mungkin.</p></li>
          <li><h3>Menjelaskan faktor yang berpengaruh</h3><p>Tiga faktor yang paling menaikkan skor kecamatan dihitung dengan analisis SHAP, lalu dikelompokkan dengan nama yang mudah dipahami, misalnya dataran rendah atau banyak lahan terbangun.</p></li>
        </ol>
      </section>

      <section className="info-section">
        <h2>Banjir: arti kelas kerawanan</h2>
        <table className="info-table">
          <thead><tr><th>Kelas</th><th>Skor model</th><th>Arti</th></tr></thead>
          <tbody>{KELAS.map(({ kelas, label, rentang, arti }) => (
            <tr key={kelas}>
              <td><span className="info-swatch" style={{ background: WARNA_KELAS[kelas] }} aria-hidden="true" />{label}</td>
              <td>{rentang}</td><td>{arti}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="info-note">Batas kelas mengikuti pengelompokan alami skor, sehingga jumlah kecamatan tiap kelas tidak sama. Kelas Tinggi paling banyak karena 67% kecamatan memang pernah tercatat banjir. Kelas kerawanan menggambarkan kemungkinan terjadinya banjir, bukan ketinggian genangan atau besarnya kerugian. Faktor yang ditampilkan menjelaskan pola yang dipelajari model, bukan bukti sebab-akibat.</p>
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
        <h2>Cek Perjalanan: prakiraan hujan</h2>
        <ol className="info-steps">
          <li><h3>Mencari kecamatan yang dilewati</h3><p>Rute mobil dari data OpenStreetMap dicocokkan dengan batas kecamatan.</p></li>
          <li><h3>Mengambil prakiraan curah hujan</h3><p>Total curah hujan harian pada tanggal keberangkatan diambil dari <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> untuk satu titik jalur di setiap kecamatan. Prakiraan tersedia paling jauh 16 hari, termasuk hari ini.</p></li>
          <li>
            <h3>Mengelompokkan curah hujan</h3>
            <p>Memakai kategori hujan harian BMKG.</p>
            <table className="info-tabel">
              <thead><tr><th>Kategori</th><th>Curah hujan (mm per hari)</th></tr></thead>
              <tbody>
                <tr><td>Ringan</td><td>0,5 sampai kurang dari 20</td></tr>
                <tr><td>Sedang</td><td>20 sampai kurang dari 50</td></tr>
                <tr><td>Lebat</td><td>50 sampai kurang dari 100</td></tr>
                <tr><td>Sangat lebat</td><td>100 sampai 150</td></tr>
                <tr><td>Ekstrem</td><td>di atas 150</td></tr>
              </tbody>
            </table>
          </li>
          <li><h3>Menandai kecamatan yang perlu diwaspadai</h3><p>Sebuah kecamatan ditandai jika kelas kerawanannya Tinggi dan prakiraan hujannya 20 mm atau lebih. Aturan gabungan ini ditetapkan untuk TERRA, bukan standar BMKG.</p></li>
        </ol>
        <p className="info-note">Prakiraan hujan tidak mengubah skor atau kelas kerawanan. Tanda waspada bukan prediksi bahwa banjir atau tanah longsor akan terjadi.</p>
        <p className="info-note">
          Sumber kategori hujan: Badan Meteorologi, Klimatologi, dan Geofisika, Stasiun Klimatologi Sumatera Selatan. (2025).{' '}
          <a href="https://staklim-sumsel.bmkg.go.id/wp-content/uploads/2023/09/BULETIN-BMKG-EDISI-DESEMBER-2025.pdf" target="_blank" rel="noreferrer">
            <em>Buletin Iklim Sumatera Selatan</em>, Tahun XL, No. 14, Desember 2025
          </a>, halaman 6.
        </p>
      </section>

      <section className="info-section">
        <p className="info-note">Sebelum menggunakan hasil TERRA, baca juga halaman <Link to="/disclaimer">Disclaimer</Link>.</p>
      </section>
    </div>
  );
}
