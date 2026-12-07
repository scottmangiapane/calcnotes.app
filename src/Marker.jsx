import { useEffect, useId, useRef } from 'react';

import './Marker.css';

const LABELS = { error: 'Error', warning: 'Warning' };

function Marker({ message, type }) {
  const buttonRef = useRef(null);
  const id = useId();
  const pinned = useRef(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    const popover = popoverRef.current;

    function hide() {
      popover.hidePopover();
    }

    function onBeforeToggle(event) {
      if (event.newState === 'open') {
        const rect = buttonRef.current.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;
        popover.style.top = `${rect.bottom + 4}px`;
        popover.style.right = `${Math.max(viewportWidth - rect.right, 8)}px`;
        window.addEventListener('resize', hide);
        window.addEventListener('scroll', hide, true);
      } else {
        pinned.current = false;
        window.removeEventListener('resize', hide);
        window.removeEventListener('scroll', hide, true);
      }
    }

    popover.addEventListener('beforetoggle', onBeforeToggle);
    return () => {
      popover.removeEventListener('beforetoggle', onBeforeToggle);
      window.removeEventListener('resize', hide);
      window.removeEventListener('scroll', hide, true);
    };
  }, []);

  function isOpen() {
    return popoverRef.current.matches(':popover-open');
  }

  function onClick(event) {
    if (isOpen() && !pinned.current) {
      // Shown by hovering: keep it open instead of letting the click close it.
      event.preventDefault();
    }
    pinned.current = !pinned.current;
  }

  function onPointerEnter(event) {
    if (event.pointerType === 'mouse' && !isOpen()) {
      popoverRef.current.showPopover();
    }
  }

  function onPointerLeave(event) {
    if (event.pointerType === 'mouse' && !pinned.current && isOpen()) {
      popoverRef.current.hidePopover();
    }
  }

  return (
    <>
      <button
        ref={ buttonRef }
        aria-label={ LABELS[type] }
        className={ `marker marker-${type}` }
        onClick={ onClick }
        onPointerEnter={ onPointerEnter }
        onPointerLeave={ onPointerLeave }
        popoverTarget={ id }
        type='button' />
      <span ref={ popoverRef } id={ id } className='marker-popover' popover='auto'>
        { message }
      </span>
    </>
  );
}

export default Marker;
