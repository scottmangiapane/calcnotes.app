export const desktop = ('__TAURI_INTERNALS__' in window) ? import('./desktop') : null;

export const macApp = Boolean(desktop) && navigator.userAgent.includes('Macintosh');

if (desktop) {
  document.documentElement.classList.add('desktop');
}
