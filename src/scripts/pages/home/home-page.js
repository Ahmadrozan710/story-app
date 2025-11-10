import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { getAllStories, getAuthToken } from '../../data/api';
import { showFormattedDate } from '../../utils';
import { StoriesCacheDB, FavoritesDB } from '../../utils/db-helper';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl, iconRetinaUrl, shadowUrl,
});

export default class HomePage {
  constructor() {
    this._map = null;
    this._stories = []; // Simpan stories untuk referensi
  }

  async render() {
    // Tampilan Pre-Login (Hero Section)
    if (!getAuthToken()) {
      return `
        <div class="hero">
          <h1 class="hero-title">Selamat Datang di Story App</h1>
          <p class="hero-subtitle">
            Bagikan momen Anda, tandai di peta, dan jelajahi cerita dari seluruh penjuru.
          </p>
          <div class="hero-cta-container">
            <a href="#/login" class="hero-cta-button primary">Login</a>
            <a href="#/register" class="hero-cta-button secondary">Daftar Sekarang</a>
          </div>
        </div>
        <section class="container features">
          <h2 class="page-title" style="text-align: center;">Fitur Utama Aplikasi</h2>
          <div class="feature-item">
            <span class="feature-icon">🗺️</span>
            <h3 class="feature-title">Peta Interaktif</h3>
            <p>Lihat semua cerita yang ditandai pada peta dunia yang dinamis dengan berbagai lapisan.</p>
          </div>
          <div class="feature-item">
            <span class="feature-icon">📸</span>
            <h3 class="feature-title">Bagikan Cerita Anda</h3>
            <p>Unggah foto atau gunakan kamera Anda untuk memposting cerita baru dari lokasi mana pun.</p>
          </div>
          <div class="feature-item">
            <span class="feature-icon">🔒</span>
            <h3 class="feature-title">Aman & Cepat</h3>
            <p>Dibangun sebagai Single-Page Application (SPA) yang aman dan cepat tanpa *reload*.</p>
          </div>
        </section>
      `;
    }

    // Tampilan Post-Login (Peta & Daftar)
    return `
      <section class="container">
        <h1 class="page-title">Peta Cerita</h1>
        <div id="map" class="map-container" style="height: 400px;"></div>
        <h2 class="page-title" style="margin-top: 20px;">Daftar Cerita</h2>
        <div id="story-list-container" class="story-list">
          <p>Memuat cerita...</p>
        </div>
      </section>
    `;
  }

  // Logika 'Network falling back to Cache'
  async afterRender() {
    if (!getAuthToken()) {
      return; 
    }

    try {
      this._initMap();
      // 1. Coba ambil dari Network (API)
      console.log('Fetching stories from network...');
      const apiResponse = await getAllStories();
      if (apiResponse.error) {
        throw new Error(apiResponse.message);
      }
      this._stories = apiResponse.listStory;
      
      // 2. Tampilkan data network & simpan ke IDB
      await this._renderData(this._stories);
      await StoriesCacheDB.putAllStories(this._stories);
      console.log('Stories fetched from network and cached in IDB.');

    } catch (error) {
      // 3. Jika Network Gagal (Offline)
      console.log(error.message);
      console.log('Network fetch failed. Attempting to load from IndexedDB cache...');
      this._updateStatusMessage('Anda sedang offline. Menampilkan data cache.', 'info');
      
      try {
        // 4. Ambil dari IndexedDB
        const cachedStories = await StoriesCacheDB.getAllStories();
        if (cachedStories.length === 0) {
          throw new Error('Tidak ada data cache yang tersedia.');
        }
        this._stories = cachedStories;
        
        // 5. Tampilkan data cache
        await this._renderData(this._stories);
        console.log('Stories loaded from IndexedDB cache.');

      } catch (cacheError) {
        // 6. Jika Network & IDB Gagal
        console.error(cacheError);
        const storyContainer = document.querySelector('#story-list-container');
        if (storyContainer) {
          storyContainer.innerHTML = `<p class="status-message error">Error: ${cacheError.message}</p>`;
        }
      }
    }
  }

