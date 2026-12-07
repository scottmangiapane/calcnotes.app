import Prism from 'prismjs';

import './prism-mathjs';

const CLOSING = new Set([')', ']', '}']);
const OPENING = new Set(['(', '[', '{']);

// Inside brackets, max(2,100) could mean max(2100) or max(2, 100), so
// `separated` keeps those commas as a second reading.
export function readCommas(line) {
  const tokens = Prism.tokenize(line, Prism.languages.mathjs);
  let depth = 0;
  let ambiguous = false;
  let separated = '';
  let thousands = '';

  for (const token of tokens) {
    const text = (typeof token === 'string') ? token : token.content;
    if (token.type === 'punctuation') {
      if (OPENING.has(text)) {
        depth++;
      } else if (CLOSING.has(text)) {
        depth = Math.max(depth - 1, 0);
      }
    }
    if (token.type === 'number' && text.includes(',')) {
      const digits = text.replaceAll(',', '');
      thousands += digits;
      separated += (depth > 0) ? text : digits;
      ambiguous ||= (depth > 0);
    } else {
      thousands += text;
      separated += text;
    }
  }

  return { separated: ambiguous ? separated : null, thousands };
}
