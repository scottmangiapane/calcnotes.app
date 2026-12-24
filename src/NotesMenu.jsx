import { useContext, useEffect, useId, useRef, useState } from 'react';

import { AppContext } from './App';
import { desktop, macApp } from './desktop-app';
import { createNote, deleteNote, loadNote, noteName, restoreNote } from './notes';

import './Menu.css';
import './NotesMenu.css';
import './Toast.css';

function NotesMenu() {
  const id = useId();
  const popoverRef = useRef(null);
  const toastRef = useRef(null);
  const [deleted, setDeleted] = useState(null);
  const [open, setOpen] = useState(false);
  const { state } = useContext(AppContext);
  const name = noteName(state.text);

  const notes = open ? state.notes.map((noteId) => ({
    id: noteId,
    name: noteName((noteId === state.noteId) ? state.text : loadNote(noteId)),
  })) : [];
  notes.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

  useEffect(() => {
    const toast = toastRef.current;
    if (toast.matches(':popover-open') !== Boolean(deleted)) {
      toast.togglePopover();
    }
    if (deleted) {
      const timer = setTimeout(() => setDeleted(null), 10000);
      return () => clearTimeout(timer);
    }
  }, [deleted]);

  useEffect(() => {
    if (macApp) {
      const watching = desktop.then(({ watchNewNote }) => watchNewNote(onNew));
      return () => watching.then((stop) => stop());
    }
  }, []);

  function close() {
    popoverRef.current.hidePopover();
  }

  function onNew() {
    location.hash = createNote();
    close();
  }

  function onDelete() {
    close();
    const wasLast = state.notes.length === 1;
    const ids = deleteNote(state.noteId);
    setDeleted({ id: state.noteId, name, replacement: wasLast ? ids[0] : null, text: state.text });
    location.replace('#' + ids[0]);
  }

  function onUndo() {
    restoreNote(deleted);
    location.hash = deleted.id;
    setDeleted(null);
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
      <span ref={ toastRef } className='toast' popover='manual' role='status'>
        { deleted && <>
          <span className='ellipsis'>Deleted "{ deleted.name }"</span>
          <button className='toast-action' onClick={ onUndo } type='button'>Undo</button>
        </> }
      </span>
    </span>
  );
}

export default NotesMenu;
