import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.jsx';
import ParentPage from './parent/ParentPage.jsx';
import AdminPage from './admin/AdminPage.jsx';
import './styles.css';

// After an update, a page opened from an old copy may ask for app files that
// no longer exist. Reload once to get the new copy instead of a blank screen.
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem('bra.reloaded')) return;
  sessionStorage.setItem('bra.reloaded', '1');
  window.location.reload();
});
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('bra.reloaded'), 10000));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/parent" element={<ParentPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
