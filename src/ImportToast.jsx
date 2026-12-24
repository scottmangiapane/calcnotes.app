import { useContext, useEffect, useRef } from 'react';

import { AppContext } from './App';
import { undoImport } from './notes';

import './Toast.css';

const count = (number) => (number === 1) ? '1 note' : `${ number } notes`;

function describe({ added, error, skipped }) {
  if (error) {
    return error;
  }
  if (added.length === 0) {
    return (skipped === 0) ? 'That backup has no notes' : 'You already have all of those notes';
  }
  return `Imported ${ count(added.length) }` + ((skipped > 0) ? `, skipped ${ skipped }` : '');
}

function ImportToast() {
  const toastRef = useRef(null);
  const { state, dispatch } = useContext(AppContext);
  const { imported } = state;
  const canUndo = imported?.added?.length > 0;

  function close() {
    dispatch({ type: 'UPDATE_IMPORTED', data: null });
  }

  useEffect(() => {
    if (imported) {
      const toast = toastRef.current;
      toast.showPopover();
      const timer = setTimeout(close, canUndo ? 10000 : 4000);
      return () => {
        clearTimeout(timer);
        toast.hidePopover();
      };
    }
  }, [imported]);

  function onUndo() {
    undoImport(imported.added);
    close();
  }

  return (
    <span ref={ toastRef } className={ canUndo ? 'toast' : 'toast toast-message' } popover='manual' role='status'>
      { imported && <span className='ellipsis'>{ describe(imported) }</span> }
      { canUndo && <button className='toast-action' onClick={ onUndo } type='button'>Undo</button> }
    </span>
  );
}

export default ImportToast;
