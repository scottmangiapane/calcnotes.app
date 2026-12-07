import { format, isUnit } from 'mathjs';
import { describe, expect, test } from 'vitest';

import { evaluateLine } from './evaluate-line';

function evaluateLines(lines) {
  const scope = {};
  return { results: lines.map((line) => evaluateLine(line, scope)), scope };
}

describe('evaluateLine', () => {
  test('calculates a line', () => {
    expect(evaluateLine('2 + 2', {})).toEqual({
      error: undefined,
      output: 4,
      roundsItself: false,
      warning: undefined,
    });
  });

  test('gives no output or error for blank lines and comments', () => {
    for (const line of ['', '   ', '# a comment']) {
      const { error, output } = evaluateLine(line, {});
      expect(error).toBeUndefined();
      expect(output).toBeUndefined();
    }
  });

  test('reports errors', () => {
    expect(evaluateLine('total + shipping', {}).error).toBe('Undefined symbol total');
    expect(evaluateLine('2 +', {}).error).toMatch(/Unexpected end of expression/);
  });

  test('carries variables to later lines', () => {
    const { results, scope } = evaluateLines(['price = 24.50', 'price * 3']);
    expect(results[1].output).toBe(73.5);
    expect(scope.price).toBe(24.5);
  });

  test('defines and calls functions', () => {
    const { results } = evaluateLines(['tip(bill, pct) = bill * pct / 100', 'tip(80, 20)']);
    expect(typeof results[0].output).toBe('function');
    expect(results[1].output).toBe(16);
  });

  test('handles units', () => {
    const { output } = evaluateLine('5 km to mi', {});
    expect(isUnit(output)).toBe(true);
    expect(format(output, { precision: 3 })).toBe('3.11 mi');
  });

  test('a failed line does not stop later lines', () => {
    const { results } = evaluateLines(['x = oops', 'y = 2', 'y * 3']);
    expect(results[0].error).toBeDefined();
    expect(results[2].output).toBe(6);
  });
});

describe('commas', () => {
  test('reads commas outside brackets as thousands separators', () => {
    const result = evaluateLine('1,250.50 * 12', {});
    expect(result.output).toBe(15006);
    expect(result.warning).toBeUndefined();
  });

  test('warns when a comma in brackets could mean either', () => {
    const result = evaluateLine('max(2,100)', {});
    expect(result.output).toBe(2100);
    expect(result.warning).toMatch(/thousands separators/);
  });

  test('does not warn when a space makes the meaning clear', () => {
    const result = evaluateLine('max(2, 100)', {});
    expect(result.output).toBe(100);
    expect(result.warning).toBeUndefined();
  });

  test('does not warn when both readings give the same answer', () => {
    expect(evaluateLine('(1,000)', {}).warning).toBeUndefined();
  });

  test('does not warn when the separator reading is the only one that works', () => {
    const result = evaluateLine('sqrt(1,000,000)', {});
    expect(result.output).toBe(1000);
    expect(result.warning).toBeUndefined();
  });

  test('falls back to separate values when thousands do not work', () => {
    const result = evaluateLine('atan2(1,000)', {});
    expect(result.output).toBeCloseTo(Math.PI / 2);
    expect(result.error).toBeUndefined();
    expect(result.warning).toBeUndefined();
  });

  test('assigns only the reading that was used', () => {
    const { results, scope } = evaluateLines(['y = atan2(1,000)', 'x = max(2,100)', 'x']);
    expect(scope.y).toBeCloseTo(Math.PI / 2);
    expect(results[2].output).toBe(2100);
  });
});

describe('roundsItself', () => {
  test.each([
    'round(pi, 4)',
    'x = round(2.5)',
    '(round(1.234, 2))',
    'a = 1; round(a)',
  ])('is true when the result comes from round(): %s', (line) => {
    expect(evaluateLine(line, {}).roundsItself).toBe(true);
  });

  test.each([
    '1 + round(2)',
    'round(1); 5',
    'pi',
    'f(x) = round(x)',
  ])('is false otherwise: %s', (line) => {
    expect(evaluateLine(line, {}).roundsItself).toBe(false);
  });
});