  // Fungsi helper untuk me-render data (agar tidak duplikat kode)
  async _renderData(stories) {
    await this._renderStoryList(stories);
    this._renderMapMarkers(stories, this._map);
    
    this._initFavoriteButtons(); 
  }

  _initMap() {
    this._map = L.map('map').setView([-2.5489, 118.0149], 5); 
    const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' });
    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri...' });
    streets.addTo(this._map);
    const baseMaps = { "Streets": streets, "Satellite": satellite };
    L.control.layers(baseMaps).addTo(this._map);
  }

  // Tombol Favorite (Kriteria 4)
  async _renderStoryList(stories) {
    const storyContainer = document.querySelector('#story-list-container');
    if (!stories || stories.length === 0) {
      storyContainer.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">📝</span>
          <h3 class="empty-state-title">Belum Ada Cerita</h3>
          <p class="empty-state-message">
            Jadilah yang pertama membagikan momen Anda! Klik tombol di bawah ini 
            untuk menambahkan cerita baru ke peta.
          </p>
          <a href="#/add-story" class="empty-state-cta hero-cta-button primary">
            Tambah Cerita Baru
          </a>
        </div>
      `;
      return;
    }

    storyContainer.innerHTML = '';
    
    // Perlu mengecek status favorit untuk setiap item
    for (const story of stories) {
      const isFavorite = await FavoritesDB.isFavorite(story.id);
      
      storyContainer.innerHTML += `
        <div class="story-item">
          <img 
            src="${story.photoUrl}" 
            alt="Foto cerita dari ${story.name}" 
            class="story-image" 
            onerror="this.src='https://placehold.co/600x400/grey/white?text=Image+Error';"
          >
          <div class="story-content">
            <h3 class="story-name">${story.name}</h3>
            <p class="story-date">${showFormattedDate(story.createdAt)}</p>
            <p class="story-description">${story.description.substring(0, 100)}...</p>
            
            <button 
              class="favorite-button ${isFavorite ? 'active' : ''}" 
              data-id="${story.id}"
              aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}"
            >
              ❤️
            </button>
          </div>
        </div>
      `;
    }
  }

  _renderMapMarkers(stories, map) {
    if (!map || !stories) return;
    stories.forEach((story) => {
      if (story.lat && story.lon) {
        L.marker([story.lat, story.lon])
          .addTo(map)
          .bindPopup(`
            <b>${story.name}</b><br>
            <img src="${story.photoUrl}" alt="Foto cerita" style="width: 100px; margin-top: 5px;">
          `);
      }
    });
  }

  // Inisialisasi Event Listener untuk Tombol Favorite (Kriteria 4)
  _initFavoriteButtons() {
    const buttons = document.querySelectorAll('.favorite-button');
    buttons.forEach((button) => {
      button.addEventListener('click', async (event) => {
        const id = event.target.dataset.id;
        const story = this._stories.find((s) => s.id === id);
        
        if (!story) {
          console.error('Story not found for favoring/unfavoring');
          return;
        }

        const isFavorite = await FavoritesDB.isFavorite(id);
        
        if (isFavorite) {
          // Kriteria 4: Delete
          await FavoritesDB.deleteFavorite(id);
          event.target.classList.remove('active');
          event.target.setAttribute('aria-label', 'Add to favorites');
          this._updateStatusMessage('Dihapus dari favorit.', 'info');
        } else {
          // Kriteria 4: Create
          await FavoritesDB.addFavorite(story);
          event.target.classList.add('active');
          event.target.setAttribute('aria-label', 'Remove from favorites');
          this._updateStatusMessage('Ditambahkan ke favorit.', 'success');
        }
      });
    });
  }

  // Helper untuk status menggunakan notifikasi floating
  _updateStatusMessage(message, type) {
    const existingStatus = document.querySelector('.floating-status');
    if (existingStatus) existingStatus.remove();
    
    const statusElement = document.createElement('div');
    statusElement.className = `floating-status status-message ${type}`;
    statusElement.textContent = message;
    
    document.body.appendChild(statusElement);
    // Hapus notifikasi setelah 3 detik
    setTimeout(() => {
      statusElement.remove();
    }, 3000);
  }
}