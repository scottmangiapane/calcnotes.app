import { describe, expect, test } from 'vitest';

import { searchNotes } from './search-notes';

const NOTES = [
  { id: 'a', name: 'Groceries', text: '# Groceries\neggs = 4.29\nroad snacks = 12' },
  { id: 'b', name: 'Road trip', text: '# Road trip\nmiles = 480' },
  { id: 'c', name: 'Rent', text: '# Rent\n  rent = 1850  ' },
];

const ids = (query) => searchNotes(NOTES, query).map(({ id }) => id);

describe('searchNotes', () => {
  test.each(['', '   '])('keeps every note in order for %j', (query) => {
    expect(searchNotes(NOTES, query)).toEqual(NOTES);
  });

  test('puts name matches ahead of content matches', () => {
    expect(ids('road')).toEqual(['b', 'a']);
  });

  test('ignores case and word order', () => {
    expect(ids('TRIP road')).toEqual(['b']);
  });

  test('needs every word to match', () => {
    expect(ids('road eggs')).toEqual(['a']);
    expect(ids('road missing')).toEqual([]);
  });

  test('shows the matching line only when the name is not enough', () => {
    expect(searchNotes(NOTES, '1850')[0].line).toBe('rent = 1850');
    expect(searchNotes(NOTES, 'trip 480')[0].line).toBe('miles = 480');
    expect(searchNotes(NOTES, 'rent')[0].line).toBeUndefined();
  });
});
