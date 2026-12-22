import Prism from 'prismjs';

import { analyzeNames } from './names';

// The letters math.js allows in names, as in its parse.isAlpha.
const LETTER = String.raw`a-zA-Z_$\u00C0-\u02AF\u0370-\u03FF\u2100-\u214F` + [
  '1D400-1D454', '1D456-1D49C', '1D49E-1D49F', '1D4A2', '1D4A5-1D4A6', '1D4A9-1D4AC',
  '1D4AE-1D4B9', '1D4BB', '1D4BD-1D4C3', '1D4C5-1D505', '1D507-1D50A', '1D50D-1D514',
  '1D516-1D51C', '1D51E-1D539', '1D53B-1D53E', '1D540-1D544', '1D546', '1D54A-1D550',
  '1D552-1D6A5', '1D6A8-1D7CB', '1D7CE-1D7FF',
].map((range) => range.split('-').map((hex) => `\\u{${hex}}`).join('-')).join('');
const NAME_CHAR = `[${LETTER}0-9]`;

const IDENT = `[${LETTER}]${NAME_CHAR}*`;
const NOT_IDENT_AFTER = `(?!${NAME_CHAR})`;
const NOT_IDENT_BEFORE = `(?<!${NAME_CHAR})`;
const ident = (suffix = '') => new RegExp(NOT_IDENT_BEFORE + IDENT + suffix, 'u');
const words = (list) => new RegExp(`${NOT_IDENT_BEFORE}(?:${list})${NOT_IDENT_AFTER}`, 'u');

Prism.languages.mathjs = {
  comment: /#.*/,
  string: [
    { pattern: /"(?:\\.|[^\\"\r\n])*"/, greedy: true },
    // A quote directly after a value is the transpose operator, not a string.
    { pattern: new RegExp(String.raw`(?<![${LETTER}0-9)\]}'.])'(?:\\.|[^\\'\r\n])*'`, 'u'), greedy: true },
  ],
  number: [
    /\b0[xX][\da-fA-F]+(?:i\d+)?\b|\b0[bB][01]+(?:i\d+)?\b|\b0[oO][0-7]+(?:i\d+)?\b/,
    new RegExp(String.raw`(?<![${LETTER}0-9.])\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d*)?(?:[eE][+-]?\d+)?`, 'u'),
    /(?:\b\d+(?:\.\d*)?|\B\.\d+)(?:[eE][+-]?\d+)?/,
  ],
  property: new RegExp(String.raw`(?<=\.)` + IDENT, 'u'),
  keyword: words('and|end|in|mod|not|or|to|xor'),
  boolean: words('false|true'),
  constant: words('Infinity|NaN|null|undefined'),
  'function-definition': {
    pattern: ident(String.raw`(?=\s*\([^()]*\)\s*=(?!=))`),
    alias: 'function',
  },
  function: ident(String.raw`(?=\s*\()`),
  identifier: ident(),
  operator: /\.[*/^]|>>>|<<|>>|[=!<>]=|\^\||\?\?|[+\-*/^!%&|~<>=?:']/,
  punctuation: /[()[\]{},;.]/,
};

Prism.hooks.add('after-tokenize', (env) => {
  if (env.language !== 'mathjs') {
    return;
  }
  const names = new Map(analyzeNames(env.code).map((name) => [name.start, name]));
  let offset = 0;
  env.tokens = env.tokens.map((token) => {
    const start = offset;
    offset += (typeof token === 'string') ? token.length : token.content.length;
    const name = names.get(start);
    if (typeof token === 'string' || !name) {
      return token;
    }
    if (token.type === 'identifier') {
      return (name.kind === 'unknown') ? token.content : new Prism.Token(
        (name.kind === 'parameter') ? 'variable' : name.kind, token.content, undefined, token.content);
    }
    if (name.kind === 'undefined' && token.type !== 'property') {
      return new Prism.Token(token.type, token.content, 'undefined', token.content);
    }
    return token;
  });
});
