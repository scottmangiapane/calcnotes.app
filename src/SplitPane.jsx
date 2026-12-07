import { useContext, useEffect, useRef, useState } from 'react';

import { AppContext } from './App';

import './SplitPane.css';

function SplitPane({ left, right }) {
  const dividerRef = useRef(null);
  const leftPaneRef = useRef(null);
  const rightPaneRef = useRef(null);
  const { dispatch } = useContext(AppContext);
  const [drag, setDrag] = useState({});
  const [dragging, setDragging] = useState(false);

  // Line wrapping can only be measured once the editor and its font are ready.
  useEffect(() => {
    document.fonts.ready.then(onResize);
  }, []);

  useEffect(() => {
    document.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
    }
  });

  function onPointerDown(event) {
    // Otherwise Safari selects editor text as the drag passes over it.
    event.preventDefault();
    // Browsers don't close popups when a touch drag starts.
    for (const popover of document.querySelectorAll(':popover-open')) {
      popover.hidePopover();
    }
    setDrag({
      event,
      firstWidth: leftPaneRef.current.offsetWidth,
      minWidth: parseFloat(getComputedStyle(leftPaneRef.current).minWidth),
      secondWidth: rightPaneRef.current.offsetWidth
    });
    setDragging(true);
  }

  function dragDelta(event) {
    const delta = event.clientX - drag.event.clientX;
    return Math.min(Math.max(delta, drag.minWidth - drag.firstWidth), drag.secondWidth - drag.minWidth);
  }

  // Resizing the panes re-wraps every line, so only move the divider until release.
  function onPointerMove(event) {
    if (dragging) {
      dividerRef.current.style.transform = `translateX(${dragDelta(event)}px)`;
    }
  }

  function onPointerUp(event) {
    if (dragging) {
      dividerRef.current.style.transform = '';
      if (event.type === 'pointerup') {
        const delta = dragDelta(event);
        const totalPercent = drag.firstWidth + drag.secondWidth;
        const leftPercent = 100 * (drag.firstWidth + delta) / totalPercent;
        const rightPercent = 100 * (drag.secondWidth - delta) / totalPercent;
        leftPaneRef.current.style.width = leftPercent + '%';
        rightPaneRef.current.style.width = rightPercent + '%';
      }
    }
    onResize();
    setDragging(false);
  }

  function onResize() {
    const editorWidth = leftPaneRef.current.offsetWidth;
    dispatch({ type: 'UPDATE_EDITOR_WIDTH', data: editorWidth });
  }

  return (
    <div className='split-pane'>
      <div ref={ leftPaneRef } className='pane pane-left'>{ left }</div>
      <div
        ref={ dividerRef }
        className='divider'
        onPointerDown={ onPointerDown }>
        <div></div>
      </div>
      <div ref={ rightPaneRef } className='pane pane-right'>{ right }</div>
    </div>
  );
}

export default SplitPane;
