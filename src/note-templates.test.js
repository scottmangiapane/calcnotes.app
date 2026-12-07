import { describe, expect, test } from 'vitest';

import { evaluateLine } from './evaluate-line';
import { formatOutput } from './format-output';
import { STARTER_NOTE } from './note-templates';

// The welcome note teaches by example, so its answers must stay right.
describe('welcome note', () => {
  const scope = {};
  const results = STARTER_NOTE.split('\n').map((line) => ({ line, ...evaluateLine(line, scope) }));
  const shown = Object.fromEntries(results
    .filter(({ output }) => output !== undefined && typeof output !== 'function')
    .map(({ line, output, roundsItself }) => [line, formatOutput(output, roundsItself ? 'full' : 'auto', false)]));

  test('shows the answers it describes', () => {
    expect(shown).toEqual({
      '1,250 * 12': '15000',
      '2 + 2': '4',
      '2 cups + 3 tablespoon to ml': '518.18 ml',
      '5 km to mi': '3.11 mi',
      '72 degF to degC': '22.22 degC',
      'price = 24.50': '24.5',
      'quantity = 3': '3',
      'sin(30 deg)': '0.5',
      'subtotal = price * quantity': '73.5',
      'tax = subtotal * 8%': '5.88',
      'tip(total, 20)': '15.88',
      'total = subtotal + tax': '79.38',
    });
  });

  test('only fails on the line that demonstrates the red dot', () => {
    const failed = results.filter(({ error }) => error);
    expect(failed.map(({ line, error }) => [line, error])).toEqual([
      ['total + shipping', 'Undefined symbol shipping'],
    ]);
  });

  test('has no ambiguous commas', () => {
    expect(results.filter(({ warning }) => warning)).toEqual([]);
  });
});
