// Notifications système (toasts Windows / OS via l'API Web Notifications)
export function notifySupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notifyPermission() {
  return notifySupported() ? Notification.permission : "unsupported";
}

export async function requestNotifyPermission() {
  if (!notifySupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function notify(title, body, opts = {}) {
  try {
    if (notifySupported() && Notification.permission === "granted") {
      const n = new Notification(title, { body, badge: undefined, silent: false, ...opts });
      setTimeout(() => n.close(), 8000);
      return n;
    }
  } catch { /* ignore */ }
  return null;
}
