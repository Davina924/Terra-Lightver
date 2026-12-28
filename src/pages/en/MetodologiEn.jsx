import { Link } from 'react-router-dom';
import { WARNA_KELAS, TANGGAL_PEMBARUAN } from '../../data/config.js';

const KELAS = [
  { kelas: 'rendah', label: 'Low', rentang: 'up to 0.38', arti: 'Lowest score group, covering 18% of districts. Floods can still happen: about 22% of districts in this class have a recorded flood.' },
  { kelas: 'sedang', label: 'Moderate', rentang: 'above 0.38 to 0.71', arti: 'Middle score group, covering 22% of districts. About half (53%) of districts in this class have a recorded flood.' },
  { kelas: 'tinggi', label: 'High', rentang: 'above 0.71', arti: 'Highest score group, covering 60% of districts. About 86% of districts in this class have a recorded flood, and it holds 77% of all districts that have flooded.' },
];

const KELAS_LONGSOR = [
  { kelas: 'rendah', label: 'Low', rentang: 'up to 0.285', arti: 'Lowest score group, covering 65% of districts. Landslides can still happen: about 27% of districts with a past landslide are in this class.' },
  { kelas: 'sedang', label: 'Moderate', rentang: 'above 0.285 to 0.602', arti: 'Middle score group, covering 19% of districts. About 27% of districts with a past landslide are in this class.' },
  { kelas: 'tinggi', label: 'High', rentang: 'above 0.602', arti: 'Highest score group, covering 16% of districts. About 47% of districts with a past landslide are in this class.' },
];

