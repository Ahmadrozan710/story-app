// CSS imports
import '../styles/styles.css';

import App from './pages/app';

// Fungsi untuk mendaftarkan Service Worker
const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('./sw.bundle.js');
      console.log('Service Worker registered successfully.');
    } catch (error) {
      console.error('Failed to register Service Worker:', error);
    }
  } else {
    console.log('Service Worker is not supported in this browser.');
  }
};

document.addEventListener('DOMContentLoaded', async () => {
  const app = new App({
    content: document.querySelector('#main-content'),
    drawerButton: document.querySelector('#drawer-button'),
    navigationDrawer: document.querySelector('#navigation-drawer'),
  });
  await app.renderPage();

  window.addEventListener('hashchange', async () => {
    await app.renderPage();
  });

  // Panggil fungsi pendaftaran SW
  await registerServiceWorker();
});