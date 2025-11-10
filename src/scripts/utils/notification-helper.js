import { subscribeNotification, unsubscribeNotification } from '../data/api';

// VAPID Public Key dari dokumentasi API
const VAPID_PUBLIC_KEY =
  'BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk';

// Fungsi untuk mengonversi VAPID key
const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

// Fungsi untuk meminta izin notifikasi
const requestNotificationPermission = async () => {
  if ('Notification' in window) {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      console.log('Notification permission granted.');
      return true;
    }
  }
  console.log('Notification permission denied or not supported.');
  return false;
};

// Fungsi untuk berlangganan (subscribe)
const subscribe = async () => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.log('Push messaging is not supported.');
    return;
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    try {
      // Minta izin jika belum diberikan
      const permissionGranted = await requestNotificationPermission();
      if (!permissionGranted) return;

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      // Kirim subscription ke server API
      await subscribeNotification(subscription);
      console.log('User is subscribed:', subscription);
      return subscription;
    } catch (error) {
      console.error('Failed to subscribe the user: ', error);
    }
  }
  return subscription;
};

// Fungsi untuk berhenti berlangganan (unsubscribe)
const unsubscribe = async () => {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();

  if (subscription) {
    try {
      await subscription.unsubscribe();
      // Beri tahu server API bahwa subscription telah dihapus
      await unsubscribeNotification(subscription);
      console.log('User is unsubscribed.');
    } catch (error) {
      console.error('Error unsubscribing', error);
    }
  }
};

// Fungsi untuk mengecek status langganan saat ini
const getSubscriptionStatus = async () => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return false;
  }
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return !!subscription;
};

export {
  requestNotificationPermission,
  subscribe,
  unsubscribe,
  getSubscriptionStatus,
};
