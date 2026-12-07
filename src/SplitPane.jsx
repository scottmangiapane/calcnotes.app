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
    // Browsers don't close popups when a touch drag starts.
    for (const popover of document.querySelectorAll(':popover-open')) {
      popover.hidePopover();
    }
    setDrag({
      event,
      offsetLeft: dividerRef.current.offsetLeft,
      offsetTop: dividerRef.current.offsetTop,
      firstWidth: leftPaneRef.current.offsetWidth,
      secondWidth: rightPaneRef.current.offsetWidth
    });
    setDragging(true);
  }

  function onPointerMove(event) {
    if (dragging) {
      const delta = {
        x: event.clientX - drag.event.clientX,
        y: event.clientY - drag.event.clientY
      };
      delta.x = Math.min(Math.max(delta.x, -drag.firstWidth), drag.secondWidth);
      const totalPercent = drag.firstWidth + drag.secondWidth;
      const leftPercent = 100 * (drag.firstWidth + delta.x) / totalPercent;
      const rightPercent = 100 * (drag.secondWidth - delta.x) / totalPercent;
      leftPaneRef.current.style.width = leftPercent + '%';
      rightPaneRef.current.style.width = rightPercent + '%';
    }
  }

  function onPointerUp() {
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
