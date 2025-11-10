import { FavoritesDB } from '../utils/db-helper';
import { showFormattedDate } from '../utils';

export default class FavoritesPage {
  constructor() {
    this._favoriteStories = [];
  }

  async render() {
    return `
      <section class="container">
        <h1 class="page-title">Cerita Favorit Anda</h1>
        <p>Cerita yang Anda tandai akan muncul di sini dan tersedia secara offline.</p>
        
        <div class="search-container">
          <input type="search" id="search-favorites" class="search-bar" placeholder="Cari cerita favorit...">
        </div>
        
        <div id="favorite-list-container" class="story-list">
          <p>Memuat favorit...</p>
        </div>
      </section>
    `;
  }

  async afterRender() {
    try {
      // 1. Ambil semua data sekali
      this._favoriteStories = await FavoritesDB.getAllFavorites();
      
      // 2. Tampilkan semua data saat pertama kali dimuat
      this._renderFavoriteList(this._favoriteStories);
      
      // 3. Inisialisasi listener
      this._initSearchListener();
      
    } catch (error) {
      console.error('Error fetching favorites:', error);
      document.querySelector('#favorite-list-container').innerHTML = 
        `<p class="status-message error">Gagal memuat favorit.</p>`;
    }
  }
  
  _renderFavoriteList(stories) {
    const storyContainer = document.querySelector('#favorite-list-container');
    
    // Tampilan Empty State (jika hasil filter/awal kosong)
    if (!stories || stories.length === 0) {
      storyContainer.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">💔</span>
          <h3 class="empty-state-title">Tidak Ada Favorit</h3>
          <p class="empty-state-message">
            Tidak ada cerita favorit yang ditemukan. Coba kata kunci lain atau 
            tambahkan lebih banyak favorit dari halaman beranda.
          </p>
          <a href="#/" class="empty-state-cta hero-cta-button primary">
            Kembali ke Beranda
          </a>
        </div>
      `;
      return;
    }
    
    storyContainer.innerHTML = '';
    stories.forEach((story) => {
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
              class="favorite-button active remove-favorite" 
              data-id="${story.id}"
              aria-label="Remove from favorites"
            >
              ❤️
            </button>
          </div>
        </div>
      `;
    });

    this._initRemoveFavoriteButtons();
  }

  // Inisialisasi listener untuk Search Bar
  _initSearchListener() {
    const searchInput = document.querySelector('#search-favorites');
    
    // Gunakan input agar bereaksi setiap kali ada ketikan
    searchInput.addEventListener('input', (event) => {
      const query = event.target.value.toLowerCase();
      this._performSearch(query);
    });
  }

  // Logika untuk memfilter data
  _performSearch(query) {
    // Filter data yang sudah ada di 'this._favoriteStories'
    const filteredStories = this._favoriteStories.filter((story) => {
      const nameMatch = story.name.toLowerCase().includes(query);
      const descriptionMatch = story.description.toLowerCase().includes(query);
      return nameMatch || descriptionMatch;
    });
    
    // Render ulang daftar dengan data yang sudah difilter
    this._renderFavoriteList(filteredStories);
  }

  // Kriteria 4: Delete dari halaman favorit
  _initRemoveFavoriteButtons() {
    const buttons = document.querySelectorAll('.remove-favorite');
    buttons.forEach((button) => {
      button.addEventListener('click', async (event) => {
        const id = event.target.dataset.id;
        
        try {
          await FavoritesDB.deleteFavorite(id);
          
          // Muat ulang data dari IDB dan render ulang
          this._favoriteStories = await FavoritesDB.getAllFavorites();
          this._performSearch(document.querySelector('#search-favorites').value.toLowerCase());
          
          // Tampilkan notifikasi
          this._showFloatingStatus('Dihapus dari favorit.', 'info');

        } catch (error) {
          console.error('Failed to remove favorite:', error);
        }
      });
    });
  }

  // Memisahkan helper notifikasi
  _showFloatingStatus(message, type) {
    const existingStatus = document.querySelector('.floating-status');
    if (existingStatus) existingStatus.remove();
    
    const statusElement = document.createElement('div');
    statusElement.className = `floating-status status-message ${type}`;
    statusElement.textContent = message;
    
    document.body.appendChild(statusElement);
    setTimeout(() => {
      statusElement.remove();
    }, 3000);
  }
}