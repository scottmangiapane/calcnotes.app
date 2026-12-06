import * as math from 'mathjs';
import Prism from 'prismjs';

/*
 * Prism grammar for the math.js expression language.
 * See https://mathjs.org/docs/expressions/syntax.html
 *
 * Plain identifiers are tokenized as `identifier` and resolved after
 * tokenizing, using the same order math.js uses when evaluating a symbol:
 * user-defined name > math.js constant/function > unit.
 */

const IDENT = String.raw`[\p{L}_$][\p{L}\p{N}_$]*`;
const NOT_IDENT_BEFORE = String.raw`(?<![\p{L}\p{N}_$])`;
const ident = (suffix = '') => new RegExp(NOT_IDENT_BEFORE + IDENT + suffix, 'u');

Prism.languages.mathjs = {
  comment: /#.*/,
  string: [
    { pattern: /"(?:\\.|[^\\"\r\n])*"/, greedy: true },
    // A quote directly after a value is the transpose operator, not a string.
    { pattern: /(?<![\p{L}\p{N}_$)\]}'.])'(?:\\.|[^\\'\r\n])*'/u, greedy: true },
  ],
  number: [
    /\b0[xX][\da-fA-F]+(?:i\d+)?\b|\b0[bB][01]+(?:i\d+)?\b|\b0[oO][0-7]+(?:i\d+)?\b/,
    // Numbers with thousands separators (1,250.50): 1-3 leading digits, then
    // groups of exactly three. See commas.js for how they are evaluated.
    /(?<![\p{L}\p{N}_$.])\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d*)?(?:[eE][+-]?\d+)?/u,
    /(?:\b\d+(?:\.\d*)?|\B\.\d+)(?:[eE][+-]?\d+)?/,
  ],
  keyword: new RegExp(
    NOT_IDENT_BEFORE + String.raw`(?:and|in|mod|not|or|to|xor)(?![\p{L}\p{N}_$])`, 'u'
  ),
  boolean: /\b(?:true|false)\b/,
  'function-definition': {
    pattern: ident(String.raw`(?=\s*\([^()]*\)\s*=(?!=))`),
    alias: 'function',
  },
  function: ident(String.raw`(?=\s*\()`),
  identifier: ident(),
  operator: /\.[*/^]|>>>|<<|>>|[=!<>]=|\^\||\?\?|[+\-*/^!%&|~<>=?:']/,
  punctuation: /[()[\]{},;.]/,
};

// Variables, functions and function parameters assigned anywhere in the text.
function definedNames(code) {
  const names = new Set();
  const assignment = new RegExp(
    `(${IDENT})\\s*(?:\\(([^()]*)\\))?\\s*=(?!=)`, 'gu'
  );
  const identifier = new RegExp(IDENT, 'gu');
  for (const [, name, params = ''] of code.matchAll(assignment)) {
    names.add(name);
    for (const [param] of params.matchAll(identifier)) {
      names.add(param);
    }
  }
  return names;
}

function classify(name, userNames) {
  if (userNames.has(name)) {
    return null;
  }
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
  const userNames = definedNames(env.code);
  env.tokens = env.tokens.map((token) => {
    if (typeof token === 'string' || token.type !== 'identifier') {
      return token;
    }
    const type = classify(token.content, userNames);
    return type ? new Prism.Token(type, token.content, undefined, token.content) : token.content;
  });
});
