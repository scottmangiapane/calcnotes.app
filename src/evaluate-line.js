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

function isRoundCall(node) {
  for (;;) {
    if (node.isBlockNode) {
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
  // Functions can't be compared, so assume they differ.
  if (typeof a === 'function' || typeof b === 'function') {
    return false;
  }
  return format(a, { precision: 14 }) === format(b, { precision: 14 });
}

export function evaluateLine(line, scope) {
  const { separated, thousands } = readCommas(line);
  if (separated === null) {
    const { error, output, roundsItself } = tryEvaluate(thousands, scope);
    return { error: error?.message, output, roundsItself };
  }

  // Copies, so an assignment isn't applied by both readings.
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
