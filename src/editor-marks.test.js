import Prism from 'prismjs';
import { describe, expect, test } from 'vitest';

import { findMarks } from './editor-marks';
import { analyzeNames } from './names';
import './prism-mathjs';

// The highlighted tokens of code, shaped the way the editor reads them.
function tokensOf(code) {
  const env = { code, grammar: Prism.languages.mathjs, language: 'mathjs' };
  env.tokens = Prism.tokenize(code, env.grammar);
  Prism.hooks.run('after-tokenize', env);
  const tokens = [];
  let line = 0;
  let offset = 0;
  for (const token of env.tokens) {
    const text = (typeof token === 'string') ? token : token.content;
    if (typeof token === 'string') {
      line += text.split('\n').length - 1;
    } else {
      const classes = [token.type, ...[token.alias ?? []].flat()];
      tokens.push({ classes, end: offset + text.length, line, start: offset, text });
    }
    offset += text.length;
  }
  return tokens;
}

// Each mark as "line:text@start" for the given caret or selection, marked in
// code with | or the first [ ].
function marks(marked) {
  if (marked.includes('|')) {
    const start = marked.indexOf('|');
    return marksAt(marked.replace('|', ''), start, start);
  }
  return marksAt(marked.replace('[', '').replace(']', ''), marked.indexOf('['), marked.indexOf(']') - 1);
}

function marksAt(code, start, end) {
  const { brackets, occurrences } = findMarks(tokensOf(code), analyzeNames(code), start, end);
  const lineOf = (mark) => code.slice(0, mark.start).split('\n').length - 1;
  const describe = (mark) => `${lineOf(mark)}:${mark.text}@${mark.start}`;
  return { brackets: brackets.map(describe), occurrences: occurrences.map(describe) };
}

describe('occurrences', () => {
  test('marks every use of the name at the caret', () => {
    expect(marks('rate = 5\nrate * 2 + r|ate').occurrences).toEqual(['0:rate@0', '1:rate@9', '1:rate@20']);
  });

  test('count a caret just before or after a name', () => {
    expect(marks('x = 1\n|x').occurrences).toHaveLength(2);
    expect(marks('x = 1\nx|').occurrences).toHaveLength(2);
  });

  test('include function definitions and calls', () => {
    expect(marks('f(n) = n * 2\n|f(3)').occurrences).toEqual(['0:f@0', '1:f@13']);
  });

  test('keep parameters to their own line', () => {
    expect(marks('x = 1\nf(x) = |x + 1\nx').occurrences).toEqual(['1:x@8', '1:x@13']);
    expect(marks('x = 1\nf(x) = x + 1\n|x').occurrences).toEqual(['0:x@0', '2:x@19']);
  });

  test('follow a selection only when it is exactly one name', () => {
    expect(marks('x = 1\n[x]').occurrences).toHaveLength(2);
    expect(marks('x = 1\n[x +] 1').occurrences).toEqual([]);
  });

  test('skip names used only once, properties and comments', () => {
    expect(marks('r|ate = 5').occurrences).toEqual([]);
    expect(marks('kg = 1\nobj.k|g').occurrences).toEqual([]);
    expect(marks('x = 1 # x|').occurrences).toEqual([]);
  });
});

describe('brackets', () => {
  test('marks the pair next to the caret', () => {
    expect(marks('(1 + (2 * 3)|)').brackets).toEqual(['0:)@11', '0:(@5']);
    expect(marks('|(1 + 2)').brackets).toEqual(['0:(@0', '0:)@6']);
  });

  test('prefers the bracket just before the caret', () => {
    expect(marks('f(2)|[1]').brackets).toEqual(['0:)@3', '0:(@1']);
  });

  test('does not pair brackets across lines or of different kinds', () => {
    expect(marks('(1 +\n2|)').brackets).toEqual([]);
    expect(marks('[1, 2)|').brackets).toEqual([]);
  });

  test('ignores brackets in strings and comments', () => {
    expect(marks('"(" + (1|)').brackets).toEqual(['0:)@8', '0:(@6']);
    expect(marks('2 # (|)').brackets).toEqual([]);
  });

  test('is skipped while text is selected', () => {
    expect(marks('[(1)]').brackets).toEqual([]);
  });
});
