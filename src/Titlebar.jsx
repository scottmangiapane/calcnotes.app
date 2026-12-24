import { useEffect, useState } from 'react';

import { desktop, macApp } from './App';
import NotesMenu from './NotesMenu';
import SettingsMenu from './SettingsMenu';

import './Titlebar.css';

function Titlebar() {
  const [fullscreen, setFullscreen] = useState(false);
  const sourceUrl = 'https://github.com/scottmangiapane/calcnotes.app';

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
      <span className='titlebar-item titlebar-item-right'>
        <span className='titlebar-actions' data-tauri-drag-region={ macApp || undefined }>
          <a
            aria-label='Source code'
            className='titlebar-link'
            href={ sourceUrl }
            target='_blank'
            title='Source code'>
            <svg aria-hidden='true' height='16' viewBox='0 0 24 24' width='16'>
              <path
                d='M9 4C6.5 4 6.5 5.5 6.5 7.5V9.5C6.5 11 5.5 12 4 12C5.5 12 6.5 13 6.5 14.5V16.5C6.5 18.5 6.5 20 9 20M15 4C17.5 4 17.5 5.5 17.5 7.5V9.5C17.5 11 18.5 12 20 12C18.5 12 17.5 13 17.5 14.5V16.5C17.5 18.5 17.5 20 15 20'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2.6' />
            </svg>
          </a>
          <SettingsMenu />
        </span>
      </span>
    </p>
  )
}

export default Titlebar;
