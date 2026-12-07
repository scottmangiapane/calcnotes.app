import * as math from 'mathjs';
import Prism from 'prismjs';

const IDENT = String.raw`[\p{L}_$][\p{L}\p{N}_$]*`;
const NOT_IDENT_AFTER = String.raw`(?![\p{L}\p{N}_$])`;
const NOT_IDENT_BEFORE = String.raw`(?<![\p{L}\p{N}_$])`;
const ident = (suffix = '') => new RegExp(NOT_IDENT_BEFORE + IDENT + suffix, 'u');
const words = (list) => new RegExp(`${NOT_IDENT_BEFORE}(?:${list})${NOT_IDENT_AFTER}`, 'u');

const ASSIGNMENT = new RegExp(String.raw`(${IDENT})\s*(?:\(([^()]*)\))?\s*=(?!=)`, 'gu');
const IDENTIFIER = new RegExp(IDENT, 'gu');

Prism.languages.mathjs = {
  comment: /#.*/,
  string: [
    { pattern: /"(?:\\.|[^\\"\r\n])*"/, greedy: true },
    // A quote directly after a value is the transpose operator, not a string.
    { pattern: /(?<![\p{L}\p{N}_$)\]}'.])'(?:\\.|[^\\'\r\n])*'/u, greedy: true },
  ],
  number: [
    /\b0[xX][\da-fA-F]+(?:i\d+)?\b|\b0[bB][01]+(?:i\d+)?\b|\b0[oO][0-7]+(?:i\d+)?\b/,
    /(?<![\p{L}\p{N}_$.])\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d*)?(?:[eE][+-]?\d+)?/u,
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

function definitions(line) {
  const assigned = new Set();
  const params = new Set();
  for (const [, name, list = ''] of line.matchAll(ASSIGNMENT)) {
    assigned.add(name);
    for (const [param] of list.matchAll(IDENTIFIER)) {
      params.add(param);
    }
  }
  return { assigned, params };
}

// After user-defined names, the same order math.js resolves a symbol in.
function classify(name) {
  if (Object.hasOwn(math, name)) {
    return typeof math[name] === 'function' ? 'builtin' : 'constant';
  }
  if (math.Unit.isValuelessUnit(name)) {
    return 'unit';
  }
  return null;
}

Prism.hooks.add('after-tokenize', (env) => {
  if (env.language !== 'mathjs') {
    return;
  }
  // Like math.js, names count from the line that assigns them, and function
  // parameters only on their own line.
  const lines = env.code.split('\n').map(definitions);
  const assigned = new Set();
  let line = -1;
  let params;
  function nextLine() {
    line++;
    lines[line].assigned.forEach((name) => assigned.add(name));
    params = lines[line].params;
  }
  nextLine();

  env.tokens = env.tokens.map((token) => {
    if (typeof token === 'string') {
      const newlines = token.split('\n').length - 1;
      for (let i = 0; i < newlines; i++) {
        nextLine();
      }
      return token;
    }
    if (token.type !== 'identifier') {
      return token;
    }
    const name = token.content;
    const type = (assigned.has(name) || params.has(name)) ? null : classify(name);
    return type ? new Prism.Token(type, name, undefined, name) : name;
  });
});
