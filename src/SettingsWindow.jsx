import { useEffect, useReducer } from 'react';

import { AppContext } from './App';
import { desktop } from './desktop-app';
import { loadSettings, settingsReducer, useTheme } from './saved-settings';
import Settings from './Settings';

import './SettingsWindow.css';

function SettingsWindow() {
  const [state, dispatch] = useReducer(settingsReducer, null, loadSettings);

  useTheme(state.theme);

  useEffect(() => {
    desktop.then(({ showWindow }) => showWindow());
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div className='settings-window'>
        <Settings />
      </div>
    </AppContext.Provider>
  );
}

export default SettingsWindow;
