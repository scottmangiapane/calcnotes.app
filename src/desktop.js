import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';

export { relaunch };

let updating;

export async function showWindow() {
  const appWindow = getCurrentWindow();
  await appWindow.show();
  await appWindow.setFocus();
}

// Gives the contents of the file that's picked, or null if none is.
export function openFile() {
  return invoke('open_file');
}

// Asks where to save it first.
export function saveFile(name, contents) {
  return invoke('save_file', { name, contents });
}

export function setWindowTitle(title) {
  getCurrentWindow().setTitle(title);
}

export function matchWindowToTheme(theme) {
  const appWindow = getCurrentWindow();
  const style = getComputedStyle(document.documentElement);
  appWindow.setBackgroundColor(style.getPropertyValue('--bg').trim());
  // Forcing light or dark would also stop the page seeing system changes, which Auto needs.
  appWindow.setTheme((theme === 'auto') ? null : style.colorScheme);
}

// Calls back when that item is chosen from the menu bar. Returns a function that stops it.
export function watchMenuBar(item, callback) {
  const unlisten = listen(item, callback);
  return () => unlisten.then((stop) => stop());
}

// Calls back now and whenever the window enters or leaves full screen. Returns a function that stops it.
export function watchFullscreen(callback) {
  const appWindow = getCurrentWindow();
  const update = async () => callback(await appWindow.isFullscreen());
  update();
  const unlisten = appWindow.onResized(update);
  return () => unlisten.then((stop) => stop());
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
