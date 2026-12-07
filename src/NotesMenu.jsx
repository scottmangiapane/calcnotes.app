import { useContext, useId, useRef, useState } from 'react';

import { AppContext } from './App';
import { createNote, deleteNote, loadNote, noteName } from './notes';

import './Menu.css';
import './NotesMenu.css';

function NotesMenu() {
  const id = useId();
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const { state } = useContext(AppContext);
  const name = noteName(state.text);

  const notes = open ? state.notes.map((noteId) => ({
    id: noteId,
    name: noteName((noteId === state.noteId) ? state.text : loadNote(noteId)),
  })) : [];
  notes.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

  function close() {
    popoverRef.current.hidePopover();
  }

  function onNew() {
    location.hash = createNote();
    close();
  }

  function onDelete() {
    close();
    if (confirm(`Delete "${name}"?`)) {
      location.replace('#' + deleteNote(state.noteId)[0]);
    }
  }

  return (
    <span>
      <button
        aria-label='Notes'
        className='menu-button notes-menu-button'
        popoverTarget={ id }
        title='Notes'
        type='button'>
        <svg aria-hidden='true' height='16' viewBox='0 0 24 24' width='16'>
          <path
            d='M14 3H6V21H18V7ZM14 3V7H18M9 12H15M9 16H15'
            fill='none'
            stroke='currentColor'
            strokeLinecap='round'
            strokeLinejoin='round'
            strokeWidth='2.2' />
        </svg>
        <span className='ellipsis'>{ name }</span>
      </button>
      <span
        ref={ popoverRef }
        id={ id }
        className='menu-list notes-menu-list'
        onToggle={ (event) => setOpen(event.newState === 'open') }
        popover='auto'>
        <button className='menu-option' onClick={ onNew } type='button'>New note</button>
        <span className='menu-divider' />
        <span className='notes-menu-notes'>
          { notes.map((note) => (
            <a
              key={ note.id }
              className={ (note.id === state.noteId) ? 'ellipsis menu-option menu-option-selected' : 'ellipsis menu-option' }
              href={ '#' + note.id }
              onClick={ close }>
              { note.name }
            </a>
          )) }
        </span>
        <span className='menu-divider' />
        <button className='menu-option' onClick={ onDelete } type='button'>Delete note</button>
      </span>
    </span>
  );
}

export default NotesMenu;
