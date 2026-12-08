import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage.jsx';
import { HostPage } from './pages/HostPage.jsx';
import { PreviewPage } from './pages/PreviewPage.jsx';
import { StudentPage } from './pages/StudentPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/host/:code" element={<HostPage />} />
        <Route path="/s/:code" element={<StudentPage />} />
        <Route path="/preview" element={<PreviewPage />} />
        <Route path="/preview/:view" element={<PreviewPage />} />
      </Routes>
    </BrowserRouter>
  );
}
