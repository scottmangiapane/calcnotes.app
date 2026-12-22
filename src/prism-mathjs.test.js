import Prism from 'prismjs';
import { describe, expect, test } from 'vitest';

import './prism-mathjs';

// Highlighted words as "type:text", and plain text and defined variables as
// is, one array per line.
function highlight(code) {
  const env = { code, grammar: Prism.languages.mathjs, language: 'mathjs' };
  env.tokens = Prism.tokenize(code, env.grammar);
  Prism.hooks.run('after-tokenize', env);
  const lines = [[]];
  for (const token of env.tokens) {
    const text = (typeof token === 'string') ? token : token.content;
    text.split('\n').forEach((part, i) => {
      if (i > 0) {
        lines.push([]);
      }
      if (part.trim()) {
        const plain = (typeof token === 'string') || token.type === 'variable';
        lines.at(-1).push(plain ? part.trim() : `${token.type}:${part}`);
      }
    });
  }
  return (lines.length === 1) ? lines[0] : lines;
}

describe('numbers', () => {
  test.each([
    ['42', 'number:42'],
    ['3.14', 'number:3.14'],
    ['.5', 'number:.5'],
    ['1.5e3', 'number:1.5e3'],
    ['1,250.50', 'number:1,250.50'],
    ['1,234,567', 'number:1,234,567'],
    ['0x1F', 'number:0x1F'],
    ['0b101i8', 'number:0b101i8'],
  ])('highlights %s as one number', (code, token) => {
    expect(highlight(code)).toEqual([token]);
  });

  test('does not treat separate values as one grouped number', () => {
    expect(highlight('max(2, 100)')).toEqual(['function:max', 'punctuation:(', 'number:2', 'punctuation:,', 'number:100', 'punctuation:)']);
    expect(highlight('1234,567')).toEqual(['number:1234', 'punctuation:,', 'number:567']);
  });
});

describe('names', () => {
  test('colors units, built-in functions and constants the way math.js reads them', () => {
    expect(highlight('5 km to mi')).toEqual(['number:5', 'unit:km', 'keyword:to', 'unit:mi']);
    expect(highlight('sin(30 deg)')).toEqual(['function:sin', 'punctuation:(', 'number:30', 'unit:deg', 'punctuation:)']);
    expect(highlight('e^(i pi)')).toEqual(['constant:e', 'operator:^', 'punctuation:(', 'constant:i', 'constant:pi', 'punctuation:)']);
  });

  test('prefers built-in functions over units with the same name, like math.js', () => {
    expect(highlight('5 min')).toEqual(['number:5', 'builtin:min']);
  });

  test('colors keywords, booleans and special constants', () => {
    expect(highlight('x and not y')).toEqual(['undefined:x', 'keyword:and', 'keyword:not', 'undefined:y']);
    expect(highlight('7 mod 2')).toEqual(['number:7', 'keyword:mod', 'number:2']);
    expect(highlight('true or false')).toEqual(['boolean:true', 'keyword:or', 'boolean:false']);
    for (const name of ['null', 'undefined', 'Infinity', 'NaN']) {
      expect(highlight(name)).toEqual([`constant:${name}`]);
    }
  });

  test('colors end as a keyword in matrix indexes', () => {
    expect(highlight('list[2:end]')).toEqual(['undefined:list', 'punctuation:[', 'number:2', 'operator::', 'keyword:end', 'punctuation:]']);
  });

  test('does not color keywords inside longer names', () => {
    expect(highlight('total')).toEqual(['undefined:total']);
    expect(highlight('tomato')).toEqual(['undefined:tomato']);
    expect(highlight('endpoint')).toEqual(['undefined:endpoint']);
  });

  test('colors names after a dot as properties', () => {
    expect(highlight('obj.kg')).toEqual(['undefined:obj', 'punctuation:.', 'property:kg']);
    expect(highlight('list.size()')).toEqual(['undefined:list', 'punctuation:.', 'property:size', 'punctuation:(', 'punctuation:)']);
  });

  test('colors function definitions and calls as functions', () => {
    expect(highlight('tip(bill) = bill / 5')[0]).toBe('function-definition:tip');
    expect(highlight('tip(20)')[0]).toBe('function:tip');
  });
});

describe('names you define', () => {
  test('are plain from the line that assigns them', () => {
    expect(highlight('5 m\nm = 3\n5 m')).toEqual([
      ['number:5', 'unit:m'],
      ['m', 'operator:=', 'number:3'],
      ['number:5', 'm'],
    ]);
  });

  test('are units until assigned, as A is amperes in math.js', () => {
    expect(highlight('A\nA = [1, 2]\nA')).toEqual([['unit:A'], ['A', 'operator:=', 'punctuation:[', 'number:1', 'punctuation:,', 'number:2', 'punctuation:]'], ['A']]);
  });

  test('can override built-ins and constants', () => {
    expect(highlight('pi = 3\npi')).toEqual([['pi', 'operator:=', 'number:3'], ['pi']]);
  });

  test('function parameters only count on their own line', () => {
    expect(highlight('f(m) = m * 2\n5 m')).toEqual([
      ['function-definition:f', 'punctuation:(', 'm', 'punctuation:)', 'operator:=', 'm', 'operator:*', 'number:2'],
      ['number:5', 'unit:m'],
    ]);
  });

  test('do not count when only compared', () => {
    expect(highlight('kg == 2')[0]).toBe('unit:kg');
  });
});

describe('undefined names', () => {
  test('are marked until a line assigns them', () => {
    expect(highlight('total * 2\ntotal = 5\ntotal')).toEqual([
      ['undefined:total', 'operator:*', 'number:2'],
      ['total', 'operator:=', 'number:5'],
      ['total'],
    ]);
  });

  test('include calls to functions nothing defines', () => {
    const env = { code: 'tip(20)', grammar: Prism.languages.mathjs, language: 'mathjs' };
    env.tokens = Prism.tokenize(env.code, env.grammar);
    Prism.hooks.run('after-tokenize', env);
    expect(env.tokens[0].type).toBe('function');
    expect(env.tokens[0].alias).toBe('undefined');
  });

  test('leave out object keys', () => {
    expect(highlight('{a: 1, b: 2}')).toEqual(['punctuation:{', 'property:a', 'operator::', 'number:1', 'punctuation:,', 'property:b', 'operator::', 'number:2', 'punctuation:}']);
  });

  test('still count a range inside a matrix', () => {
    expect(highlight('[lo:hi]')).toEqual(['punctuation:[', 'undefined:lo', 'operator::', 'undefined:hi', 'punctuation:]']);
  });
});

describe('strings, comments and operators', () => {
  test('highlights double and single quoted strings', () => {
    expect(highlight('"say \\"hi\\""')).toEqual(['string:"say \\"hi\\""']);
    expect(highlight("'hi'")).toEqual(["string:'hi'"]);
  });

  test("treats a quote right after a value as the transpose operator", () => {
    expect(highlight("list'")).toEqual(['undefined:list', "operator:'"]);
    expect(highlight("[1, 2]'")).toContain("operator:'");
  });

  test('highlights the rest of the line after # as a comment', () => {
    expect(highlight('5 km # about 1,000 m')).toEqual(['number:5', 'unit:km', 'comment:# about 1,000 m']);
  });

  test('highlights multi-character operators as one', () => {
    expect(highlight('a .* b')).toContain('operator:.*');
    expect(highlight('a == b')).toContain('operator:==');
    expect(highlight('a ?? b')).toContain('operator:??');
    expect(highlight('20%')).toEqual(['number:20', 'operator:%']);
  });
});
