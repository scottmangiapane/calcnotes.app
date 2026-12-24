import Prism from 'prismjs';
import { useContext, useEffect, useRef } from 'react';

import { AppContext } from './App';
import { findMarks } from './editor-marks';
import { analyzeNames } from './names';
import './prism-mathjs';

import './Editor.css';

function readTokens(code) {
  const tokens = [];
  let line = 0;
  let offset = 0;
  for (const node of code.childNodes) {
    const text = node.textContent;
    if (node.nodeType === Node.ELEMENT_NODE) {
      const classes = [...node.classList];
      tokens.push({ classes, element: node, end: offset + text.length, line, start: offset, text });
    } else {
      line += text.split('\n').length - 1;
    }
    offset += text.length;
  }
  return tokens;
}

function Editor() {
  const editorRef = useRef(null);
  const lastInput = useRef('mouse');
  const prismRef = useRef(null);
  const { state, dispatch } = useContext(AppContext);

  useEffect(() => {
    if (prismRef.current) {
      Prism.highlightElement(prismRef.current);
      updateMarks();
    }
  });

  useEffect(() => {
    const end = editorRef.current.value.length;
    editorRef.current.setSelectionRange(end, end);
    // Deleting the open note swaps the editor while the notes menu is still in use.
    if (!document.activeElement?.closest('.notes-menu-list')) {
      editorRef.current.blur();
      editorRef.current.focus();
    }
  }, []);

  useEffect(() => {
    function onPointerDown(event) {
      lastInput.current = event.pointerType;
    }
    function onKeyDown(event) {
      if (event.key === 'Tab') {
        lastInput.current = 'tab';
      }
    }
    // Lets Tab leave the editor, and a tap elsewhere close a touch screen's keyboard.
    function onFocusOut(event) {
      const windowLostFocus = document.activeElement === event.target;
      if (lastInput.current === 'mouse' && !windowLostFocus && !event.relatedTarget?.closest('.notes-menu-list')) {
        editorRef.current.focus();
      }
    }
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);

  function updateMarks() {
    const code = prismRef.current;
    for (const element of code.querySelectorAll('.bracket-match, .occurrence')) {
      element.classList.remove('bracket-match', 'occurrence');
    }
    const { selectionEnd, selectionStart, value } = editorRef.current;
    const tokens = readTokens(code);
    const names = analyzeNames(value);
    const { brackets, occurrences } = findMarks(tokens, names, selectionStart, selectionEnd);
    const elements = new Map(tokens.map((token) => [token.start, token.element]));
    for (const [marks, className] of [[brackets, 'bracket-match'], [occurrences, 'occurrence']]) {
      marks.forEach((mark) => elements.get(mark.start)?.classList.add(className));
    }
  }

  function onInput(event) {
    const sanitized = event.target.value.replaceAll('\u00a0', ' ');
    dispatch({ type: 'UPDATE_INPUT', data: sanitized });
  }

  return (
    <div id='editor-wrapper'>
      <pre id='editor-highlighting' inert>
        <code ref={ prismRef } className='language-mathjs'>
          { state.text }
        </code>
        <br />
      </pre>
      <textarea
        ref={ editorRef }
        id='editor-typing'
        onInput={ onInput }
        onSelect={ updateMarks }
        spellCheck='false'
        value={ state.text }
      />
    </div>
  );
}

export default Editor;
