import { isResultSet } from 'mathjs';
import { useContext } from 'react';

import { AppContext } from './App';
import { evaluateLine } from './evaluate-line';
import { formatFull, formatOutput } from './format-output';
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

  function visibleOutput(output) {
    if (isResultSet(output)) {
      output = output.entries.at(-1);
    }
    return (typeof output === 'function') ? undefined : output;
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
        <span key='solution' className='solution' onClick={() => navigator.clipboard.writeText(full)}>
          {roundsItself ? full : formatOutput(value, state.precision)}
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
