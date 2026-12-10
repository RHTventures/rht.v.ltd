import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {
  attemptSingleBootReload,
  isRecoverableModuleError,
  markAppMounted,
} from './utils/bootRecovery';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    attemptSingleBootReload(window.sessionStorage, () => window.location.reload());
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isRecoverableModuleError(event.reason)) {
      event.preventDefault();
      attemptSingleBootReload(window.sessionStorage, () => window.location.reload());
    }
  });
}

const rootEl = document.getElementById('root');

if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
    markAppMounted();
  } catch (err) {
    console.error('Fatal mount error:', err);
    rootEl.innerHTML =
      '<div style="min-height:100vh;display:grid;place-items:center;background:#07080a;color:#f4f5f7;font-family:system-ui,sans-serif;padding:24px;text-align:center;"><div><p style="color:#c8a97e;font-size:12px;letter-spacing:.16em;text-transform:uppercase;margin:0 0 8px">RHT Ventures Ltd.</p><h1 style="font-size:22px;font-weight:500;margin:0 0 12px">Unable to initialize interface</h1><button onclick="location.reload()" style="padding:10px 20px;border-radius:8px;border:0;background:#c8a97e;color:#07080a;font-weight:600;cursor:pointer">Reload Application</button></div></div>';
  }
}
