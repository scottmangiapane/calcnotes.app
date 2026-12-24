import { useContext, useId, useRef } from 'react';

import { AppContext } from './App';
import { exportNotes } from './export-notes';
import { pickAndImport } from './import-notes';
import { goToNote, openWelcomeNote } from './notes';
import Settings from './Settings';

import './Menu.css';
import './SettingsMenu.css';

const GUIDE_URL = 'https://mathjs.org/docs/expressions/syntax.html';
const SOURCE_URL = 'https://github.com/scottmangiapane/calcnotes.app';

function SettingsMenu() {
  const id = useId();
  const popoverRef = useRef(null);
  const { dispatch } = useContext(AppContext);

  function close() {
    popoverRef.current.hidePopover();
  }

  function onExport() {
    exportNotes();
    close();
  }

  async function onImport() {
    close();
    const imported = await pickAndImport();
    if (imported) {
      dispatch({ type: 'UPDATE_IMPORTED', data: imported });
    }
  }

  function onWelcome() {
    goToNote(openWelcomeNote());
    close();
  }

  return (
    <span>
      <button
        aria-label='Settings'
        className='menu-button'
        popoverTarget={ id }
        title='Settings'
        type='button'>
        <svg aria-hidden='true' height='16' viewBox='0 0 24 24' width='16'>
          <path
            d='M10.23 4.61L10.67 2.09A10 10 0 0 1 13.33 2.09L13.77 4.61A7.6 7.6 0 0 1 15.97 5.52L18.07 4.05A10 10 0 0 1 19.95 5.93L18.48 8.03A7.6 7.6 0 0 1 19.39 10.23L21.91 10.67A10 10 0 0 1 21.91 13.33L19.39 13.77A7.6 7.6 0 0 1 18.48 15.97L19.95 18.07A10 10 0 0 1 18.07 19.95L15.97 18.48A7.6 7.6 0 0 1 13.77 19.39L13.33 21.91A10 10 0 0 1 10.67 21.91L10.23 19.39A7.6 7.6 0 0 1 8.03 18.48L5.93 19.95A10 10 0 0 1 4.05 18.07L5.52 15.97A7.6 7.6 0 0 1 4.61 13.77L2.09 13.33A10 10 0 0 1 2.09 10.67L4.61 10.23A7.6 7.6 0 0 1 5.52 8.03L4.05 5.93A10 10 0 0 1 5.93 4.05L8.03 5.52A7.6 7.6 0 0 1 10.23 4.61ZM15.2 12a3.2 3.2 0 1 0 -6.4 0a3.2 3.2 0 1 0 6.4 0Z'
            fill='currentColor'
            fillRule='evenodd' />
        </svg>
      </button>
      <span ref={ popoverRef } id={ id } className='menu-list settings-menu-list' popover='auto'>
        <Settings onSelect={ close } />
        <span className='menu-divider' />
        <button className='menu-option settings-menu-link' onClick={ onExport } type='button'>Export notes</button>
        <button className='menu-option settings-menu-link' onClick={ onImport } type='button'>Import notes</button>
        <button className='menu-option settings-menu-link' onClick={ onWelcome } type='button'>Welcome note</button>
        <a
          className='menu-option settings-menu-link'
          href={ GUIDE_URL }
          onClick={ close }
          rel='noreferrer'
          target='_blank'>
          Functions and units
        </a>
        <a
          className='menu-option settings-menu-link'
          href={ SOURCE_URL }
          onClick={ close }
          rel='noreferrer'
          target='_blank'>
          Source code
        </a>
      </span>
    </span>
  );
}

export default SettingsMenu;
