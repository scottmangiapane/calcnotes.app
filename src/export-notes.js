import { desktop } from './desktop-app';
import { backUpNotes } from './notes';

export function exportNotes() {
  // The Swedish date format is YYYY-MM-DD.
  const name = `CalcNotes ${ new Date().toLocaleDateString('sv') }.json`;
  const contents = backUpNotes();
  if (desktop) {
    desktop.then(({ saveFile }) => saveFile(name, contents));
    return;
  }
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
