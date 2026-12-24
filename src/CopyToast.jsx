import { useEffect, useRef } from 'react';

import './Toast.css';

const MAX_LENGTH = 100;

function CopyToast({ copied }) {
  const toastRef = useRef(null);

  useEffect(() => {
    if (copied) {
      const toast = toastRef.current;
      toast.showPopover();
      const timer = setTimeout(() => toast.hidePopover(), 2000);
      return () => {
        clearTimeout(timer);
        toast.hidePopover();
      };
    }
  }, [copied]);

  return (
    <span ref={ toastRef } className='toast toast-message' popover='manual' role='status'>
      <span className='ellipsis'>{ copied?.message.slice(0, MAX_LENGTH) }</span>
    </span>
  );
}

export default CopyToast;
