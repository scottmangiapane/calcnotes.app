import { createContext, useEffect, useLayoutEffect, useReducer } from 'react';

import Editor from './Editor';
import { PRECISIONS } from './format-output';
import { LAST_VIEWED, loadNote, loadNotes, noteKey, noteName, pickNote, saveLastViewed, saveNote } from './notes';
import Solutions from './Solutions';
import SplitPane from './SplitPane';
import { resolveTheme, THEME_IDS } from './themes';
import Titlebar from './Titlebar';
import UpdateToast from './UpdateToast';

import './App.css';
import './themes.css';

export const AppContext = createContext();

export const desktop = ('__TAURI_INTERNALS__' in window) ? import('./desktop') : null;

export const macApp = Boolean(desktop) && navigator.userAgent.includes('Macintosh');

if (desktop) {
  document.documentElement.classList.add('desktop');
}

// The URL hash picks the note, so each tab can show a different one.
function loadSaved() {
  const notes = loadNotes();
  const noteId = pickNote(location.hash.slice(1), notes);
  const savedPrecision = JSON.parse(localStorage.getItem('precision'));
  const precision = PRECISIONS.includes(savedPrecision) ? savedPrecision : 'auto';
  const separators = JSON.parse(localStorage.getItem('separators')) === true;
  const savedTheme = JSON.parse(localStorage.getItem('theme'));
  const theme = THEME_IDS.includes(savedTheme) ? savedTheme : 'auto';
  return { noteId, notes, precision, separators, text: loadNote(noteId), theme };
}

function App() {
  const [state, dispatch] = useReducer(appReducer, null, () => ({ editorWidth: 0, ...loadSaved() }));

  useEffect(() => {
    const load = () => dispatch({ type: 'LOAD_SAVED', data: loadSaved() });
    function onStorage(event) {
      const otherNote = event.key?.startsWith('note:') && event.key !== noteKey(location.hash.slice(1));
      if (!otherNote && event.key !== LAST_VIEWED) {
        load();
      }
    }
    window.addEventListener('hashchange', load);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', load);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (location.hash !== '#' + state.noteId) {
      history.replaceState(null, '', '#' + state.noteId);
    }
  }, [state.noteId]);

  useEffect(() => {
    const onFocus = () => saveLastViewed(state.noteId);
    // A tab opened in the background hasn't been viewed yet.
    if (document.visibilityState === 'visible') {
      onFocus();
    }
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [state.noteId]);

  useLayoutEffect(() => {
    const query = matchMedia('(prefers-color-scheme: light)');
    function apply() {
      document.documentElement.dataset.theme = resolveTheme(state.theme, query.matches);
      desktop?.then(({ matchWindowToTheme }) => matchWindowToTheme(state.theme));
    }
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [state.theme]);

  const name = noteName(state.text);
  useEffect(() => {
    document.title = name + ' - CalcNotes';
    // Unlike a browser tab, the app's own window doesn't need to say it's CalcNotes.
    desktop?.then(({ setWindowTitle }) => setWindowTitle(name));
  }, [name]);

  function appReducer(state, action) {
    switch (action.type) {
      case 'LOAD_SAVED':
        return { ...state, ...action.data };
      case 'UPDATE_EDITOR_WIDTH':
        return { ...state, editorWidth: action.data }
      case 'UPDATE_INPUT':
        return { ...state, notes: saveNote(state.noteId, action.data, state.notes), text: action.data };
      case 'UPDATE_PRECISION':
        localStorage.setItem('precision', JSON.stringify(action.data));
        return { ...state, precision: action.data };
      case 'UPDATE_SEPARATORS':
        localStorage.setItem('separators', JSON.stringify(action.data));
        return { ...state, separators: action.data };
      case 'UPDATE_THEME':
        localStorage.setItem('theme', JSON.stringify(action.data));
        return { ...state, theme: action.data };
      default:
        return state;
    }
  }

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div className='app'>
        <Titlebar />
        <div className='dashboard'>
          <SplitPane
            left={ <Editor key={ state.noteId } /> }
            right={ <Solutions /> } />
        </div>
        { desktop && <UpdateToast /> }
      </div>
    </AppContext.Provider>
  );
}

export default App;
