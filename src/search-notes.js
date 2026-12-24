const matches = (text, words) => words.every((word) => text.toLowerCase().includes(word));

// Matches every word in any order. Name matches come first, and the rest say which line matched.
export function searchNotes(notes, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const named = notes.filter(({ name }) => matches(name, words));
  const others = notes
    .filter((note) => !named.includes(note) && matches(note.text, words))
    .map((note) => {
      const missing = words.find((word) => !matches(note.name, [word]));
      return { ...note, line: note.text.split('\n').find((line) => matches(line, [missing])).trim() };
    });
  return [...named, ...others];
}
