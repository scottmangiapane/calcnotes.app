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

  // Two decimals, unless that would change the value by more than 1% (only
  // possible below 0.5): then 4 significant figures, so 0.004 isn't shown as 0.
  function round(value) {
    const rounded = Math.round(value * 100) / 100;
    if (value !== 0 && Math.abs(rounded - value) > 0.01 * Math.abs(value)) {
      return format(value, { precision: 4 });
    }
    return String(rounded);
  }

  // The value to show for a line, or undefined if it shows nothing.
  function visibleOutput(output) {
    if (isResultSet(output)) {
      output = output.entries.at(-1);
    }
    return (typeof output === 'function') ? undefined : output;
  }

  function formatOutput(output) {
    if (typeof output === 'number') {
      return round(output);
    }
    return format(output, round);
  }

  // Unrounded text for the clipboard. 15 significant figures keeps all a
  // float can reliably hold while dropping noise (0.1 + 0.2 copies as 0.3),
  // and the exponent limits keep everyday numbers out of 1.2e+6 notation.
  function formatFull(output) {
    return format(output, { lowerExp: -9, precision: 15, upperExp: 21 });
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
    const { error, output, roundsItself, warning } = evaluateLine(line, scope);
    const value = visibleOutput(output);
    // Hide errors on the line being typed, which is often just unfinished.
    const showError = error && index !== state.cursorLine && line.trim() !== '';
    const content = [];
    if (warning) {
      content.push(<Marker key='warning' message={warning} type='warning' />);
    }
    if (showError) {
      content.push(<Marker key='error' message={error} type='error' />);
    }
    if (value !== undefined) {
      const full = formatFull(value);
      content.push(
        <span key='solution' className='solution' onClick={() => navigator.clipboard.writeText(full)}>
          {roundsItself ? full : formatOutput(value)}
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
