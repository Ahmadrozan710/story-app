import routes from '../routes/routes';
import { getActiveRoute } from '../routes/url-parser';
import { getAuthToken, clearAuthToken } from '../data/api';
import { subscribe, unsubscribe, getSubscriptionStatus } from '../utils/notification-helper';

class App {
  #content = null;
  #drawerButton = null;
  #navigationDrawer = null;
  #navList = null;
  #currentPageObject = null;

  constructor({ navigationDrawer, drawerButton, content }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#navigationDrawer = navigationDrawer;
    this.#navList = this.#navigationDrawer.querySelector('#nav-list');

    this._setupDrawer();
    this._updateNavigation();
  }

  _setupDrawer() {
    this.#drawerButton.addEventListener('click', () => {
      this.#navigationDrawer.classList.toggle('open');
    });

    document.body.addEventListener('click', (event) => {
      if (!this.#navigationDrawer.contains(event.target) && !this.#drawerButton.contains(event.target)) {
        this.#navigationDrawer.classList.remove('open');
      }
      this.#navigationDrawer.querySelectorAll('a, button').forEach((link) => {
        if (link.contains(event.target)) {
          this.#navigationDrawer.classList.remove('open');
        }
      });
    });
  }

  // Tambahkan link Favorites ke navigasi
  async _updateNavigation() {
    const isLoggedIn = !!getAuthToken();
    this.#navList.innerHTML = '';
    
    if (isLoggedIn) {
      this.#navList.innerHTML = `
        <li><a href="#/">Beranda</a></li>
        <li><a href="#/add-story">Add Story</a></li>
        <li><a href="#/favorites">Favorites</a></li> 
        <li><a href="#/about">About</a></li>
        <li>
          <div class="nav-notification-toggle">
            <label for="notification-toggle">Notifikasi</label>
            <input type="checkbox" id="notification-toggle" class="notification-toggle">
          </div>
        </li>
        <li><button id="logout-button" class="nav-logout-button">Logout</button></li>
      `;
      this._initNotificationToggleListener();
    } else {
      this.#navList.innerHTML = `
        <li><a href="#/">Beranda</a></li>
        <li><a href="#/about">About</a></li>
        <li><a href="#/login">Login</a></li>
      `;
    }
    this._initLogoutButtonListener();
  }

  _initLogoutButtonListener() {
    const logoutButton = this.#navList.querySelector('#logout-button');
    if (logoutButton) {
      logoutButton.addEventListener('click', (event) => {
        event.preventDefault();
        
        if (this.#currentPageObject && typeof this.#currentPageObject._stopCameraStream === 'function') {
          this.#currentPageObject._stopCameraStream();
        }

        clearAuthToken();
        this._updateNavigation();
        window.location.hash = '#/login';
        this.renderPage();
      });
    }
  }

  async _initNotificationToggleListener() {
    const toggle = this.#navList.querySelector('#notification-toggle');
    if (!toggle) return;

    const isSubscribed = await getSubscriptionStatus();
    toggle.checked = isSubscribed;

    toggle.addEventListener('change', async (event) => {
      if (event.target.checked) {
        console.log('User toggled ON notifications');
        await subscribe();
      } else {
        console.log('User toggled OFF notifications');
        await unsubscribe();
      }
      toggle.checked = await getSubscriptionStatus();
    });
  }

  async renderPage() {
    await this._updateNavigation(); 

    if (this.#currentPageObject && typeof this.#currentPageObject._stopCameraStream === 'function') {
      this.#currentPageObject._stopCameraStream();
    }
    
    if (!document.startViewTransition) {
      await this._renderPageContent();
      return;
    }
    const transition = document.startViewTransition(async () => {
      await this._renderPageContent();
    });
    await transition.finished;
  }

  // Tambahkan proteksi rute untuk /favorites
  async _renderPageContent() {
    try {
      const url = getActiveRoute();
      let page = routes[url];
      const isLoggedIn = !!getAuthToken();

      // Proteksi rute untuk /favorites
      if ((url === '/add-story' || url === '/favorites') && !isLoggedIn) {
        window.location.hash = '#/login';
        page = routes['/login'];
      }
      if ((url === '/login' || url === '/register') && isLoggedIn) {
        window.location.hash = '#/';
        page = routes['/'];
      }

      if (!page) {
        page = {
          async render() { return '<h2 class="container">404 - Page Not Found</h2>' },
          async afterRender() {}
        };
      }

      this.#currentPageObject = page;
      this.#content.innerHTML = await page.render();
      await page.afterRender();
      
      this.#content.focus();
    } catch (error) {
      console.error('Error rendering page:', error);
      this.#content.innerHTML = '<h2 class="container">Error loading page.</h2>';
    }
  }
}

export default App;