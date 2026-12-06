import { format, isResultSet } from 'mathjs';
import { useContext } from 'react';

import { AppContext } from './App';
import { evaluateLine } from './evaluate-line';
import Marker from './Marker';

import './Solutions.css';

function Solutions() {
  const { state } = useContext(AppContext);
  const scope = {};
  const solutions = [];
  const lines = state.text.split('\n');

  function calculateRows(line) {
    const actual = document.getElementById('editor-typing');
    if (!actual) {
      return 1;
    }
    const ruler = document.createElement('p');
    ruler.innerText = line;
    ruler.style.fontFamily = 'Roboto Mono';
    ruler.style.position = 'absolute';
    ruler.style.width = actual.offsetWidth + 'px';
    ruler.style.fontSize = '14px';
    ruler.style.lineHeight = '1.6em';

    ruler.style.overflowWrap = 'break-word';
    ruler.style.tabSize = 'inherit';
    ruler.style.whiteSpace = 'pre-wrap';

    document.body.appendChild(ruler);
    const rulerHeight = ruler.offsetHeight;
    document.body.removeChild(ruler);
    const actualLineHeight = parseInt(window.getComputedStyle(actual).lineHeight, 10);
    const answer = Math.floor(rulerHeight / actualLineHeight);
    return answer;
  }

  function copyEvent(event) {
    const text = event.target.innerText;
    navigator.clipboard.writeText(text);
  }

  function round(value) {
    return Math.round(value * 100) / 100;
  }

  function formatOutput(output) {
    if (isResultSet(output)) {
      output = output.entries.at(-1);
    }
    if (output === undefined || typeof output === 'function') {
      return undefined;
    }
    if (typeof output === 'number') {
      return round(output);
    }
    return format(output, (value) => String(round(value)));
  }

  let breakCount = 0;
  for (const [index, line] of lines.entries()) {
    const rows = calculateRows(line);
    for (let i = 0; i < rows - 1; i++) {
      solutions.push(
        <p key={'break-' + (breakCount++)} className='ellipsis solution-wrapper'>
          <br />
        </p>
      );
    }
    const { error, output, warning } = evaluateLine(line, scope);
    const formatted = formatOutput(output);
    // Hide errors on the line being typed, which is often just unfinished.
    const showError = error && index !== state.cursorLine && line.trim() !== '';
    const content = [];
    if (warning) {
      content.push(<Marker key='warning' message={warning} type='warning' />);
    }
    if (showError) {
      content.push(<Marker key='error' message={error} type='error' />);
    }
    if (formatted !== undefined) {
      content.push(
        <span key='solution' className='solution' onClick={copyEvent}>
          {formatted}
        </span>
      );
    }
    solutions.push(
      <p key={index} className='ellipsis solution-wrapper'>
        {(content.length > 0) ? content : <br />}
      </p>
    );
  }

  return <>{solutions}</>;
}

export default Solutions;
