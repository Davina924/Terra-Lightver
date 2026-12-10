import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import DisasterDetailPage from './pages/DisasterDetailPage';
import RoutePage from './pages/RoutePage';
import TentangPage from './pages/TentangPage';
import MetodologiPage from './pages/MetodologiPage';
import DisclaimerPage from './pages/DisclaimerPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout akan membungkus semua halaman */}
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="detail" element={<DisasterDetailPage />} />
          <Route path="route" element={<RoutePage />} />
          <Route path="tentang" element={<TentangPage />} />
          <Route path="metodologi" element={<MetodologiPage />} />
          <Route path="disclaimer" element={<DisclaimerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;