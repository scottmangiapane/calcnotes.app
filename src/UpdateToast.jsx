import { useEffect, useRef, useState } from 'react';

import { desktop } from './desktop-app';

import './Toast.css';

function UpdateToast() {
  const toastRef = useRef(null);
  const [version, setVersion] = useState(null);

  useEffect(() => {
    // Offline, or no release yet: try again next launch.
    desktop.then(({ installUpdate }) => installUpdate()).then(setVersion).catch(() => {});
  }, []);

  useEffect(() => {
    if (version) {
      toastRef.current.showPopover();
    }
  }, [version]);

  function onRestart() {
    desktop.then(({ relaunch }) => relaunch());
  }

  return (
    <span ref={ toastRef } className='toast' popover='manual' role='status'>
      { version && <>
        <span className='ellipsis'>CalcNotes { version } is ready</span>
        <button className='toast-action' onClick={ () => toastRef.current.hidePopover() } type='button'>Later</button>
        <button className='toast-action' onClick={ onRestart } type='button'>Restart</button>
      </> }
    </span>
  );
}

export default UpdateToast;
