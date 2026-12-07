export function isNotificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission() {
  if (!isNotificationsSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestNotificationPermission() {
  if (!isNotificationsSupported()) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendBrowserNotification(title, body) {
  if (!isNotificationsSupported()) return;
  if (window.Notification.permission !== 'granted') return;

  try {
    new window.Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      silent: true,
    });
  } catch {
    // Ignore errors on restricted browser contexts
  }
}
