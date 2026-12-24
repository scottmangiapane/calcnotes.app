import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NEW_NOTE, STARTER_NOTE } from './note-templates';
import {
  backUpNotes,
  createNote,
  deleteNote,
  importNotes,
  loadNote,
  loadNotes,
  loadPinned,
  noteKey,
  noteName,
  openWelcomeNote,
  pickNote,
  restoreNote,
  saveLastViewed,
  saveNote,
  setPinned,
  undoImport,
} from './notes';

let storage;

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.get(key) ?? null,
    removeItem: (key) => storage.delete(key),
    setItem: vi.fn((key, value) => storage.set(key, String(value))),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function seed(notes) {
  for (const [id, text] of Object.entries(notes)) {
    storage.set(noteKey(id), JSON.stringify(text));
  }
  storage.set('notes', JSON.stringify(Object.keys(notes)));
}

const savedIndex = () => JSON.parse(storage.get('notes'));
const noteKeys = () => [...storage.keys()].filter((key) => key.startsWith('note:'));

describe('loadNotes', () => {
  test('gives new visitors the welcome note', () => {
    const ids = loadNotes();
    expect(ids).toHaveLength(1);
    expect(loadNote(ids[0])).toBe(STARTER_NOTE);
    expect(savedIndex()).toEqual(ids);
  });

  test('loads saved notes without changing anything', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    expect(loadNotes()).toEqual(['a', 'b']);
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  test('moves the single note saved before notes existed into a note', () => {
    storage.set('text', JSON.stringify('# Old note\n2 * 3'));
    const ids = loadNotes();
    expect(ids).toHaveLength(1);
    expect(loadNote(ids[0])).toBe('# Old note\n2 * 3');
    expect(storage.has('text')).toBe(false);
  });

  test('keeps an old single note saved by an outdated tab as an extra note', () => {
    seed({ a: '# Road trip' });
    storage.set('text', JSON.stringify('# From an old tab'));
    const ids = loadNotes();
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe('a');
    expect(loadNote(ids[0])).toBe('# From an old tab');
    expect(storage.has('text')).toBe(false);
  });
});

describe('loadNote', () => {
  test('gives an empty note for a missing id', () => {
    expect(loadNote('missing')).toBe('');
  });
});

describe('pickNote', () => {
  test('prefers the requested note over the last one viewed', () => {
    saveLastViewed('b');
    expect(pickNote('c', ['a', 'b', 'c'])).toBe('c');
  });

  test.each(['', 'missing'])('reopens the last note viewed when %j is requested', (requestedId) => {
    saveLastViewed('b');
    expect(pickNote(requestedId, ['a', 'b', 'c'])).toBe('b');
  });

  test('falls back to the last note edited when the last one viewed is gone', () => {
    saveLastViewed('deleted');
    expect(pickNote('', ['a', 'b'])).toBe('a');
  });

  test('falls back to the last note edited when none has been viewed', () => {
    expect(pickNote('', ['a', 'b'])).toBe('a');
  });
});

describe('createNote', () => {
  test('adds a note from the template to the front of the list', () => {
    seed({ a: '# Road trip' });
    const id = createNote();
    expect(savedIndex()).toEqual([id, 'a']);
    expect(loadNote(id)).toBe(NEW_NOTE);
  });

  test('never reuses an id that is taken', () => {
    seed({ aaaaaa: '# Road trip' });
    const taken = (parseInt('aaaaaa', 36) + 0.5) / 36 ** 6;
    vi.spyOn(Math, 'random').mockReturnValueOnce(taken).mockReturnValueOnce(0.5);
    const id = createNote();
    expect(id).not.toBe('aaaaaa');
    expect(loadNote('aaaaaa')).toBe('# Road trip');
  });
});

describe('openWelcomeNote', () => {
  test('finds the welcome note if it is unedited', () => {
    seed({ a: '# Road trip', b: STARTER_NOTE });
    expect(openWelcomeNote()).toBe('b');
    expect(savedIndex()).toEqual(['a', 'b']);
  });

  test('adds a fresh one and leaves an edited copy alone', () => {
    seed({ a: STARTER_NOTE + '1 + 1' });
    const id = openWelcomeNote();
    expect(savedIndex()).toEqual([id, 'a']);
    expect(loadNote(id)).toBe(STARTER_NOTE);
    expect(loadNote('a')).toBe(STARTER_NOTE + '1 + 1');
  });
});

describe('saveNote', () => {
  test('saves the text and moves the note to the front', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    const ids = saveNote('b', '# Groceries\neggs = 4.29', ['a', 'b']);
    expect(ids).toEqual(['b', 'a']);
    expect(savedIndex()).toEqual(['b', 'a']);
    expect(loadNote('b')).toBe('# Groceries\neggs = 4.29');
  });

  test('leaves the list alone when the note is already first', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    const ids = ['a', 'b'];
    expect(saveNote('a', '# Road trip!', ids)).toBe(ids);
    expect(localStorage.setItem).toHaveBeenCalledTimes(1);
  });
});

