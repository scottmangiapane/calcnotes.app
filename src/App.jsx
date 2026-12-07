import { createContext, useEffect, useReducer } from 'react';

import Editor from './Editor';
import { PRECISIONS } from './format-output';
import Solutions from './Solutions';
import SplitPane from './SplitPane';
import Titlebar from './Titlebar';

import './App.css';

export const AppContext = createContext();

function loadSaved() {
  const text = JSON.parse(localStorage.getItem('text')) || '';
  const savedPrecision = JSON.parse(localStorage.getItem('precision'));
  const precision = PRECISIONS.includes(savedPrecision) ? savedPrecision : 'auto';
  const separators = JSON.parse(localStorage.getItem('separators')) === true;
  return { precision, separators, text };
}

function App() {
  const [state, dispatch] = useReducer(appReducer, null, () => ({ editorWidth: 0, ...loadSaved() }));

  // Another tab saved, so show its notes and settings instead of overwriting them.
  useEffect(() => {
    const onStorage = () => dispatch({ type: 'LOAD_SAVED', data: loadSaved() });
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function appReducer(state, action) {
    switch (action.type) {
      case 'LOAD_SAVED':
        return { ...state, ...action.data };
      case 'UPDATE_EDITOR_WIDTH':
        return { ...state, editorWidth: action.data }
      case 'UPDATE_INPUT':
        localStorage.setItem('text', JSON.stringify(action.data));
        return { ...state, text: action.data };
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
            left={ <Editor /> }
            right={ <Solutions /> } />
        </div>
      </div>
    </AppContext.Provider>
  );
}

export default App;
