import { isResultSet } from 'mathjs';
import { memo, useContext, useDeferredValue, useState } from 'react';

import AnswerList from './AnswerList';
import { AppContext } from './App';
import CopyToast from './CopyToast';
import { evaluateLine } from './evaluate-line';
import { formatFull, formatOutput } from './format-output';
import Marker from './Marker';

import './Solutions.css';

function Solutions() {
  const { state } = useContext(AppContext);
  const [copied, setCopied] = useState(null);
  const text = useDeferredValue(state.text);
  // editorWidth isn't read, but a new width means lines need re-measuring.
  return (
    <>
      <AnswerList>
        <SolutionList
          editorWidth={state.editorWidth}
          onCopy={setCopied}
          precision={state.precision}
          separators={state.separators}
          text={text} />
      </AnswerList>
      <CopyToast copied={copied} />
    </>
  );
}

const SolutionList = memo(function SolutionList({ onCopy, precision, separators, text }) {
  const scope = {};
  const solutions = [];
  const lines = text.split('\n');

  function calculateRows(lines) {
    const actual = document.getElementById('editor-typing');
    if (!actual) {
      return lines.map(() => 1);
    }
    const ruler = document.createElement('div');
    for (const line of lines) {
      const row = document.createElement('p');
      row.textContent = line;
      ruler.appendChild(row);
    }
    ruler.style.fontFamily = 'Roboto Mono';
    ruler.style.position = 'absolute';
    ruler.style.width = actual.offsetWidth + 'px';
    ruler.style.fontSize = '14px';
    ruler.style.lineHeight = '1.6em';

    ruler.style.overflowWrap = 'break-word';
    ruler.style.tabSize = 'inherit';
    ruler.style.whiteSpace = 'pre-wrap';

    document.body.appendChild(ruler);
    const actualLineHeight = parseInt(window.getComputedStyle(actual).lineHeight, 10);
    const rows = [...ruler.children].map((row) => Math.floor(row.offsetHeight / actualLineHeight));
    document.body.removeChild(ruler);
    return rows;
  }

  function copy(value) {
    navigator.clipboard.writeText(value).then(
      () => onCopy({ message: 'Copied ' + value }),
      () => onCopy({ message: "Couldn't copy" }),
    );
  }

  function onKeyDown(event, value) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      copy(value);
    }
  }

  function visibleOutput(output) {
    if (isResultSet(output)) {
      output = output.entries.at(-1);
    }
    return (typeof output === 'function') ? undefined : output;
  }

  const rows = calculateRows(lines);
  let breakCount = 0;
  for (const [index, line] of lines.entries()) {
    for (let i = 0; i < rows[index] - 1; i++) {
      solutions.push(
        <p key={'break-' + (breakCount++)} className='ellipsis solution-wrapper'>
          <br />
        </p>
      );
    }
    const { error, output, roundsItself, warning } = evaluateLine(line, scope);
    const value = visibleOutput(output);
    const content = [];
    if (warning) {
      content.push(<Marker key='warning' message={warning} type='warning' />);
    }
    if (error) {
      content.push(<Marker key='error' message={error} type='error' />);
    }
    if (value !== undefined) {
      const full = formatFull(value);
      content.push(
        <span
          key='solution'
          className='solution'
          onClick={() => copy(full)}
          onKeyDown={(event) => onKeyDown(event, full)}
          role='button'
          tabIndex={-1}>
          {formatOutput(value, roundsItself ? 'full' : precision, separators)}
        </span>
      );
    }
    solutions.push(
      <p
        key={index}
        aria-label={(content.length > 0) ? line : undefined}
        className='ellipsis solution-wrapper'
        role={(content.length > 0) ? 'group' : undefined}>
        {(content.length > 0) ? content : <br />}
      </p>
    );
  }

  return <>{solutions}</>;
});

export default Solutions;
