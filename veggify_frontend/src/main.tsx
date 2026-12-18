import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { API_URL } from './lib/api';
import { reloadForNewBuild } from './lib/utils';
import './index.css';

// Start waking the API (Render's free plan sleeps when idle) while the app itself is still loading.
void fetch(`${API_URL}/health`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});

// After a redeploy, an open tab may request code-split files that no longer exist: reload once to get the new build.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewBuild()) event.preventDefault();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
