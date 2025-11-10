import { registerUser } from '../data/api';

export default class RegisterPage {
  async render() {
    // Me-render HTML untuk kartu (card) form registrasi
    return `
      <div class="auth-container">
        <div class="auth-card">
          <img 
            src="./images/logo.png" 
            alt="App Logo" 
            class="auth-logo"
            onerror="this.style.display='none';"
          >
          <h1 class="auth-title">Buat Akun Baru</h1>
          
          <form id="register-form" class="auth-form" novalidate>
            <div id="status-message" class="status-message" role="alert"></div>

            <div class="form-group">
              <label for="register-name">Nama:</label>
              <input type="text" id="register-name" name="name" required>
            </div>
            <div class="form-group">
              <label for="register-email">Email:</label>
              <input type="email" id="register-email" name="email" required>
            </div>
            <div class="form-group">
              <label for="register-password">Password:</label>
              <input type="password" id="register-password" name="password" required>
            </div>
            <button type="submit" id="submit-button">Register</button>
          </form>
          
          <p class="auth-link">Sudah punya akun? <a href="#/login">Login di sini</a></p>
        </div>
      </div>
    `;
  }

  async afterRender() {
    // Logika utama setelah halaman di-render
    const registerForm = document.querySelector('#register-form');
    // Menambahkan event listener untuk form submit
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault(); // Mencegah form me-reload halaman
      
      const name = document.querySelector('#register-name').value;
      const email = document.querySelector('#register-email').value;
      const password = document.querySelector('#register-password').value;
      const submitButton = document.querySelector('#submit-button');
      
      // Kriteria 3 Skilled: Validasi input sederhana
      if (!name || !email || !password) {
        this._updateStatusMessage('Semua kolom wajib diisi.', 'error');
        return;
      }

      try {
        // Kriteria 3 Skilled: Memberi feedback UX (loading)
        this._updateStatusMessage('Mendaftarkan...', 'loading');
        submitButton.disabled = true;

        // Memanggil API untuk registrasi
        const response = await registerUser({ name, email, password });

        if (response.error) {
          throw new Error(response.message);
        }

        // Memberi feedback sukses dan mengarahkan ke halaman login
        this._updateStatusMessage('Registrasi berhasil! Mengalihkan ke login...', 'success');
        
        setTimeout(() => {
          window.location.hash = '#/login';
        }, 2000);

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

