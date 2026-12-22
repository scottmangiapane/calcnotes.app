import * as math from 'mathjs';
import Prism from 'prismjs';
import { describe, expect, test } from 'vitest';

import { analyzeNames } from './names';
import './prism-mathjs';

// Each name as "text:kind", one array per line.
function kinds(code) {
  const lines = code.split('\n').map(() => []);
  for (const name of analyzeNames(code)) {
    lines[code.slice(0, name.start).split('\n').length - 1].push(`${name.text}:${name.kind}`);
  }
  return lines;
}

// Groups of positions whose names are the same thing.
function symbols(code) {
  const groups = new Map();
  for (const name of analyzeNames(code)) {
    groups.set(name.symbol, [...(groups.get(name.symbol) ?? []), name.start]);
  }
  return [...groups.values()];
}

describe('what a name refers to', () => {
  test('keeps a unit apart from a variable with the same name', () => {
    expect(kinds('5 m\nm = 3\n5 m')).toEqual([['m:unit'], ['m:variable'], ['m:variable']]);
    expect(symbols('5 m\nm = 3\n5 m')).toEqual([[2], [4, 12]]);
  });

  test('keeps a built-in apart from a variable that replaces it', () => {
    expect(symbols('pi\npi = 3\npi')).toEqual([[0], [3, 10]]);
  });

  test('keeps each function parameter to its own function', () => {
    const code = 'x = 1\nf(x) = x + 1\ng(x) = x * 2\nx';
    expect(symbols(code)).toEqual([[0, 32], [6], [8, 13], [19], [21, 26]]);
  });

  test('lets an inner function use the outer function\'s parameters', () => {
    expect(kinds('f(x) = map([1, 2], g(y) = x + y)')[0]).toEqual([
      'f:variable', 'x:parameter', 'map:builtin', 'g:variable', 'y:parameter', 'x:parameter', 'y:parameter',
    ]);
  });

  test('treats keys and properties as neither defined nor undefined', () => {
    expect(kinds('o = {a: 1}\no.a')).toEqual([['o:variable', 'a:property'], ['o:variable', 'a:property']]);
  });
});

describe('undefined names', () => {
  test('are names math.js would fail to find', () => {
    expect(kinds('tip * 2')).toEqual([['tip:undefined']]);
    expect(kinds('nope(2)')).toEqual([['nope:undefined']]);
  });

  test('include units and constants called as functions', () => {
    expect(kinds('m(2)\npi(2)')).toEqual([['m:undefined'], ['pi:undefined']]);
  });

  test('include a variable used in its own assignment', () => {
    expect(kinds('x = x + 1')).toEqual([['x:variable', 'x:undefined']]);
  });

  test('follow statements in order', () => {
    expect(kinds('b = a; a = 1')).toEqual([['b:variable', 'a:undefined', 'a:variable']]);
  });

  test('include names after a failed assignment, like math.js', () => {
    expect(kinds('x = zz + 1\nx')).toEqual([['x:variable', 'zz:undefined'], ['x:undefined']]);
  });

  test('keep the assignments a line made before failing', () => {
    expect(kinds('a = 1; b = zz; c = 2\na\nc')[1]).toEqual(['a:variable']);
    expect(kinds('a = 1; b = zz; c = 2\na\nc')[2]).toEqual(['c:undefined']);
  });

  test('include assigning into something that does not exist', () => {
    expect(kinds('a[2] = 5')).toEqual([['a:undefined']]);
    expect(kinds('obj.x = 2')).toEqual([['obj:undefined', 'x:property']]);
  });

  test('leave out function names called in their own body', () => {
    expect(kinds('f(n) = n <= 1 ? 1 : n * f(n - 1)')[0]).not.toContain('f:undefined');
  });

  test('leave out names a function body gets later in the note', () => {
    expect(kinds('f(x) = x + k\nk = 2')[0]).toContain('k:variable');
    expect(kinds('f(x) = x + nope')[0]).toContain('nope:undefined');
  });

  test('do not stop a branch that may not run from assigning', () => {
    expect(kinds('x = true ? 1 : nope\nx')).toEqual([['x:variable', 'nope:undefined'], ['x:variable']]);
    expect(kinds('y = true or nope\ny')[1]).toEqual(['y:variable']);
  });

  test('are not marked on a line math.js cannot parse, which defines nothing', () => {
    expect(kinds('y = (nope +\ny')).toEqual([['y:unknown', 'nope:unknown'], ['y:undefined']]);
  });

  test('read commas the way the calculation does', () => {
    expect(kinds('max(a,100)')).toEqual([['max:builtin', 'a:undefined']]);
    expect(kinds('list = [1, 2]\nlist[2:end]')[1]).toEqual(['list:variable']);
  });
});

describe('lines math.js reads with names swapped out', () => {
  test('handle more names than there are letters', () => {
    const line = Array(30).fill('x').join(' + ') + ' + nope';
    expect(kinds('x = 1\n' + line)[1]).toEqual([...Array(30).fill('x:variable'), 'nope:undefined']);
  });

  test('handle names that look like the swapped-in ones', () => {
    expect(kinds('_a = 1\n_b = 2\n_a + _b + _aa + _z')[2]).toEqual([
      '_a:variable', '_b:variable', '_aa:undefined', '_z:undefined',
    ]);
  });

  test('handle quoted keys that look like the swapped-in ones', () => {
    expect(kinds('x = 1\n{"_a": x, "__b": x}\nnope')).toEqual([
      ['x:variable'], ['x:variable', 'x:variable'], ['nope:undefined'],
    ]);
    expect(kinds('obj = {"_a": 5}\nobj["_a"]')).toEqual([['obj:variable'], ['obj:variable']]);
  });

  test('handle quoted keys that spell a swapped-in name with escapes', () => {
    expect(kinds('x = 1\n{"\\u005fa": x, \'\\u005f\\u005fb\': x}\nnope')).toEqual([
      ['x:variable'], ['x:variable', 'x:variable'], ['nope:undefined'],
    ]);
  });
});

test('names use the same letters as math.js', () => {
  const isName = (text) => {
    const [token] = Prism.tokenize(text, Prism.languages.mathjs);
    return typeof token !== 'string' && token.content === text && token.type === 'identifier';
  };
  const mismatches = [];
  const ranges = [[0, 0xD7FF], [0xE000, 0xFFFF], [0x1D400, 0x1D7FF]];
  for (const [first, last] of ranges) {
    for (let code = first; code <= last; code++) {
      const char = String.fromCodePoint(code);
      const units = [...char].length === char.length ? [char] : [char[0], char[1]];
      const expected = (units.length === 1)
        ? math.parse.isAlpha(char, '', '')
        : math.parse.isValidMathSymbol(units[0], units[1]);
      // A lone letter is a name, and so is "x" followed by a letter or digit.
      if (isName(char) !== expected || isName('x' + char) !== (expected || /[0-9]/.test(char))) {
        mismatches.push(code.toString(16));
      }
    }
  }
  expect(mismatches).toEqual([]);
});
