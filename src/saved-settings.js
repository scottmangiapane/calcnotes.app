import { useLayoutEffect } from 'react';

import { desktop } from './desktop-app';
import { PRECISIONS } from './format-output';
import { resolveTheme, THEME_IDS } from './themes';

export function loadSettings() {
  const savedPrecision = JSON.parse(localStorage.getItem('precision'));
  const precision = PRECISIONS.includes(savedPrecision) ? savedPrecision : 'auto';
  const separators = JSON.parse(localStorage.getItem('separators')) === true;
  const savedTheme = JSON.parse(localStorage.getItem('theme'));
  const theme = THEME_IDS.includes(savedTheme) ? savedTheme : 'auto';
  return { precision, separators, theme };
}

export function settingsReducer(state, action) {
  switch (action.type) {
    case 'UPDATE_PRECISION':
      localStorage.setItem('precision', JSON.stringify(action.data));
      return { ...state, precision: action.data };
    case 'UPDATE_SEPARATORS':
      localStorage.setItem('separators', JSON.stringify(action.data));
      return { ...state, separators: action.data };
    case 'UPDATE_THEME':
      localStorage.setItem('theme', JSON.stringify(action.data));
      return { ...state, theme: action.data };
    default:
      return state;
  }
}

export function useTheme(theme) {
  useLayoutEffect(() => {
    const query = matchMedia('(prefers-color-scheme: light)');
    function apply() {
      document.documentElement.dataset.theme = resolveTheme(theme, query.matches);
      desktop?.then(({ matchWindowToTheme }) => matchWindowToTheme(theme));
    }
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [theme]);
}
