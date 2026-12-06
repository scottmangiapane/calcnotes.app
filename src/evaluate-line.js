import { format, parse } from 'mathjs';

import { readCommas } from './commas';

const AMBIGUOUS = 'Commas read as thousands separators. ' +
  'Add a space after a comma to separate values instead.';

function tryEvaluate(expression, scope) {
  try {
    const node = parse(expression);
    return { output: node.evaluate(scope), roundsItself: isRoundCall(node), scope };
  } catch (error) {
    return { error };
  }
}

// Whether the shown value comes straight from a round() call, as in
// `round(pi, 5)` or `x = round(pi, 5)`, so it shouldn't be rounded again.
function isRoundCall(node) {
  for (;;) {
    if (node.isBlockNode) {
      // Statements ending in `;` are hidden; the last visible one is shown.
      node = node.blocks.filter((block) => block.visible).at(-1)?.node;
    } else if (node.isAssignmentNode) {
      node = node.value;
    } else if (node.isParenthesisNode) {
      node = node.content;
    } else {
      break;
    }
  }
  return Boolean(node?.isFunctionNode && node.fn.isSymbolNode && node.fn.name === 'round');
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
 * Returns the output, whether it comes from a round() call, and an error
 * message if the line failed or a warning if its commas could be read two
 * ways that give different results.
 */
export function evaluateLine(line, scope) {
  const { separated, thousands } = readCommas(line);
  if (separated === null) {
    const { error, output, roundsItself } = tryEvaluate(thousands, scope);
    return { error: error?.message, output, roundsItself };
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
  return {
    error: result.error?.message,
    output: result.output,
    roundsItself: result.roundsItself,
    warning,
  };
}
