import { evaluate, format } from 'mathjs';

import { readCommas } from './commas';

const AMBIGUOUS = 'Commas read as thousands separators. ' +
  'Add a space after a comma to separate values instead.';

function tryEvaluate(expression, scope) {
  try {
    return { output: evaluate(expression, scope), scope };
  } catch (error) {
    return { error };
  }
}

function sameOutput(a, b) {
  // Functions can't be compared by value, so two readings that both define
  // one are treated as different.
  if (typeof a === 'function' || typeof b === 'function') {
    return false;
  }
  return format(a, { precision: 14 }) === format(b, { precision: 14 });
}

/*
 * Evaluates one line, updating `scope` with any assignments it makes.
 * Returns the output, plus an error message if the line failed, or a warning
 * if its commas could be read two ways that give different results.
 */
export function evaluateLine(line, scope) {
  const { separated, thousands } = readCommas(line);
  if (separated === null) {
    const { error, output } = tryEvaluate(thousands, scope);
    return { error: error?.message, output };
  }

  // Try both readings on copies of the scope, then keep the winner's.
  const primary = tryEvaluate(thousands, { ...scope });
  const alternate = tryEvaluate(separated, { ...scope });
  let result = primary;
  let warning;
  if (primary.error && !alternate.error) {
    result = alternate;
  } else if (!primary.error && !alternate.error
      && !sameOutput(primary.output, alternate.output)) {
    warning = AMBIGUOUS;
  }
  if (result.scope) {
    Object.assign(scope, result.scope);
  }
  return { error: result.error?.message, output: result.output, warning };
}
