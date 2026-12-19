import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { loadPortfolioData, savePortfolioData } from './data/portfolioStore';
import OwnerEdit from './pages/OwnerEdit';
import OwnerLogin from './pages/OwnerLogin';
import ProfileView from './pages/ProfileView';

export default function App() {
  const [data, setData] = useState(() => loadPortfolioData());

  useEffect(() => {
    savePortfolioData(data);
  }, [data]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProfileView data={data} setData={setData} />} />
        <Route path="/login" element={<OwnerLogin />} />
        <Route
          path="/edit"
          element={<OwnerEdit data={data} setData={setData} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
