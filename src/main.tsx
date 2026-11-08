import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register PWA Service Worker for offline capability & asset caching
if ('serviceWorker' in navigator && process.env.NODE_ENV !== 'test') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      // In dev or non-https iframe, log gracefully
      console.debug('PWA ServiceWorker registration note:', err?.message || err);
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
