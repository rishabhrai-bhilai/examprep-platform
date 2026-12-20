// Installing the site as an app (a home-screen icon that opens Pareekshaa in its
// own window, without the browser's address bar).
//
// Chrome and Edge (Android, Windows, Mac) fire `beforeinstallprompt` when the site
// can be installed; we keep that event so the "Install app" button can show the
// browser's own install dialog. iPhones and iPads have no such event: there the
// button explains Share → Add to Home Screen instead. Safari on a Mac (17 and
// later) has no event either; there it explains File → Add to Dock.

let deferredPrompt = null
const listeners = new Set()
const notify = () => listeners.forEach(fn => fn())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // we show our own button instead of the browser's mini-bar
    deferredPrompt = e
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify()
  })
}

// Already opened from the home-screen icon
export const isInstalledApp = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)

export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

// The visitor's system, for the install button's icon: 'android', 'apple'
// (iPhone, iPad, Mac), 'windows', or null for anything else
export const devicePlatform = () => {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent
  if (/Android/i.test(ua)) return 'android'
  if (isIOS() || /Macintosh/.test(ua)) return 'apple'
  if (/Windows/.test(ua)) return 'windows'
  return null
}

// Safari 17+ on a Mac, which installs sites with File → Add to Dock
export const isMacSafari = () => {
  if (typeof navigator === 'undefined' || isIOS()) return false
  const ua = navigator.userAgent
  if (!/Macintosh/.test(ua) || !/Safari\//.test(ua) || /Chrome|Chromium|CriOS|Edg|Firefox|FxiOS|OPR/.test(ua)) return false
  const version = Number(ua.match(/Version\/(\d+)/)?.[1])
  return version >= 17
}

// 'prompt' (the browser can install it now), 'ios' (show the Share-menu steps),
// 'mac-safari' (show the Add to Dock steps), or null (already installed, or this
// browser can't install sites)
export const installMode = () => {
  if (isInstalledApp()) return null
  if (deferredPrompt) return 'prompt'
  if (isIOS()) return 'ios'
  if (isMacSafari()) return 'mac-safari'
  return null
}

export const onInstallChange = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Shows the browser's install dialog; resolves true if the user accepted
export async function promptInstall() {
  if (!deferredPrompt) return false
  const e = deferredPrompt
  deferredPrompt = null
  notify()
  e.prompt()
  const { outcome } = await e.userChoice
  return outcome === 'accepted'
}

// Registers the service worker that makes the site installable (production only,
// so the dev server is never served through it)
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Service worker not registered:', err.message))
  })
}
