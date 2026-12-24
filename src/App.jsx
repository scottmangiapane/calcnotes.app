import { createContext, useEffect, useReducer } from 'react';

import { desktop } from './desktop-app';
import Editor from './Editor';
import ImportToast from './ImportToast';
import {
  LAST_VIEWED,
  loadNote,
  loadNotes,
  loadPinned,
  noteKey,
  noteName,
  pickNote,
  saveLastViewed,
  saveNote,
} from './notes';
import { loadSettings, settingsReducer, useTheme } from './saved-settings';
import Solutions from './Solutions';
import SplitPane from './SplitPane';
import Titlebar from './Titlebar';
import UpdateToast from './UpdateToast';

import './App.css';
import './themes.css';

export const AppContext = createContext();

// The URL hash picks the note, so each tab can show a different one.
function loadSaved() {
  const notes = loadNotes();
  const noteId = pickNote(location.hash.slice(1), notes);
  return { noteId, notes, pinned: loadPinned(), text: loadNote(noteId), ...loadSettings() };
}

function App() {
  const [state, dispatch] = useReducer(appReducer, null, () => ({ editorWidth: 0, imported: null, ...loadSaved() }));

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

  useTheme(state.theme);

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
      case 'UPDATE_IMPORTED':
        return { ...state, ...loadSaved(), imported: action.data };
      case 'UPDATE_INPUT':
        return { ...state, notes: saveNote(state.noteId, action.data, state.notes), text: action.data };
      default:
        return settingsReducer(state, action);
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
        <ImportToast />
        { desktop && <UpdateToast /> }
      </div>
    </AppContext.Provider>
  );
}

export default App;
