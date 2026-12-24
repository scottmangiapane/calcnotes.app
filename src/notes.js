import { NEW_NOTE, STARTER_NOTE } from './note-templates';

const INDEX = 'notes';
const PINNED = 'pinned';
export const LAST_VIEWED = 'lastViewed';

export const noteKey = (id) => 'note:' + id;

function newId(ids) {
  let id;
  do {
    id = Math.random().toString(36).slice(2, 8);
  } while (ids.includes(id));
  return id;
}

function addNote(ids, json) {
  const id = newId(ids);
  localStorage.setItem(noteKey(id), json);
  return id;
}

function saveIndex(ids) {
  localStorage.setItem(INDEX, JSON.stringify(ids));
}

export function loadNote(id) {
  return JSON.parse(localStorage.getItem(noteKey(id))) ?? '';
}

// Most recently edited first. New visitors get the starter note, and the single note
// saved before notes existed becomes a note.
export function loadNotes() {
  let ids = JSON.parse(localStorage.getItem(INDEX)) ?? [];
  const legacy = localStorage.getItem('text');
  if (legacy !== null || ids.length === 0) {
    ids = [addNote(ids, legacy ?? JSON.stringify(STARTER_NOTE)), ...ids];
    saveIndex(ids);
    localStorage.removeItem('text');
  }
  return ids;
}

export function loadPinned() {
  return JSON.parse(localStorage.getItem(PINNED)) ?? [];
}

export function setPinned(id, pinned) {
  const others = loadPinned().filter((other) => other !== id);
  localStorage.setItem(PINNED, JSON.stringify(pinned ? [...others, id] : others));
}

// The requested note if it exists, then the last one viewed, then the last one edited.
export function pickNote(requestedId, ids) {
  const candidates = [requestedId, JSON.parse(localStorage.getItem(LAST_VIEWED))];
  return candidates.find((id) => ids.includes(id)) ?? ids[0];
}

export function saveLastViewed(id) {
  localStorage.setItem(LAST_VIEWED, JSON.stringify(id));
}

export function createNote(text = NEW_NOTE) {
  const ids = loadNotes();
  const id = addNote(ids, JSON.stringify(text));
  saveIndex([id, ...ids]);
  return id;
}

// Reuses an unedited welcome note if there is one.
export function openWelcomeNote() {
  return loadNotes().find((id) => loadNote(id) === STARTER_NOTE) ?? createNote(STARTER_NOTE);
}

// Never saves an empty index, or another open tab would race this one to replace it.
export function deleteNote(id) {
  let ids = loadNotes().filter((other) => other !== id);
  if (ids.length === 0) {
    ids = [addNote([id], JSON.stringify(STARTER_NOTE))];
  }
  saveIndex(ids);
  localStorage.removeItem(noteKey(id));
  setPinned(id, false);
  return ids;
}

// Undoes deleteNote, dropping the welcome note it added if that's still untouched.
export function restoreNote({ id, index = 0, pinned = false, replacement, text }) {
  localStorage.setItem(noteKey(id), JSON.stringify(text));
  const keepReplacement = loadNote(replacement) !== STARTER_NOTE;
  const ids = loadNotes().filter((other) => other !== id && (other !== replacement || keepReplacement));
  saveIndex(ids.toSpliced(index, 0, id));
  setPinned(id, pinned);
  if (!keepReplacement) {
    localStorage.removeItem(noteKey(replacement));
  }
}

export function saveNote(id, text, ids) {
  localStorage.setItem(noteKey(id), JSON.stringify(text));
  if (ids[0] === id) {
    return ids;
  }
  const reordered = [id, ...ids.filter((other) => other !== id)];
  saveIndex(reordered);
  return reordered;
}

export function noteName(text) {
  return text.match(/^[\s#]*([^\s#].*)$/m)?.[1].trim() || 'Untitled';
}
