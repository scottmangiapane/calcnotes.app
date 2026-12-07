import { createContext, useReducer } from 'react';

import Editor from './Editor';
import { PRECISIONS } from './format-output';
import Solutions from './Solutions';
import SplitPane from './SplitPane';
import Titlebar from './Titlebar';

import './App.css';

export const AppContext = createContext();

function App() {
  const text = JSON.parse(localStorage.getItem('text')) || '';
  const savedPrecision = JSON.parse(localStorage.getItem('precision'));
  const precision = PRECISIONS.includes(savedPrecision) ? savedPrecision : 'auto';
  const separators = JSON.parse(localStorage.getItem('separators')) === true;
  const initialState = { editorWidth: 0, precision, separators, text };
  const [state, dispatch] = useReducer(appReducer, initialState);

  function appReducer(state, action) {
    switch (action.type) {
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
