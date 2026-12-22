import * as math from 'mathjs';
import Prism from 'prismjs';

import { readCommas } from './commas';

const NAME_TOKENS = new Set(['function', 'function-definition', 'identifier', 'property']);
const LAZY_OPERATORS = new Set(['and', 'or', '??']);

// Letters only, so a marker can't be read as part of a number like 1,000.
function letters(index) {
  let result = '';
  do {
    result = String.fromCharCode(97 + (index % 26)) + result;
    index = Math.floor(index / 26) - 1;
  } while (index >= 0);
  return result;
}

// One more underscore than the longest run in the texts, so none can spell a
// marker.
function markerPrefix(texts) {
  const runs = texts.flatMap((text) => text.match(/_+/g) ?? []);
  return '_'.repeat(Math.max(0, ...runs.map((run) => run.length)) + 1);
}

// What math.js reads a quoted string as, so escapes like \u005f count.
function decodeString(quoted) {
  try {
    const { value } = math.parse(quoted);
    return (typeof value === 'string') ? value : quoted;
  } catch {
    return quoted;
  }
}

function tryParse(line) {
  const { separated, thousands } = readCommas(line);
  for (const reading of [thousands, separated]) {
    if (reading !== null) {
      try {
        return math.parse(reading);
      } catch {
        // Try the other reading, like evaluateLine does.
      }
    }
  }
  return null;
}

// Splits the highlighted text into lines, with each name swapped for a marker
// so the names math.js parses can be traced back to where they are.
function readLines(text) {
  const lines = [{ names: [], pieces: [], strings: [] }];
  let offset = 0;
  for (const token of Prism.tokenize(text, Prism.languages.mathjs)) {
    const content = (typeof token === 'string') ? token : token.content;
    if (typeof token !== 'string' && NAME_TOKENS.has(token.type)) {
      const name = { end: offset + content.length, start: offset, text: content };
      lines.at(-1).names.push(name);
      lines.at(-1).pieces.push(name);
    } else {
      content.split('\n').forEach((part, i) => {
        if (i > 0) {
          lines.push({ names: [], pieces: [], strings: [] });
        }
        lines.at(-1).pieces.push(part);
      });
      if (token.type === 'string') {
        lines.at(-1).strings.push(decodeString(content));
      }
    }
    offset += content.length;
  }
  const sources = text.split('\n');
  lines.forEach((line, i) => {
    const prefix = markerPrefix([sources[i], ...line.strings]);
    line.names.forEach((name, n) => {
      name.marker = prefix + letters(n);
    });
    const renamed = line.pieces.map((piece) => (typeof piece === 'string') ? piece : piece.marker).join('');
    line.byMarker = new Map(line.names.map((name) => [name.marker, name]));
    line.node = tryParse(renamed);
  });
  return lines;
}

function assignedNames(line) {
  const names = [];
  line.node?.traverse((node) => {
    if (node.isAssignmentNode && !node.index && node.object.isSymbolNode) {
      names.push(node.object.name);
    } else if (node.isFunctionAssignmentNode) {
      names.push(node.name);
    }
  });
  return names.map((name) => line.byMarker.get(name)?.text).filter(Boolean);
}

// The same order math.js looks up a symbol in, after the note's own names.
function lookUp(name, defined, call) {
  if (defined.has(name)) {
    return { kind: 'variable', symbol: 'user:' + name };
  }
  if (Object.hasOwn(math, name)) {
    const kind = (typeof math[name] === 'function') ? 'builtin' : 'constant';
    return call && kind !== 'builtin' ? null : { kind, symbol: 'math:' + name };
  }
  if (!call && math.Unit.isValuelessUnit(name)) {
    return { kind: 'unit', symbol: 'unit:' + name };
  }
  return null;
}

