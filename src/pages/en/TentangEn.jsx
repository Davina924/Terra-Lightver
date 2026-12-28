import { Link } from 'react-router-dom';

export default function TentangEn() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">About</p>
        <h1>What is TERRA?</h1>
        <p className="info-lead">
          TERRA is a map-based disaster susceptibility information system covering every district in Indonesia.
          It helps people find out how susceptible their area is to floods and landslides,
          which factors influence it most, and what to prepare.
        </p>
      </section>

      <section className="info-section">
        <h2>Two susceptibility modules</h2>
        <div className="info-grid">
          <div className="info-card">
            <h3>TERRA-FLOOD</h3>
            <p>River flood and inundation susceptibility classification for 7,282 districts in Indonesia.</p>
          </div>
          <div className="info-card">
            <h3>TERRA-LANDSLIDE</h3>
            <p>Landslide susceptibility classification for 7,282 districts in Indonesia.</p>
          </div>
        </div>
      </section>

      <section className="info-section">
        <h2>What you can do on TERRA</h2>
        <ul>
          <li>Search for a province, regency/city, or district and view its susceptibility class on the map.</li>
          <li>See the factor groups that most influence susceptibility in each district.</li>
          <li>View flood and landslide events recorded from 2019 to 2025.</li>
          <li>Read recommended preparation steps for each susceptibility class.</li>
          <li>Check the susceptibility of areas along a travel route.</li>
        </ul>
      </section>

      <section className="info-section">
        <h2>Developers</h2>
        <p>
          TERRA was developed as a final project at the Data Engineering and Business Intelligence Laboratory (RDIB),
          Department of Information Systems, Institut Teknologi Sepuluh Nopember,
          with assistance from BPBD East Java Province. TERRA is not an official BNPB or BPBD website.
        </p>
        <p className="info-note">
          How the results were produced is explained on the <Link to="/metodologi">Methodology</Link> page, and the
          limits of their use on the <Link to="/disclaimer">Disclaimer</Link> page.
        </p>
      </section>
    </div>
  );
}