export default function MetodologiEn() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Methodology</p>
        <h1>How are the susceptibility classes calculated?</h1>
        <p className="info-lead">
          TERRA’s susceptibility classes are produced by <em>machine learning</em> models that learn the relationship
          between local conditions and event history. Floods and landslides use separate models.
        </p>
      </section>

            <section className="info-section">
        <h2>Flood: how it was built</h2>
        <ol className="info-steps">
          <li><h3>Collecting event history</h3><p>BNPB flood records from 2019 to 2025 were matched to districts. Only river floods and inundation were used. Of 7,282 districts, 4,886 (67%) have recorded events.</p></li>
          <li><h3>Calculating the conditions of each district</h3><p>Conditions were derived from satellite imagery and spatial data, including elevation, slope and landform, rainfall and its distribution over the year, land cover, and the soil’s ability to absorb water. Of 18 initial conditions, two with overlapping information were removed, leaving 16.</p></li>
          <li><h3>Preparing training and test data</h3><p>A total of 5,097 districts were used to train the model and 2,185 were held out for testing. Because districts without flood records are fewer, the classes were balanced with SMOTE on the training data only.</p></li>
          <li><h3>Training and optimizing the model</h3><p>The model combines CatBoost and a neural network (MLP) through <em>stacking ensemble</em>, with the outputs merged by <em>Logistic Regression</em>. The selection of conditions and the model settings were optimized together with <em>Particle Swarm Optimization</em> (PSO), which ended up using 14 of the 16 conditions.</p></li>
          <li><h3>Testing the model</h3><p>On the 2,185 test districts, the model reached an F1-macro of 0.738 and ROC-AUC of 0.819. In other words, given one district that has flooded and one that has not, the model scores the flooded one higher in about 82 out of 100 pairs.</p></li>
          <li><h3>Assigning susceptibility classes</h3><p>All 7,282 districts were scored by the model. Scores were calibrated with <em>Platt scaling</em> to approximate real probabilities, and districts used in training were rescored with cross-validation so they were not simply memorized. The scores were then split into three classes with <em>Natural Breaks (Jenks)</em>, which finds boundaries that make scores within a class as similar as possible and classes as distinct as possible.</p></li>
          <li><h3>Explaining the influential factors</h3><p>The three factors that raise a district’s score the most were calculated with SHAP analysis and grouped under easy-to-understand names, such as lowland or large built-up area.</p></li>
        </ol>
      </section>

      <section className="info-section">
        <h2>Flood: what the classes mean</h2>
        <table className="info-table">
          <thead><tr><th>Class</th><th>Model score</th><th>Meaning</th></tr></thead>
          <tbody>{KELAS.map(({ kelas, label, rentang, arti }) => (
            <tr key={kelas}>
              <td><span className="info-swatch" style={{ background: WARNA_KELAS[kelas] }} aria-hidden="true" />{label}</td>
              <td>{rentang}</td><td>{arti}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="info-note">Class boundaries follow the natural grouping of scores, so the classes differ in size. High is the largest because 67% of districts have a recorded flood. A class describes the likelihood of flooding, not water depth or the scale of losses. The factors shown explain patterns learned by the model and are not proof of cause and effect.</p>
        <p className="info-note">Flood classification data updated: {TANGGAL_PEMBARUAN.banjir?.replace('Desember', 'December') ?? 'not stated'}.</p>
      </section>

      <section className="info-section">
        <h2>Landslide: how it was built</h2>
        <ol className="info-steps">
          <li><h3>Collecting event history</h3><p>BNPB landslide records from 2019 to 2025 were matched to districts. Of 7,282 districts, 1,711 have recorded events.</p></li>
          <li><h3>Calculating the conditions of each district</h3><p>Fourteen conditions were derived from satellite imagery and spatial data, including elevation, slope and landform, surface runoff, rainfall, soil moisture and properties, distance to rivers, land cover, vegetation, and building density.</p></li>
          <li><h3>Preparing training and test data</h3><p>All districts with a past landslide were paired with randomly chosen districts without landslide records, at a ratio of 1:2. A total of 80% was used for training and 20% held out for testing.</p></li>
          <li><h3>Training and optimizing the model</h3><p>The model combines CatBoost and a neural network (MLP) through <em>stacking ensemble</em>. Its settings were optimized with <em>Variable Neighborhood Search</em> (VNS).</p></li>
          <li><h3>Testing the model</h3><p>On 1,027 test districts, the model reached a ROC-AUC of 0.837. It identifies about 63 of every 100 districts that have had a landslide, so some are still missed.</p></li>
          <li><h3>Assigning susceptibility classes</h3><p>All 7,282 districts were scored by the model. Districts used in training were rescored with cross-validation so they were not simply memorized. The scores were then split into three classes with <em>Natural Breaks (Jenks)</em>, which finds boundaries that make scores within a class as similar as possible and classes as distinct as possible.</p></li>
          <li><h3>Explaining the influential factors</h3><p>The three factors that raise a district’s score the most were calculated with SHAP analysis. Factors that are hard to read as landslide triggers, such as gentle slopes, are not shown.</p></li>
        </ol>
      </section>

      <section className="info-section">
        <h2>Landslide: what the classes mean</h2>
        <table className="info-table">
          <thead><tr><th>Class</th><th>Model score</th><th>Meaning</th></tr></thead>
          <tbody>{KELAS_LONGSOR.map(({ kelas, label, rentang, arti }) => (
            <tr key={kelas}>
              <td><span className="info-swatch" style={{ background: WARNA_KELAS[kelas] }} aria-hidden="true" />{label}</td>
              <td>{rentang}</td><td>{arti}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="info-note">Class boundaries follow the natural grouping of scores, so the classes differ in size. A score is not a certain probability of a landslide. The factors shown explain patterns learned by the model and are not proof of cause and effect.</p>
        <p className="info-note">Landslide classification data updated: {TANGGAL_PEMBARUAN.longsor?.replace('Desember', 'December') ?? 'not stated'}.</p>
      </section>

      <section className="info-section">
        <h2>Check a Trip: rain forecast</h2>
        <ol className="info-steps">
          <li><h3>Finding the districts along the way</h3><p>The car route from OpenStreetMap data is matched against district boundaries.</p></li>
          <li><h3>Fetching the rain forecast</h3><p>Total daily rainfall on the departure date is taken from <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> for one point on the route in each district. Forecasts are available up to 16 days ahead, including today.</p></li>
          <li>
            <h3>Categorizing rainfall</h3>
            <p>Uses BMKG daily rainfall categories.</p>
            <table className="info-tabel">
              <thead><tr><th>Category</th><th>Rainfall (mm per day)</th></tr></thead>
              <tbody>
                <tr><td>Light</td><td>0.5 to less than 20</td></tr>
                <tr><td>Moderate</td><td>20 to less than 50</td></tr>
                <tr><td>Heavy</td><td>50 to less than 100</td></tr>
                <tr><td>Very heavy</td><td>100 to 150</td></tr>
                <tr><td>Extreme</td><td>above 150</td></tr>
              </tbody>
            </table>
          </li>
          <li><h3>Flagging districts that need caution</h3><p>A district is flagged when its susceptibility class is High and its forecast rainfall is 20 mm or more. This combined rule was set for TERRA and is not a BMKG standard.</p></li>
        </ol>
        <p className="info-note">The rain forecast does not change the susceptibility score or class. A caution flag is not a prediction that a flood or landslide will happen.</p>
        <p className="info-note">
          Source of rain categories: Badan Meteorologi, Klimatologi, dan Geofisika, Stasiun Klimatologi Sumatera Selatan. (2025).{' '}
          <a href="https://staklim-sumsel.bmkg.go.id/wp-content/uploads/2023/09/BULETIN-BMKG-EDISI-DESEMBER-2025.pdf" target="_blank" rel="noreferrer">
            <em>Buletin Iklim Sumatera Selatan</em>, Tahun XL, No. 14, Desember 2025
          </a>, page 6.
        </p>
      </section>

      <section className="info-section">
        <p className="info-note">Before using TERRA’s results, please also read the <Link to="/disclaimer">Disclaimer</Link> page.</p>
      </section>
    </div>
  );
}
