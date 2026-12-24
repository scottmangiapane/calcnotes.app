import { getCurrentWindow } from '@tauri-apps/api/window';
import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';

export { relaunch };

let updating;

export function setWindowTitle(title) {
  getCurrentWindow().setTitle(title);
}

// The background shows through the macOS title bar, so blend it the same way the
// page blends its own titlebar.
function titlebarColor() {
  const canvas = document.createElement('canvas');
  canvas.height = canvas.width = 1;
  const context = canvas.getContext('2d');
  for (const element of [document.documentElement, document.querySelector('.titlebar')]) {
    context.fillStyle = getComputedStyle(element).backgroundColor;
    context.fillRect(0, 0, 1, 1);
  }
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return [red, green, blue, 255];
}

export function matchWindowToTheme(theme) {
  const appWindow = getCurrentWindow();
  appWindow.setBackgroundColor(titlebarColor());
  // Forcing light or dark would also stop the page seeing system changes, which Auto needs.
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  appWindow.setTheme((theme === 'auto') ? null : scheme);
}

// Installs a newer release in the background and gives its version, or null if there isn't one.
export function installUpdate() {
  updating ??= check().then(async (update) => {
    if (!update) {
      return null;
    }
    await update.downloadAndInstall();
    return update.version;
  });
  return updating;
}
