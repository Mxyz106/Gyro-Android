import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register service worker for offline support and installability (skip inside native Capacitor WebView)
const isNativeCapacitor =
  typeof window !== 'undefined' &&
  'Capacitor' in window &&
  Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

if (!isNativeCapacitor && 'serviceWorker' in navigator) {
  // Lazy-load so the native app never downloads the service-worker runtime.
  void import('virtual:pwa-register').then(({registerSW}) => {
    registerSW({
      immediate: true,
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
