import Prism from 'prismjs';
import { createRef, useContext, useEffect, useRef } from 'react';

import { AppContext } from './App';
import './prism-mathjs';

import './Editor.css';

function Editor() {
  const editorRef = createRef();
  const lastPointerType = useRef('mouse');
  const prismRef = createRef();
  const { state, dispatch } = useContext(AppContext);

  useEffect(() => {
    if (prismRef.current) {
      Prism.highlightElement(prismRef.current);
    }
  });

  useEffect(() => {
    const end = editorRef.current.value.length;
    editorRef.current.setSelectionRange(end, end);
    editorRef.current.blur();
    editorRef.current.focus();
  }, []);

  useEffect(() => {
    function onPointerDown(event) {
      lastPointerType.current = event.pointerType;
    }
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  function onBlur() {
    // On touch screens, let a tap elsewhere close the keyboard.
    if (lastPointerType.current === 'mouse') {
      editorRef.current.focus();
    }
  }

  function onInput(event) {
    const sanitized = event.target.value.replaceAll('\u00a0', ' ');
    dispatch({ type: 'UPDATE_INPUT', data: sanitized });
  }

  return (
    <div id='editor-wrapper'>
      <pre id='editor-highlighting'>
        <code ref={ prismRef } className='language-mathjs'>
          { state.text }
        </code>
        <br />
      </pre>
      <textarea
        ref={ editorRef }
        id='editor-typing'
        autoFocus
        onBlur={ onBlur }
        onInput={ onInput }
        spellCheck='false'
        value={ state.text }
      />
    </div>
  );
}

export default Editor;
