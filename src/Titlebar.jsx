import { useEffect, useState } from 'react';

import { desktop, macApp } from './desktop-app';
import NotesMenu from './NotesMenu';
import SettingsMenu from './SettingsMenu';

import './Titlebar.css';

function Titlebar() {
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (macApp) {
      const watching = desktop.then(({ watchFullscreen }) => watchFullscreen(setFullscreen));
      return () => watching.then((stop) => stop());
    }
  }, []);

  return (
    <p
      className={ (macApp && !fullscreen) ? 'titlebar titlebar-window-buttons' : 'titlebar' }
      data-tauri-drag-region={ macApp || undefined }>
      <span className='titlebar-item'>
        <span className='titlebar-actions' data-tauri-drag-region={ macApp || undefined }>
          <NotesMenu />
        </span>
      </span>
      { !macApp && (
        <span className='titlebar-item titlebar-item-right'>
          <span className='titlebar-actions'>
            <SettingsMenu />
          </span>
        </span>
      ) }
    </p>
  )
}

export default Titlebar;
