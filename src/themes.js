export const AUTO_THEMES = { dark: 'oceanic', light: 'paper' };

export const THEMES = [
  { id: 'auto', label: 'Auto' },
  { id: 'oceanic', label: 'Oceanic' },
  { id: 'material', label: 'Material' },
  { id: 'dracula', label: 'Dracula' },
  { id: 'nord', label: 'Nord' },
  { id: 'gruvbox', label: 'Gruvbox' },
  { id: 'solarized', label: 'Solarized' },
  { id: 'paper', label: 'Paper' },
];

export const THEME_IDS = THEMES.map(({ id }) => id);

export function resolveTheme(theme, prefersLight) {
  if (theme !== 'auto') {
    return theme;
  }
  return prefersLight ? AUTO_THEMES.light : AUTO_THEMES.dark;
}
