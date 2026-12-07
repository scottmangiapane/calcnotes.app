import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import { AUTO_THEMES, resolveTheme, THEMES } from './themes';

// Only the per-theme colors, not the shading that light themes share.
const css = readFileSync(new URL('./themes.css', import.meta.url), 'utf8').split('/* Themes */')[1];

function variables(id) {
  const block = css.match(new RegExp(String.raw`\[data-theme='${id}'\] \{([^}]*)\}`))?.[1] ?? '';
  return [...block.matchAll(/(--[\w-]+):/g)].map(([, name]) => name).sort();
}

describe('themes', () => {
  test.each(THEMES.filter(({ id }) => id !== 'auto'))('$label sets the same colors as Oceanic', ({ id }) => {
    expect(variables(id)).toEqual(variables('oceanic'));
  });

  test('auto picks a dark and a light theme that exist', () => {
    expect(variables(AUTO_THEMES.dark).length).toBeGreaterThan(0);
    expect(variables(AUTO_THEMES.light).length).toBeGreaterThan(0);
  });

  test('auto follows the system', () => {
    expect(resolveTheme('auto', false)).toBe('oceanic');
    expect(resolveTheme('auto', true)).toBe('paper');
    expect(resolveTheme('nord', true)).toBe('nord');
  });
});
