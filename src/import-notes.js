import { desktop } from './desktop-app';
import { importNotes } from './notes';

function pickFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.accept = '.json,application/json';
    input.type = 'file';
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', () => input.files[0].text().then(resolve, reject));
    input.click();
  });
}

// Gives what was imported or why it couldn't be, or null if no file was picked.
export async function pickAndImport() {
  let contents;
  try {
    contents = await (desktop ? desktop.then(({ openFile }) => openFile()) : pickFile());
  } catch {
    return { error: "Couldn't read that file" };
  }
  if (contents === null) {
    return null;
  }
  try {
    return importNotes(contents);
  } catch (error) {
    return { error: error.message };
  }
}
