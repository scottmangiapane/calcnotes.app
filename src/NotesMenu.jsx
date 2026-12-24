import { useContext, useEffect, useId, useRef, useState } from 'react';

import { AppContext } from './App';
import { desktop, macApp } from './desktop-app';
import { exportNotes } from './export-notes';
import { pickAndImport } from './import-notes';
import {
  createNote,
  deleteNote,
  loadNote,
  loadNotes,
  loadPinned,
  noteName,
  openWelcomeNote,
  restoreNote,
  setPinned,
} from './notes';
import { searchNotes } from './search-notes';

import './Menu.css';
import './NotesMenu.css';
import './Toast.css';

function Icon({ filled, path }) {
  return (
    <svg aria-hidden='true' height='16' viewBox='0 0 24 24' width='16'>
      <path
        d={ path }
        fill={ filled ? 'currentColor' : 'none' }
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='2.2' />
    </svg>
  );
}

function NotesMenu() {
  const id = useId();
  const activeRef = useRef(null);
  const popoverRef = useRef(null);
  const searchRef = useRef(null);
  const toastRef = useRef(null);
  const [active, setActive] = useState(null);
  const [deleted, setDeleted] = useState([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { state, dispatch } = useContext(AppContext);

  const all = open ? state.notes.map((noteId) => {
    const text = (noteId === state.noteId) ? state.text : loadNote(noteId);
    return { id: noteId, name: noteName(text), pinned: state.pinned.includes(noteId), text };
  }) : [];
  const notes = searchNotes([...all.filter((note) => note.pinned), ...all.filter((note) => !note.pinned)], query);
  const start = query.trim() ? 0 : notes.findIndex((note) => note.id === state.noteId);
  const activeIndex = Math.min(active ?? start, notes.length - 1);

  useEffect(() => {
    const toast = toastRef.current;
    if (toast.matches(':popover-open') !== (deleted.length > 0)) {
      toast.togglePopover();
    }
    if (deleted.length > 0) {
      const timer = setTimeout(() => setDeleted([]), 10000);
      return () => clearTimeout(timer);
    }
  }, [deleted]);

  useEffect(() => {
    if (macApp) {
      const watching = desktop.then(({ watchMenuBar }) => [
        watchMenuBar('export-notes', exportNotes),
        watchMenuBar('import-notes', onImport),
        watchMenuBar('new-note', onNew),
        watchMenuBar('open-note', onOpen),
        watchMenuBar('welcome-note', onWelcome),
      ]);
      return () => watching.then((stops) => stops.forEach((stop) => stop()));
    }
  }, []);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  function close() {
    popoverRef.current.hidePopover();
  }

  async function onImport() {
    const imported = await pickAndImport();
    if (imported) {
      dispatch({ type: 'UPDATE_IMPORTED', data: imported });
    }
  }

  function onNew() {
    location.hash = createNote();
    close();
  }

  function onWelcome() {
    location.hash = openWelcomeNote();
    close();
  }

  function onOpen() {
    if (!popoverRef.current.matches(':popover-open')) {
      popoverRef.current.showPopover();
    }
    searchRef.current.focus();
  }

  function onToggle(event) {
    const opened = event.newState === 'open';
    setOpen(opened);
    setActive(null);
    if (!opened) {
      setQuery('');
    } else if (matchMedia('(hover: hover)').matches) {
      searchRef.current.focus();
    }
  }

  function onMouseDown(event) {
    // Keeps the search box focused while the rows are clicked.
    if (event.target !== searchRef.current) {
      event.preventDefault();
    }
  }

  function onSearch(event) {
    setQuery(event.target.value);
    setActive(null);
  }

  function onKeyDown(event) {
    if (event.nativeEvent.isComposing || notes.length === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((activeIndex + 1) % notes.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((activeIndex + notes.length - 1) % notes.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      location.hash = notes[activeIndex].id;
      close();
    }
  }

  function reload() {
    dispatch({ type: 'LOAD_SAVED', data: { notes: loadNotes(), pinned: loadPinned() } });
  }

  function onPin(note) {
    setPinned(note.id, !note.pinned);
    reload();
  }

  function onDelete(note) {
    const wasLast = state.notes.length === 1;
    const wasOpen = note.id === state.noteId;
    const index = state.notes.indexOf(note.id);
    const ids = deleteNote(note.id);
    setDeleted([...deleted, { ...note, index, replacement: wasLast ? ids[0] : null, wasOpen }]);
    reload();
    if (wasOpen) {
      location.replace('#' + ids[0]);
    }
  }

  function onUndo() {
    deleted.toReversed().forEach(restoreNote);
    reload();
    const reopened = deleted.find((note) => note.wasOpen);
    if (reopened) {
      location.hash = reopened.id;
    }
    setDeleted([]);
  }

  return (
    <span>
      <button
        aria-label='Notes'
        className='menu-button notes-menu-button'
        popoverTarget={ id }
        title='Notes'
        type='button'>
        <Icon path='M14 3H6V21H18V7ZM14 3V7H18M9 12H15M9 16H15' />
        <span className='ellipsis'>{ noteName(state.text) }</span>
      </button>
      <span
        ref={ popoverRef }
        id={ id }
        className='menu-list notes-menu-list'
        onMouseDown={ onMouseDown }
        onToggle={ onToggle }
        popover='auto'>
        <input
          ref={ searchRef }
          aria-label='Search notes'
          autoComplete='off'
          className='notes-menu-search'
          onChange={ onSearch }
          onKeyDown={ onKeyDown }
          placeholder='Search notes'
          spellCheck='false'
          type='text'
          value={ query } />
        <span className='menu-divider' />
        <button className='menu-option' onClick={ onNew } type='button'>New note</button>
        <span className='menu-divider' />
        <span className='notes-menu-notes'>
          { notes.map((note, index) => (
            <span
              key={ note.id }
              ref={ (index === activeIndex) ? activeRef : null }
              className={ (index === activeIndex) ? 'notes-menu-row notes-menu-row-active' : 'notes-menu-row' }
              onMouseMove={ () => setActive(index) }>
              <a
                className={ (note.id === state.noteId) ? 'menu-option menu-option-selected' : 'menu-option' }
                href={ '#' + note.id }
                onClick={ close }>
                <span className='ellipsis notes-menu-name'>{ note.name }</span>
                { note.line && <span className='ellipsis notes-menu-line'>{ note.line }</span> }
              </a>
              <button
                aria-label={ (note.pinned ? 'Unpin ' : 'Pin ') + note.name }
                className={ note.pinned ? 'notes-menu-action notes-menu-action-pinned' : 'notes-menu-action' }
                onClick={ () => onPin(note) }
                title={ note.pinned ? 'Unpin' : 'Pin' }
                type='button'>
                <Icon filled={ note.pinned } path='M9 3H15L14.5 10L18 14H6L9.5 10ZM12 14V21' />
              </button>
              <button
                aria-label={ 'Delete ' + note.name }
                className='notes-menu-action'
                onClick={ () => onDelete(note) }
                title='Delete'
                type='button'>
                <Icon path='M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16' />
              </button>
            </span>
          )) }
          { notes.length === 0 && <span className='notes-menu-empty'>No notes found</span> }
        </span>
      </span>
      <span ref={ toastRef } className='toast' popover='manual' role='status'>
        { deleted.length > 0 && <>
          <span className='ellipsis'>
            Deleted { (deleted.length === 1) ? `"${ deleted[0].name }"` : `${ deleted.length } notes` }
          </span>
          <button className='toast-action' onClick={ onUndo } type='button'>Undo</button>
        </> }
      </span>
    </span>
  );
}

export default NotesMenu;
