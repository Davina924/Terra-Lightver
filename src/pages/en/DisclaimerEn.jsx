import { Link } from 'react-router-dom';

export default function DisclaimerEn() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">Disclaimer</p>
        <h1>Limits of the information</h1>
        <p className="info-lead">Information on TERRA is provided for education and preparedness. Please note the following before using it.</p>
      </section>

      <section className="info-section">
        <div className="info-callout info-callout-danger">
          <p><strong>TERRA is not an early warning system.</strong> In an emergency, call <strong>112</strong> or your local BPBD. Follow weather information from BMKG and official instructions from local government.</p>
        </div>
      </section>

      <section className="info-section">
        <h2>Things to note</h2>
        <ol>
          <li><strong>Not an official map.</strong> The susceptibility classes on TERRA come from a machine learning model in a final project, not from an official BNPB or BPBD map.</li>
          <li><strong>Results are estimates.</strong> A Low class does not mean an area is free from floods or landslides.</li>
          <li><strong>Event history depends on reporting.</strong> The flood and landslide history comes from events recorded from 2019 to 2025.</li>
          <li><strong>One value per district.</strong> Conditions in a village or on a road may differ from the district class.</li>
          <li><strong>Recommendations are general.</strong> The preparation steps shown do not replace official instructions from BNPB, BPBD, or BMKG.</li>
          <li><strong>Rain forecasts can change.</strong> Figures in Check a Trip come from Open-Meteo, not BMKG, and become less certain for later dates. Check again before you leave.</li>
        </ol>
      </section>

      <section className="info-section">
        <p className="info-note">How the results were produced is explained on the <Link to="/metodologi">Methodology</Link> page.</p>
      </section>
    </div>
  );
}
