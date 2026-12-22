const BRACKETS = { '(': ')', '[': ']', '{': '}' };
const CLOSERS = new Set(Object.values(BRACKETS));

function findOccurrences(names, start, end) {
  const target = (start === end)
    ? names.find((name) => name.start <= start && start <= name.end)
    : names.find((name) => name.start === start && name.end === end);
  if (!target?.symbol) {
    return [];
  }
  const matches = names.filter((name) => name.symbol === target.symbol);
  return (matches.length > 1) ? matches : [];
}

function pairBrackets(tokens) {
  const pairs = new Map();
  const open = [];
  let line = 0;
  for (const token of tokens) {
    if (!token.classes.includes('punctuation')) {
      continue;
    }
    if (token.line !== line) {
      line = token.line;
      open.length = 0;
    }
    if (Object.hasOwn(BRACKETS, token.text)) {
      open.push(token);
    } else if (CLOSERS.has(token.text)) {
      const opener = open.pop();
      if (opener && BRACKETS[opener.text] === token.text) {
        pairs.set(opener, token);
        pairs.set(token, opener);
      }
    }
  }
  return pairs;
}

function matchBracket(tokens, caret) {
  const pairs = pairBrackets(tokens);
  const bracket = [...pairs.keys()].find((token) => token.end === caret)
    ?? [...pairs.keys()].find((token) => token.start === caret);
  return bracket ? [bracket, pairs.get(bracket)] : [];
}

// Takes the highlighted tokens as { classes, end, line, start, text } and the
// names from analyzeNames, both in order. Returns the ones to mark.
export function findMarks(tokens, names, selectionStart, selectionEnd) {
  return {
    brackets: (selectionStart === selectionEnd) ? matchBracket(tokens, selectionStart) : [],
    occurrences: findOccurrences(names, selectionStart, selectionEnd),
  };
}
