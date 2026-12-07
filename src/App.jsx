import { createContext, useEffect, useReducer } from 'react';

import Editor from './Editor';
import { PRECISIONS } from './format-output';
import { loadNote, loadNotes, noteKey, noteName, saveNote } from './notes';
import Solutions from './Solutions';
import SplitPane from './SplitPane';
import Titlebar from './Titlebar';

import './App.css';

export const AppContext = createContext();

// The URL hash picks the note, so each tab can show a different one.
function loadSaved() {
  const notes = loadNotes();
  const hashId = location.hash.slice(1);
  const noteId = notes.includes(hashId) ? hashId : notes[0];
  const savedPrecision = JSON.parse(localStorage.getItem('precision'));
  const precision = PRECISIONS.includes(savedPrecision) ? savedPrecision : 'auto';
  const separators = JSON.parse(localStorage.getItem('separators')) === true;
  return { noteId, notes, precision, separators, text: loadNote(noteId) };
}

function App() {
  const [state, dispatch] = useReducer(appReducer, null, () => ({ editorWidth: 0, ...loadSaved() }));

  useEffect(() => {
    const load = () => dispatch({ type: 'LOAD_SAVED', data: loadSaved() });
    function onStorage(event) {
      const otherNote = event.key?.startsWith('note:') && event.key !== noteKey(location.hash.slice(1));
      if (!otherNote) {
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

  const name = noteName(state.text);
  useEffect(() => {
    document.title = name + ' - CalcNotes';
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
      </div>
    </AppContext.Provider>
  );
}

export default App;
