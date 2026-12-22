import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const isLocalCapacitorOrigin =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const isHttpsLiveOrigin =
  typeof window !== 'undefined' && window.location.protocol === 'https:';

// Register VitePWA Service Worker in production on HTTPS (both Web/PWA AND inside Native APK loading GitHub Pages)
// so the latest glowing Emerald design, styles, assets, and schedule are cached and work 100% offline.
if (import.meta.env.PROD && isHttpsLiveOrigin && !isLocalCapacitorOrigin) {
  try {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        const checkUpdate = () => {
          registration.update().catch(() => {});
        };
        window.addEventListener('focus', checkUpdate);
        window.addEventListener('kdf-native-resume', checkUpdate);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') checkUpdate();
        });
      },
      onRegisterError() {
        // Ignore SW registration restrictions in sandboxed preview environments
      },
    });
  } catch {
    // Ignore synchronous SW registration errors
  }
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !isHttpsLiveOrigin) {
  // Clean up any stale SW in dev or local http://localhost APK fallback origin
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      regs.forEach((r) => {
        r.unregister().catch(() => {});
      });
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