// Follows one line in the order math.js evaluates it, and says what each name
// is. Returns false if the parsed names don't line up with the highlighted ones.
function walkLine(line, state) {
  const seen = new Set();
  let consistent = true;
  let failed = false;

  function take(marker) {
    const name = line.byMarker.get(marker);
    if (!name || seen.has(marker)) {
      consistent = false;
      return null;
    }
    seen.add(marker);
    return name;
  }

  function define(name) {
    if (!failed) {
      state.defined.add(name.text);
    }
  }

  function resolve(name, scope, call) {
    if (scope.params.has(name.text)) {
      Object.assign(name, { kind: 'parameter', symbol: scope.params.get(name.text) });
      return;
    }
    // A function body looks names up when it's called, so anything the note
    // assigns anywhere is fine there.
    const found = lookUp(name.text, scope.inBody ? state.assigned : state.defined, call);
    Object.assign(name, found ?? { kind: 'undefined', symbol: 'undefined:' + name.text });
    if (!found && !scope.inBody && !scope.maybe) {
      failed = true;
    }
  }

  function visitSymbol(node, scope, call = false) {
    // math.js reads end as a name inside indexes, where it's a keyword to us.
    if (node.name === 'end' && !line.byMarker.has('end')) {
      return;
    }
    const name = take(node.name);
    if (name) {
      resolve(name, scope, call);
    }
  }

  function visit(node, scope) {
    if (node.isSymbolNode) {
      visitSymbol(node, scope);
    } else if (node.isFunctionNode && node.fn.isSymbolNode) {
      visitSymbol(node.fn, scope, true);
      node.args.forEach((arg) => visit(arg, scope));
    } else if (node.isAssignmentNode) {
      if (node.index || !node.object.isSymbolNode) {
        visit(node.object, scope);
        if (node.index) {
          visit(node.index, scope);
        }
        visit(node.value, scope);
      } else {
        visit(node.value, scope);
        const name = take(node.object.name);
        if (name) {
          Object.assign(name, { kind: 'variable', symbol: 'user:' + name.text });
          define(name);
        }
      }
    } else if (node.isFunctionAssignmentNode) {
      const name = take(node.name);
      if (name) {
        Object.assign(name, { kind: 'variable', symbol: 'user:' + name.text });
        define(name);
      }
      const params = new Map(scope.params);
      for (const param of node.params) {
        const paramName = take(param);
        if (paramName) {
          const symbol = `param:${state.functions++}:${paramName.text}`;
          Object.assign(paramName, { kind: 'parameter', symbol });
          params.set(paramName.text, symbol);
        }
      }
      visit(node.expr, { ...scope, inBody: true, params });
    } else if (node.isIndexNode && node.dotNotation) {
      const name = take(node.dimensions[0].value);
      if (name) {
        Object.assign(name, { kind: 'property', symbol: null });
      }
    } else if (node.isObjectNode) {
      for (const [key, value] of Object.entries(node.properties)) {
        const name = line.byMarker.get(key) && take(key);
        if (name) {
          Object.assign(name, { kind: 'property', symbol: null });
        }
        visit(value, scope);
      }
    } else if (node.isConditionalNode) {
      visit(node.condition, scope);
      visit(node.trueExpr, { ...scope, maybe: true });
      visit(node.falseExpr, { ...scope, maybe: true });
    } else if (node.isOperatorNode && LAZY_OPERATORS.has(node.op)) {
      visit(node.args[0], scope);
      node.args.slice(1).forEach((arg) => visit(arg, { ...scope, maybe: true }));
    } else {
      node.forEach((child) => visit(child, scope));
    }
  }

  visit(line.node, { inBody: false, maybe: false, params: new Map() });
  return consistent && seen.size === line.names.length;
}

// Without math.js to go on, names are only looked up, never called undefined.
function guessLine(line, state) {
  for (const name of line.names) {
    const found = lookUp(name.text, state.defined, false);
    Object.assign(name, found ?? { kind: 'unknown', symbol: 'name:' + name.text });
  }
}

let cached = { names: [], text: null };

// Every name in the text as { end, kind, start, symbol, text }, where names
// with the same symbol are the same thing to math.js.
export function analyzeNames(text) {
  if (cached.text === text) {
    return cached.names;
  }
  const lines = readLines(text);
  const state = {
    assigned: new Set(lines.flatMap(assignedNames)),
    defined: new Set(),
    functions: 0,
  };
  let trusted = true;
  for (const line of lines) {
    const snapshot = new Set(state.defined);
    if (!line.node || !walkLine(line, state)) {
      // A line that doesn't parse defines nothing, as it can't be evaluated.
      state.defined = snapshot;
      guessLine(line, state);
      // math.js read this line differently, so later lines can't be sure either.
      trusted &&= !line.node;
    }
    if (!trusted) {
      line.names.filter((name) => name.kind === 'undefined').forEach((name) => { name.kind = 'unknown'; });
    }
  }
  const names = lines.flatMap((line) => line.names).map(({ end, kind, start, symbol, text }) => (
    { end, kind, start, symbol, text }
  ));
  cached = { names, text };
  return names;
}
