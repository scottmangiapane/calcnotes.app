import { evaluate, fraction } from 'mathjs';
import { describe, expect, test } from 'vitest';

import { formatFull, formatOutput, PRECISIONS } from './format-output';

const auto = (value) => formatOutput(value, 'auto', false);

describe('auto rounding', () => {
  test.each([
    [4, '4'],
    [2.5, '2.5'],
    [1 / 3, '0.33'],
    [-1 / 3, '-0.33'],
    [123456789.123, '123456789.12'],
    [0, '0'],
  ])('rounds %s to two decimals', (value, expected) => {
    expect(auto(value)).toBe(expected);
  });

  test.each([
    [0.004, '0.004'],
    [0.0004, '0.0004'],
    [1 / 3000, '0.0003333'],
    [-0.00056, '-0.00056'],
    [0.000001234, '0.000001234'],
  ])('keeps significant figures of small value %s instead of rounding to 0', (value, expected) => {
    expect(auto(value)).toBe(expected);
  });

  test('uses scientific notation only for extreme values', () => {
    expect(auto(1e-10)).toBe('1e-10');
    expect(auto(1e21)).toBe('1e+21');
  });
});

describe('fixed decimals', () => {
  test.each([
    [0, 2.4, '2'],
    [1, 1 / 3, '0.3'],
    [2, 1 / 3, '0.33'],
    [4, 2, '2.0000'],
  ])('%s decimals formats %s as %s', (decimals, value, expected) => {
    expect(formatOutput(value, decimals, false)).toBe(expected);
  });

  test('never shows negative zero', () => {
    expect(formatOutput(-0.001, 2, false)).toBe('0.00');
    expect(formatOutput(-0.4, 0, false)).toBe('0');
  });

  test('offers every precision in the settings menu', () => {
    expect(PRECISIONS).toEqual(['auto', 0, 1, 2, 3, 4, 'full']);
  });
});

describe('full precision', () => {
  test('hides floating point noise', () => {
    expect(formatOutput(0.1 + 0.2, 'full', false)).toBe('0.3');
  });

  test('shows 15 significant figures', () => {
    expect(formatOutput(1 / 3, 'full', false)).toBe('0.333333333333333');
  });
});

describe('thousands separators', () => {
  test.each([
    [1234567.891, '1,234,567.89'],
    [-2500, '-2,500'],
    [999, '999'],
    [1000, '1,000'],
  ])('groups %s as %s', (value, expected) => {
    expect(formatOutput(value, 'auto', true)).toBe(expected);
  });

  test('leaves digits after the decimal point alone', () => {
    expect(formatOutput(0.123456, 'full', true)).toBe('0.123456');
  });

  test('applies inside units', () => {
    expect(formatOutput(evaluate('12345 km'), 'auto', true)).toBe('12,345 km');
  });
});

describe('units', () => {
  test.each([
    ['12345 km', '12345 km'],
    ['1500 m', '1500 m'],
    ['2000 g', '2000 g'],
    ['1500 ms', '1500 ms'],
    ['0.0004 km', '0.0004 km'],
    ['1 kN * 2000', '2000 kN'],
  ])('keeps the prefix as typed in %s', (expression, expected) => {
    expect(auto(evaluate(expression))).toBe(expected);
  });

  test.each([
    ['12345 km to Mm', '12.35 Mm'],
    ['5 cm + 2 inch', '10.08 cm'],
    ['10 kg * 9.8 m/s^2', '98 N'],
    ['2 km / 30 minute', '0.06667 km / minute'],
  ])('lets math.js choose for conversions and combined units: %s', (expression, expected) => {
    expect(auto(evaluate(expression))).toBe(expected);
  });
});

describe('other value types', () => {
  test('formats complex numbers, matrices and fractions', () => {
    expect(auto(evaluate('sqrt(-4)'))).toBe('2i');
    expect(auto(evaluate('[1/3, 2]'))).toBe('[0.33, 2]');
    expect(auto(fraction(1, 2))).toBe('1/2');
  });

  test('formats strings and booleans', () => {
    expect(auto('hi')).toBe('"hi"');
    expect(auto(true)).toBe('true');
  });
});

describe('formatFull, used when copying a result', () => {
  test('copies full precision without separators', () => {
    expect(formatFull(1234567.891)).toBe('1234567.891');
    expect(formatFull(1 / 3)).toBe('0.333333333333333');
    expect(formatFull(0.1 + 0.2)).toBe('0.3');
  });

  test('keeps the unit shown on screen', () => {
    expect(formatFull(evaluate('12345 km'))).toBe('12345 km');
    expect(formatFull(evaluate('1240 mi to km'))).toBe('1995.58656 km');
  });
});
