import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadSettings, settingsReducer } from './saved-settings';

vi.mock('./desktop-app', () => ({ desktop: null }));

let storage;

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  });
});

afterEach(() => vi.unstubAllGlobals());

const DEFAULTS = { precision: 'auto', separators: false, theme: 'auto' };

describe('loadSettings', () => {
  test('starts with the defaults', () => {
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  test('ignores saved values that no longer exist', () => {
    storage.set('precision', '99');
    storage.set('separators', '"yes"');
    storage.set('theme', '"retired"');
    expect(loadSettings()).toEqual(DEFAULTS);
  });
});

describe('settingsReducer', () => {
  test.each([
    ['UPDATE_PRECISION', 'precision', 0],
    ['UPDATE_PRECISION', 'precision', 'full'],
    ['UPDATE_SEPARATORS', 'separators', true],
    ['UPDATE_THEME', 'theme', 'nord'],
  ])('%s saves %s as %j', (type, key, data) => {
    const state = settingsReducer(DEFAULTS, { type, data });
    expect(state).toEqual({ ...DEFAULTS, [key]: data });
    expect(loadSettings()).toEqual(state);
  });

  test('leaves the state alone for other actions', () => {
    expect(settingsReducer(DEFAULTS, { type: 'OTHER' })).toBe(DEFAULTS);
  });
});
