import { describe, expect, test } from 'vitest';

import { readCommas } from './commas';

describe('readCommas', () => {
  test('leaves lines without grouped numbers alone', () => {
    expect(readCommas('2 + 2')).toEqual({ separated: null, thousands: '2 + 2' });
    expect(readCommas('max(2, 100)')).toEqual({ separated: null, thousands: 'max(2, 100)' });
  });

  test.each([
    ['1,250.50 * 12', '1250.50 * 12'],
    ['salary = 84,500', 'salary = 84500'],
    ['1,234,567', '1234567'],
    ['f(x) = x * 1,000', 'f(x) = x * 1000'],
  ])('reads %s as thousands separators', (line, thousands) => {
    expect(readCommas(line)).toEqual({ separated: null, thousands });
  });

  test.each([
    ['max(2,100)', 'max(2100)'],
    ['[1,200]', '[1200]'],
    ['max(1,000, 2,000)', 'max(1000, 2000)'],
    ['f([1,500])', 'f([1500])'],
  ])('keeps the other reading of %s when inside brackets', (line, thousands) => {
    expect(readCommas(line)).toEqual({ separated: line, thousands });
  });

  test('only keeps commas that are inside brackets in the other reading', () => {
    expect(readCommas('1,000 + max(2,100)')).toEqual({
      separated: '1000 + max(2,100)',
      thousands: '1000 + max(2100)',
    });
  });

  test('ignores commas that are not between groups of three digits', () => {
    expect(readCommas('1234,567')).toEqual({ separated: null, thousands: '1234,567' });
    expect(readCommas('1,23')).toEqual({ separated: null, thousands: '1,23' });
  });

  test('leaves commas in strings and comments alone', () => {
    expect(readCommas('"1,000"').thousands).toBe('"1,000"');
    expect(readCommas('5 # costs 1,000').thousands).toBe('5 # costs 1,000');
  });
});
