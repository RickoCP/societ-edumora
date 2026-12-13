import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import './index.css';

// Register PWA Service Worker with cache-busting updates so published builds always load fresh assets
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    if ('caches' in window) {
      caches.keys().then((keys) => {
        keys.filter((k) => k.startsWith('edumora-cache-')).forEach((k) => void caches.delete(k));
      }).catch(() => {});
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) {
        reloaded = true;
        window.location.reload();
      }
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        void reg.update().catch(() => {});
      })
      .catch((err) => {
        console.debug('PWA ServiceWorker registration note:', err?.message || err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary title="Memuat ulang Edumora">
    <App />
  </ErrorBoundary>,
);
