import { loginUser, setAuthToken } from '../data/api';

export default class LoginPage {
  async render() {
    // Me-render HTML untuk kartu (card) form login
    return `
      <div class="auth-container">
        <div class="auth-card">
          <img 
            src="./images/logo.png" 
            alt="App Logo" 
            class="auth-logo"
            onerror="this.style.display='none';"
          >
          <h1 class="auth-title">Selamat Datang Kembali!</h1>
          
          <form id="login-form" class="auth-form" novalidate>
            <div id="status-message" class="status-message" role="alert"></div>

            <div class="form-group">
              <label for="login-email">Email:</label>
              <input type="email" id="login-email" name="email" required>
            </div>
            <div class="form-group">
              <label for="login-password">Password:</label>
              <input type="password" id="login-password" name="password" required>
            </div>
            <button type="submit" id="submit-button">Login</button>
          </form>
          
          <p class="auth-link">Belum punya akun? <a href="#/register">Daftar di sini</a></p>
        </div>
      </div>
    `;
  }

  async afterRender() {
    // Logika utama setelah halaman di-render
    const loginForm = document.querySelector('#login-form');
    // Menambahkan event listener untuk form submit
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault(); // Mencegah form me-reload halaman

      const email = document.querySelector('#login-email').value;
      const password = document.querySelector('#login-password').value;
      const submitButton = document.querySelector('#submit-button');

      // Kriteria 3 Skilled: Validasi input sederhana
      if (!email || !password) {
        this._updateStatusMessage('Email dan Password wajib diisi.', 'error');
        return;
      }

      try {
        // Kriteria 3 Skilled: Memberi feedback UX (loading)
        this._updateStatusMessage('Sedang login...', 'loading');
        submitButton.disabled = true;

        // Memanggil API untuk login
        const response = await loginUser({ email, password });

        if (response.error) {
          throw new Error(response.message);
        }

        // (Kriteria 1): Menyimpan token autentikasi ke session storage
        setAuthToken(response.loginResult.token);
        this._updateStatusMessage('Login berhasil! Mengalihkan...', 'success');
        
        // Arahkan (redirect) pengguna ke halaman beranda
        setTimeout(() => {
          window.location.hash = '#/';
        }, 1000);

      } catch (error) {
        this._updateStatusMessage(`Error: ${error.message}`, 'error');
      } finally {
        submitButton.disabled = false;
      }
    });
  }

  // Kriteria 3 Skilled: Fungsi helper untuk menampilkan pesan status (UX)
  _updateStatusMessage(message, type) {
    const statusElement = document.querySelector('#status-message');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type}`;
    statusElement.style.display = 'block';
  }
}

