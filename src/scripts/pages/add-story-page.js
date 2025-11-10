import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { addNewStory, getAuthToken } from '../data/api';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
});

export default class AddStoryPage {
  constructor() {
    this._map = null;
    this._marker = null;
    this._mediaStream = null;
    this._capturedImageFile = null;
  }

  async render() {
    if (!getAuthToken()) {
      return `
        <section class="container">
          <h2 class="page-title">Access Denied</h2>
          <p>You must be <a href="#/login">logged in</a> to add a new story.</p>
        </section>
      `;
    }

    return `
      <section class="container">
        <h1 class="page-title add-story-title">Create New Story</h1>
        
        <form id="add-story-form" class="add-story-form" novalidate>
          <div id="status-message" class="status-message" role="alert"></div>
          
          <div class="form-group">
            <label for="story-description">1. Description:</label>
            <textarea id="story-description" name="description" rows="5" required placeholder="Write your story here..."></textarea>
          </div>

          <hr class="form-divider"> 

          <div class="form-group">
            <label>2. Image (Max 1MB):</label>
            <div id="file-upload-container">
              <label for="story-image" class="file-label">Choose a file...</label>
              <input type="file" id="story-image" name="photo" accept="image/*">
            </div>
            <button type="button" id="start-camera-button" class="camera-button">Take Photo</button>
            
            <div id="camera-container" style="display: none;">
              <video id="camera-video" autoplay playsinline></video>
              <button type="button" id="capture-button" class="camera-button">Capture</button>
              <button type="button" id="close-camera-button" class="camera-button danger">Close Camera</button>
            </div>
            <canvas id="capture-canvas" style="display: none;"></canvas>
            
            <img id="image-preview" src="#" alt="Image preview" style="display: none;">
          </div>

          <hr class="form-divider">
          
          <div class="form-group">
            <label>3. Location: (Click on the map)</label>
            <div id="add-story-map" class="map-container" style="height: 300px;"></div>
            <p id="coordinates-info" class="coordinates-info">Coordinates: Not selected</p>
            <input type="hidden" id="story-lat" name="lat">
            <input type="hidden" id="story-lon" name="lon">
          </div>
          
          <hr class="form-divider">

          <button type="submit" id="submit-button">Submit Story</button>
        </form>
      </section>
    `;
  }

  async afterRender() {
    if (!getAuthToken()) {
      return;
    }
    this._initMap();
    this._initFormSubmit();
    this._initImagePreview();
    this._initCameraControls();
  }

  // --- Logika Kontrol Kamera (Tetap Sama) ---
  _initCameraControls() {
    const startButton = document.querySelector('#start-camera-button');
    const closeButton = document.querySelector('#close-camera-button');
    const captureButton = document.querySelector('#capture-button');
    startButton.addEventListener('click', () => this._startCamera());
    closeButton.addEventListener('click', () => this._stopCameraStream());
    captureButton.addEventListener('click', () => this._captureImage());
  }

  async _startCamera() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        this._mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const videoElement = document.querySelector('#camera-video');
        videoElement.srcObject = this._mediaStream;
        document.querySelector('#camera-container').style.display = 'block';
        document.querySelector('#start-camera-button').style.display = 'none';
        document.querySelector('#file-upload-container').style.display = 'none';
        document.querySelector('#image-preview').style.display = 'none';
        this._capturedImageFile = null;
        this._updateStatusMessage('Camera activated. Click "Capture".', 'info');
      } catch (error) {
        console.error('Error accessing camera:', error);
        this._updateStatusMessage('Could not access camera. Please check permissions.','error');
      }
    } else {
      this._updateStatusMessage('Camera not supported on this device.', 'error');
    }
  }

  _captureImage() {
    const canvas = document.querySelector('#capture-canvas');
    const video = document.querySelector('#camera-video');
    const preview = document.querySelector('#image-preview');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    preview.src = dataUrl;
    preview.style.display = 'block';
    canvas.toBlob((blob) => {
      this._capturedImageFile = new File([blob], 'captured-story.jpg', { type: 'image/jpeg' });
      this._updateStatusMessage('Image captured!', 'success');
      this._stopCameraStream();
    }, 'image/jpeg');
  }

  _stopCameraStream() {
    if (this._mediaStream) {
      this._mediaStream.getTracks().forEach((track) => track.stop());
      this._mediaStream = null;
    }
    document.querySelector('#camera-container').style.display = 'none';
    document.querySelector('#start-camera-button').style.display = 'block';
    document.querySelector('#file-upload-container').style.display = 'block';
  }

  // --- Logika Form Submit (Tetap Sama) ---
  _initFormSubmit() {
    const form = document.querySelector('#add-story-form');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submitButton = document.querySelector('#submit-button');
      const description = document.querySelector('#story-description').value;
      const lat = document.querySelector('#story-lat').value;
      const lon = document.querySelector('#story-lon').value;
      const photo = this._capturedImageFile || document.querySelector('#story-image').files[0];

      if (!description || !photo) {
        this._updateStatusMessage('Description and image are required.', 'error');
        return;
      }
      if (photo.size > 1000000) {
        this._updateStatusMessage('Image size must be less than 1MB.', 'error');
        return;
      }
      if (!lat || !lon) {
        this._updateStatusMessage('Please select a location on the map.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('description', description);
      formData.append('photo', photo);
      formData.append('lat', lat);
      formData.append('lon', lon);

      try {
        this._updateStatusMessage('Submitting...', 'loading');
        submitButton.disabled = true;
        const response = await addNewStory(formData);
        if (response.error) { throw new Error(response.message); }
        this._updateStatusMessage('Story added successfully! Redirecting...', 'success');
        setTimeout(() => { window.location.hash = '#/'; }, 2000);
      } catch (error) {
        this._updateStatusMessage(`Error: ${error.message}`, 'error');
      } finally {
        submitButton.disabled = false;
        this._capturedImageFile = null;
      }
    });
  }

  // --- Logika Helper (Preview Gambar & Peta) ---
  _initImagePreview() {
    const imageInput = document.querySelector('#story-image');
    const imagePreview = document.querySelector('#image-preview');
    imageInput.addEventListener('change', () => {
      const file = imageInput.files[0];
      if (file) {
        this._capturedImageFile = null;
        const reader = new FileReader();
        reader.onload = (e) => {
          imagePreview.src = e.target.result;
          imagePreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
      }
    });
  }

  _initMap() {
    const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' });
    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri &mdash; Source: Esri...' });
    const baseMaps = { Streets: streets, Satellite: satellite };

    this._map = L.map('add-story-map', { layers: [streets] }).setView([-2.5489, 118.0149], 5);
    L.control.layers(baseMaps).addTo(this._map);

    this._map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      document.querySelector('#story-lat').value = lat;
      document.querySelector('#story-lon').value = lng;
      document.querySelector('#coordinates-info').textContent = `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      
      if (this._marker) { this._map.removeLayer(this._marker); }
      this._marker = L.marker([lat, lng])
        .addTo(this._map)
        .bindPopup('Location selected!')
        .openPopup();
      this._updateStatusMessage('Location selected!', 'info');
    });
  }

  _updateStatusMessage(message, type) {
    const statusElement = document.querySelector('#status-message');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type}`;
    statusElement.style.display = 'block';
  }
}

