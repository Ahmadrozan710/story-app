import CONFIG from '../utils/config';

const ENDPOINTS = {
  REGISTER: `${CONFIG.BASE_URL}/register`,
  LOGIN: `${CONFIG.BASE_URL}/login`,
  GET_ALL_STORIES: `${CONFIG.BASE_URL}/stories`,
  ADD_NEW_STORY: `${CONFIG.BASE_URL}/stories`,
  // [BARU] Endpoint untuk Push Notification
  SUBSCRIBE_NOTIFICATION: `${CONFIG.BASE_URL}/notifications/subscribe`,
};

// --- Helper untuk Autentikasi ---
export function setAuthToken(token) {
  sessionStorage.setItem('authToken', token);
}
export function getAuthToken() {
  return sessionStorage.getItem('authToken');
}
export function clearAuthToken() {
  sessionStorage.removeItem('authToken');
}

// --- Fungsi API (Register, Login, Stories - TETAP SAMA) ---
export async function registerUser(userData) {
  try {
    const response = await fetch(ENDPOINTS.REGISTER, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}
export async function loginUser(credentials) {
  try {
    const response = await fetch(ENDPOINTS.LOGIN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}
export async function getAllStories() {
  const token = getAuthToken();
  if (!token) { return { error: true, message: 'No auth token found. Please login.' }; }
  try {
    const response = await fetch(ENDPOINTS.GET_ALL_STORIES, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}
export async function addNewStory(formData) {
  const token = getAuthToken();
  if (!token) { return { error: true, message: 'No auth token found. Please login.' }; }
  try {
    const response = await fetch(ENDPOINTS.ADD_NEW_STORY, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}

// --- [BARU] Fungsi API Notifikasi ---

/**
 * Mengirim data subscription ke server
 * @param {PushSubscription} subscription
 */
export async function subscribeNotification(subscription) {
  const token = getAuthToken();
  if (!token) { return { error: true, message: 'No auth token found.' }; }

  const { endpoint } = subscription;
  const keys = subscription.toJSON().keys;

  try {
    const response = await fetch(ENDPOINTS.SUBSCRIBE_NOTIFICATION, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: endpoint,
        keys: {
          p256dh: keys.p256dh,
          auth: keys.auth,
        },
      }),
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}

/**
 * Menghapus data subscription dari server
 * @param {PushSubscription} subscription
 */
export async function unsubscribeNotification(subscription) {
  const token = getAuthToken();
  if (!token) { return { error: true, message: 'No auth token found.' }; }

  const { endpoint } = subscription;

  try {
    const response = await fetch(ENDPOINTS.SUBSCRIBE_NOTIFICATION, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ endpoint: endpoint }),
    });
    return await response.json();
  } catch (error) {
    return { error: true, message: error.message };
  }
}