describe('deleteNote', () => {
  test('removes the note and returns the rest', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    expect(deleteNote('a')).toEqual(['b']);
    expect(savedIndex()).toEqual(['b']);
    expect(noteKeys()).toEqual([noteKey('b')]);
  });

  test('replaces the last note with the welcome note', () => {
    seed({ a: '# Road trip' });
    const ids = deleteNote('a');
    expect(ids).toHaveLength(1);
    expect(ids[0]).not.toBe('a');
    expect(loadNote(ids[0])).toBe(STARTER_NOTE);
    expect(noteKeys()).toEqual([noteKey(ids[0])]);
  });

  test('never saves an empty list, which other tabs would race to fill', () => {
    seed({ a: '# Road trip' });
    deleteNote('a');
    const savedLists = localStorage.setItem.mock.calls.filter(([key]) => key === 'notes');
    expect(savedLists.map(([, value]) => JSON.parse(value))).not.toContainEqual([]);
  });
});

describe('setPinned', () => {
  test('pins and unpins notes', () => {
    expect(loadPinned()).toEqual([]);
    setPinned('a', true);
    setPinned('b', true);
    setPinned('b', true);
    expect(loadPinned()).toEqual(['a', 'b']);
    setPinned('a', false);
    expect(loadPinned()).toEqual(['b']);
  });

  test('forgets the pin of a deleted note', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    setPinned('a', true);
    deleteNote('a');
    expect(loadPinned()).toEqual([]);
  });
});

describe('restoreNote', () => {
  test('brings a deleted note back to the front', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    deleteNote('b');
    restoreNote({ id: 'b', replacement: null, text: '# Groceries' });
    expect(savedIndex()).toEqual(['b', 'a']);
    expect(loadNote('b')).toBe('# Groceries');
  });

  test('puts a note back where it was, still pinned', () => {
    seed({ a: '# Road trip', b: '# Groceries', c: '# Rent' });
    setPinned('b', true);
    deleteNote('b');
    restoreNote({ id: 'b', index: 1, pinned: true, replacement: null, text: '# Groceries' });
    expect(savedIndex()).toEqual(['a', 'b', 'c']);
    expect(loadPinned()).toEqual(['b']);
  });

  test('removes the welcome note that replaced it if untouched', () => {
    seed({ a: '# Road trip' });
    const [replacement] = deleteNote('a');
    restoreNote({ id: 'a', replacement, text: '# Road trip' });
    expect(savedIndex()).toEqual(['a']);
    expect(noteKeys()).toEqual([noteKey('a')]);
  });

  test('keeps the welcome note if it was edited in the meantime', () => {
    seed({ a: '# Road trip' });
    const [replacement] = deleteNote('a');
    saveNote(replacement, STARTER_NOTE + '\n1 + 1', [replacement]);
    restoreNote({ id: 'a', replacement, text: '# Road trip' });
    expect(savedIndex()).toEqual(['a', replacement]);
  });
});

describe('backUpNotes', () => {
  test('includes every note in order, with its pin', () => {
    seed({ a: '# Road trip\n"quoted" \\ é', b: '# Groceries' });
    setPinned('b', true);
    expect(JSON.parse(backUpNotes())).toEqual({
      app: 'CalcNotes',
      version: 1,
      notes: [
        { id: 'a', pinned: false, text: '# Road trip\n"quoted" \\ é' },
        { id: 'b', pinned: true, text: '# Groceries' },
      ],
    });
  });
});

