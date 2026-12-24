import { useLayoutEffect, useRef } from 'react';

// One Tab stop for the whole list; the arrow keys move between its answers and dots.
function AnswerList({ children }) {
  const listRef = useRef(null);
  const currentRef = useRef(null);

  function getItems() {
    return [...listRef.current.querySelectorAll('.marker, .solution')];
  }

  function setCurrent(items, current) {
    currentRef.current = current;
    for (const item of items) {
      item.tabIndex = (item === current) ? 0 : -1;
    }
  }

  useLayoutEffect(() => {
    const items = getItems();
    setCurrent(items, items.includes(currentRef.current) ? currentRef.current : items[0]);
  });

  function onFocus(event) {
    const items = getItems();
    if (items.includes(event.target)) {
      setCurrent(items, event.target);
    }
  }

  function onKeyDown(event) {
    const items = getItems();
    const index = items.indexOf(event.target);
    const next = {
      ArrowDown: Math.min(index + 1, items.length - 1),
      ArrowUp: Math.max(index - 1, 0),
      End: items.length - 1,
      Home: 0,
    }[event.key];
    if (index !== -1 && next !== undefined) {
      event.preventDefault();
      // Focusing would otherwise scroll a long answer sideways.
      items[next].focus({ preventScroll: true });
      items[next].parentElement.scrollIntoView({ block: 'nearest' });
    }
  }

  return (
    <div ref={ listRef } aria-label='Answers' onFocus={ onFocus } onKeyDown={ onKeyDown } role='group'>
      { children }
    </div>
  );
}

export default AnswerList;
