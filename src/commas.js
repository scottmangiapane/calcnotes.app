import Prism from 'prismjs';

import './prism-mathjs';

const CLOSING = new Set([')', ']', '}']);
const OPENING = new Set(['(', '[', '{']);

/*
 * Reads thousands separators (1,250.50) in a line, using the same tokenizer
 * as the syntax highlighting, so strings and comments are left alone.
 *
 * Outside brackets a comma means nothing to math.js, so separators there are
 * always removed. Inside brackets a comma can also separate arguments or
 * matrix entries: `max(2,100)` could mean max(2100) or max(2, 100).
 *
 * Returns `thousands`, the line with every separator removed, and
 * `separated`, the line with only the separators inside brackets kept as
 * commas, or null when there are none and the line has a single reading.
 */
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