describe('importNotes', () => {
  const backup = (...notes) => JSON.stringify({ app: 'CalcNotes', version: 1, notes });

  test('restores an export with its order and pins', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    setPinned('b', true);
    const contents = backUpNotes();
    storage.clear();
    seed({ c: '# Rent' });
    const { added, skipped } = importNotes(contents);
    expect(skipped).toBe(0);
    expect(savedIndex()).toEqual([...added.map(({ id }) => id), 'c']);
    expect(savedIndex().map(loadNote)).toEqual(['# Road trip', '# Groceries', '# Rent']);
    expect(loadPinned()).toEqual([added[1].id]);
  });

  test('changes nothing when every note is already here', () => {
    seed({ a: '# Road trip', b: '# Groceries' });
    setPinned('a', true);
    const before = new Map(storage);
    const contents = backUpNotes();
    setPinned('a', true);
    expect(importNotes(contents)).toEqual({ added: [], skipped: 2 });
    expect(storage).toEqual(before);
  });

  test('adds a changed note beside the one that is here', () => {
    seed({ a: '# Road trip\nmiles = 500' });
    const { added } = importNotes(backup({ id: 'a', pinned: false, text: '# Road trip\nmiles = 480' }));
    expect(savedIndex()).toEqual([added[0].id, 'a']);
    expect(added[0].id).not.toBe('a');
    expect(loadNote('a')).toBe('# Road trip\nmiles = 500');
  });

  test.each([
    ['not json', "That isn't a CalcNotes backup"],
    ['null', "That isn't a CalcNotes backup"],
    ['{"notes":[]}', "That isn't a CalcNotes backup"],
    ['{"app":"CalcNotes","version":1}', "That isn't a CalcNotes backup"],
    [backup({ text: '# Fine' }, { text: 5 }), "That isn't a CalcNotes backup"],
    [backup({ text: '# Fine' }, null), "That isn't a CalcNotes backup"],
    ['{"app":"CalcNotes","version":2,"notes":{}}', 'That backup needs a newer CalcNotes'],
  ])('imports nothing from %j', (contents, message) => {
    seed({ a: '# Road trip' });
    const before = new Map(storage);
    expect(() => importNotes(contents)).toThrow(message);
    expect(storage).toEqual(before);
  });

  test('leaves nothing behind when storage fills up', () => {
    seed({ a: '# Road trip' });
    let writes = 0;
    localStorage.setItem.mockImplementation((key, value) => {
      if (key.startsWith('note:') && ++writes === 3) {
        throw new Error('QuotaExceededError');
      }
      storage.set(key, value);
    });
    expect(() => importNotes(backup({ pinned: true, text: '1' }, { text: '2' }, { text: '3' }))).toThrow('Not enough space');
    expect(savedIndex()).toEqual(['a']);
    expect(noteKeys()).toEqual([noteKey('a')]);
    expect(loadPinned()).toEqual([]);
  });

  test('can be undone, except for notes edited since', () => {
    seed({ a: '# Road trip' });
    const { added } = importNotes(backup({ text: '# One' }, { text: '# Two' }));
    const [one, two] = added.map(({ id }) => id);
    saveNote(two, '# Two\n2 + 2', savedIndex());
    undoImport(added);
    expect(savedIndex()).toEqual([two, 'a']);
    expect(storage.has(noteKey(one))).toBe(false);
  });
});

describe('noteName', () => {
  test.each([
    ['# Road trip\nmiles = 480', 'Road trip'],
    ['## Budget ##', 'Budget ##'],
    ['\n\n   #   Spaced out   \n', 'Spaced out'],
    ['#\n# \n# Third line', 'Third line'],
    ['2 + 2', '2 + 2'],
    [NEW_NOTE, 'New note'],
    [STARTER_NOTE, 'Welcome to CalcNotes'],
  ])('names %j as %j', (text, name) => {
    expect(noteName(text)).toBe(name);
  });

  test.each(['', '   \n\n', '#', '# ', '# \n#'])('calls %j Untitled', (text) => {
    expect(noteName(text)).toBe('Untitled');
  });
});
