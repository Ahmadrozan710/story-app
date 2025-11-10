export default class AboutPage {
  async render() {
    return `
      <section class="container">
        <!-- Kontainer baru untuk style halaman profil -->
        <div class="about-container">

          <!-- Header Profil -->
          <div class="profile-header">
            <img 
              src="./images/Saya.png" 
              alt="Foto profil Ahmad Rozan Raufansyah Nasution" 
              class="profile-pic"
              onerror="this.src='https://placehold.co/150x150/skyblue/white?text=Foto';"
            >
            <h1 class="profile-name">Ahmad Rozan Raufansyah Nasution</h1>
            <p class="profile-title">Mahasiswa</p>
          </div>

          <!-- Bagian "Tentang Saya" -->
          <div class="about-section">
            <h2>Tentang Saya</h2>
            <p>
              Saya adalah seorang mahasiswa Teknologi Informasi yang memiliki antusiasme tinggi terhadap teknologi, khususnya di dunia pengembangan web. Saat ini, saya sedang dalam perjalanan untuk menjadi seorang Full-Stack Developer, mendalami cara kerja aplikasi web dari sisi front-end (tampilan) maupun back-end (logika server).
            </p>
            <p>
              Proyek "Story App" ini adalah salah satu langkah penting dalam proses belajar saya. Melalui proyek ini, saya menerapkan konsep-konsep kunci seperti membangun Single-Page Application (SPA), berinteraksi dengan API, mengelola autentikasi pengguna, dan mengintegrasikan layanan eksternal seperti peta digital. Saya sangat menikmati proses pemecahan masalah dan terus bersemangat untuk belajar hal-hal baru di bidang ini.
            </p>
          </div>

          <!-- Bagian "Kontak" -->
          <div class="about-section">
            <h2>Hubungi Saya</h2>
            <ul class="contact-list">
              <li><a href="https://github.com/ahmadrozan710" target="_blank" rel="noopener noreferrer">GitHub</a></li>
              <li><a href="https://instagram.com/ahmadrozan710" target="_blank" rel="noopener noreferrer">Instagram</a></li>
              <!-- Tambahkan link sosial media lain jika perlu -->
            </ul>
          </div>

        </div>
      </section>
    `;
  }

  async afterRender() {
    // Tidak ada logika DOM yang diperlukan untuk halaman statis ini
  }
}
