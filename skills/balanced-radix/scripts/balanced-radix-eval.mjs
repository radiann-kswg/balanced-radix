#!/usr/bin/env node
// Evaluate an expression on fixed-width words of base 3 to 7 with the package's own functions.
// Usage: node balanced-radix-eval.mjs <base> "<expression>" [name=value ...] [--width N] [--json]
// Base 3, 5, 7 compute on balanced words. Base 4 and 6 compute on dual words (a left and a right signal).
// Variables left unassigned are enumerated as a table over the whole range of the word.
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as R from '../../../js/balanced-radix.js';

export class RadixSyntaxError extends Error {}
// V8 reports a stack overflow as a RangeError. An expression too long or nested too deep for the stack
// is an input error: it must not be read as a row without a value, nor end as a crash.
const tooDeep = error => error instanceof RangeError && /call stack/i.test(error.message);

const DEFAULT_WIDTH = 6;
const MAX_ROWS = 343;
// Function names (case-insensitive) and their Japanese names.
const FUNCTIONS = {
  add: 'add', subtract: 'subtract', multiply: 'multiply', divide: 'divide', remainder: 'remainder', negate: 'negate',
  and: 'and', or: 'or', not: 'not', compare: 'compare', sign: 'sign', round: 'round', shift: 'shift',
  parity: 'parity', parityq: 'parityQ',
  和: 'add', 差: 'subtract', 積: 'multiply', 商: 'divide', 余り: 'remainder', 反数: 'negate',
  小: 'and', 大: 'or', 反転: 'not', 比較: 'compare', 符号: 'sign', 丸め: 'round', シフト: 'shift',
};
// Loosest first. A shift binds looser than + and -, as in C.
const INFIX = [{ '|': 'or' }, { '&': 'and' }, { '<<': 'shift', '>>': 'shiftDown' }, { '+': 'add', '-': 'subtract' }, { '*': 'multiply', '/': 'divide', '%': 'remainder' }];
const FORMS = { B: R.BALANCED, L: R.LEFT, R: R.RIGHT };
const TOKEN = /\s*(?:(L:[0-9~]+\s+R:[0-9~]+)|([BLR]:[0-9~#]+)|(\d+)|([\p{L}_][\p{L}\p{N}_]*)|(<<|>>|[-+*/%&|(),]))/uy;

// Text to a tree: { value }, { name } or { fn, args }.
export function parse(text) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  for (let at = 0, m; at < text.trimEnd().length; at = TOKEN.lastIndex) {
    if (!(m = TOKEN.exec(text))) throw new RadixSyntaxError(`Unexpected "${text.slice(at).trim()[0]}" in "${text}"`);
    tokens.push(m[1] ? { literal: m[1] } : m[2] ? { literal: m[2] } : m[3] ? { value: Number(m[3]) } : m[4] ? { name: m[4] } : { op: m[5] });
  }
  let i = 0;
  const take = op => (tokens[i]?.op === op ? (i++, true) : false);
  const need = op => { if (!take(op)) throw new RadixSyntaxError(`Expected "${op}" in "${text}"`); };
  function infix(level) {
    if (level === INFIX.length) return unary();
    let left = infix(level + 1);
    for (let fn; (fn = INFIX[level][tokens[i]?.op]); ) { i++; left = { fn, args: [left, infix(level + 1)] }; }
    return left;
  }
  function unary() {
    if (take('-')) return { fn: 'negate', args: [unary()] };
    const t = tokens[i++];
    if (t?.op === '(') { const inner = infix(0); need(')'); return inner; }
    if (!t || t.op) throw new RadixSyntaxError(`Unexpected ${t ? `"${t.op}"` : 'end'} in "${text}"`);
    if (!t.name || !take('(')) return t;
    const fn = FUNCTIONS[t.name.toLowerCase()], args = [];
    if (!fn) throw new RadixSyntaxError(`Unknown function "${t.name}"`);
    if (!take(')')) { do args.push(infix(0)); while (take(',')); need(')'); }
    return { fn, args };
  }
  const tree = infix(0);
  if (i < tokens.length) throw new RadixSyntaxError(`Unexpected "${tokens[i].op ?? tokens[i].name ?? tokens[i].value ?? tokens[i].literal}" in "${text}"`);
  return tree;
}

// The operations of one base and width. A value is a plain integer (a decimal literal, not yet a word),
// a word (base 3, 5, 7), a dual word (base 4, 6) or a sign ('-1', '0', '+1').
function machine(base, width) {
  const even = base % 2 === 0, notes = { overflow: false };
  const W = v => (typeof v === 'number' ? (even ? R.dual(base, width, v) : R.word(base, width, v)) : v);
  const pad = w => R.fromDigits(base, [...w.digits, ...Array(Math.max(0, width - w.digits.length)).fill(0)], w.form);
  const wide = w => { if (w.digits.length > width) throw new RangeError(`"${R.format(w, true)}" is longer than ${width} digits`); return pad(w); };
  const sum = r => { if (r.overflow) Object.assign(notes, { overflow: true, carry: r.carry }); return r.word; };
  const signed = n => ['-1', '0', '+1'][n + 1];
  // A count of digits may arrive as a word (a variable, or the result of an operation).
  const places = v => (typeof v === 'number' ? v : R.toInteger(v));
  const balanced = fn => (...args) => {
    if (even) throw new RangeError('Base 4 and 6 have add, subtract, negate, divide, remainder, compare and sign only');
    return fn(...args);
  };
  return {
    notes,
    W,
    literal(text) {
      if (text[1] !== ':' || !Object.hasOwn(FORMS, text[0])) throw new RadixSyntaxError('Expected a digit literal starting with B:, L: or R:');
      if (/\s/.test(text)) {
        const d = R.parseDual(base, text);
        return Object.freeze({ left: wide(d.left), right: wide(d.right) });
      }
      const w = wide(R.parse(base, text.slice(2), FORMS[text[0]]));
      if (!even) return w;
      const left = w.form === R.LEFT;
      const { word: other, carry } = R.toForm(w, left ? R.RIGHT : R.LEFT);
      if (carry !== 0) throw new RangeError(`"${text}" does not fit in both signals of ${width} digits`);
      return Object.freeze(left ? { left: w, right: other } : { left: other, right: w });
    },
    add: (a, b) => sum((even ? R.dualAdd : R.add)(W(a), W(b))),
    subtract: (a, b) => sum((even ? R.dualSubtract : R.subtract)(W(a), W(b))),
    negate: a => (typeof a === 'number' ? 0 - a : (even ? R.dualNegate : R.negate)(a)),
    divide: (a, b) => (even ? R.dualDivide : R.divide)(W(a), W(b)).quotient,
    remainder: (a, b) => (even ? R.dualDivide : R.divide)(W(a), W(b)).remainder,
    compare: (a, b) => signed((even ? R.dualCompare : R.compare)(W(a), W(b))),
    sign: a => signed(even ? R.dualCompare(W(a), R.dual(base, width)) : R.sign(W(a))),
    multiply: balanced((a, b) => {
      const p = R.multiply(W(a), W(b));
      if (R.sign(p.high)) Object.assign(notes, { overflow: true, high: p.high });
      return p.low;
    }),
    and: balanced((a, b) => R.and(W(a), W(b))),
    or: balanced((a, b) => R.or(W(a), W(b))),
    not: balanced(a => R.not(W(a))),
    round: balanced((a, n) => R.round(W(a), places(n))),
    shift: balanced((a, n) => R.shift(W(a), places(n))),
    shiftDown: balanced((a, n) => R.shift(W(a), 0 - places(n))),
    parity: balanced((...columns) => R.parity(columns.map(W))),
    parityQ: balanced((...columns) => R.parityQ(columns.map(W))),
  };
}

function run(tree, env, m) {
  if ('value' in tree) return tree.value;
  if (tree.literal) return m.literal(tree.literal);
  if (tree.name) return env[tree.name];
  return m[tree.fn](...tree.args.map(arg => run(arg, env, m)));
}

function variables(tree, found = new Set()) {
  if (tree.name) found.add(tree.name);
  tree.args?.forEach(arg => variables(arg, found));
  return found;
}

// One row of the result: what the expression gives for one choice of the variables.
function row(base, width, tree, inputs) {
  const m = machine(base, width), even = base % 2 === 0;
  const env = Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, typeof v === 'string' ? m.literal(v) : m.W(v)]));
  const value = m.W(run(tree, env, m));
  const out = { inputs, ...m.notes };
  if (out.high) out.high = R.format(out.high, true);
  if (typeof value === 'string') return { ...out, sign: value };
  const agree = !even || R.dualCheck(value);
  // A word too wide for a safe integer still has its digits: the number stays empty ("?").
  const integer = () => { try { return (even ? R.dualToInteger : R.toInteger)(value); } catch { return null; } };
  return {
    ...out,
    result: agree ? integer() : null,
    word: even ? R.formatDual(value, true) : R.format(value, true),
    overline: even ? R.formatDual(value) : R.format(value),
    unsigned: even ? { left: R.toUnsigned(value.left).reverse(), right: R.toUnsigned(value.right).reverse() } : R.toUnsigned(value).reverse(),
    ...(even && { check: agree }),
  };
}

// { variables, rows }. Unassigned variables run over the whole range of the word.
export function evaluate(base, text, { width = DEFAULT_WIDTH, assigned = {} } = {}) {
  const tree = parse(text), free = [...variables(tree)].filter(name => !Object.hasOwn(assigned, name));
  let min = 0, max = 0;
  if (free.length) {
    // range() throws once the ends leave the safe integers: far too many rows anyway. A bad base or width keeps its own error.
    try { [min, max] = base % 2 ? R.range(base, width) : R.dualRange(base, width); } catch (error) {
      if (!/safe integers/.test(error.message)) throw error;
      max = Infinity;
    }
    if ((max - min + 1) ** free.length > MAX_ROWS) {
      throw new RadixSyntaxError(`Too many rows for ${free.join(', ')}: assign values (name=value) or use a narrower --width`);
    }
  }
  const rows = [];
  const walk = (index, inputs) => {
    if (index < free.length) { for (let v = min; v <= max; v++) walk(index + 1, { ...inputs, [free[index]]: v }); return; }
    if (!free.length) { rows.push(row(base, width, tree, inputs)); return; }
    // In a table, a row without a value (a division by zero, a result past the range) stays empty.
    try { rows.push(row(base, width, tree, inputs)); } catch (error) {
      if (!(error instanceof RangeError) || tooDeep(error)) throw error;
      rows.push({ inputs, result: null, overflow: false });
    }
  };
  walk(0, { ...assigned });
  return { variables: free, rows };
}

const carryText = c => (typeof c === 'object' ? `L ${c.left} R ${c.right}` : `${c > 0 ? '+' : ''}${c}`);
const notesText = r => [r.carry !== undefined && `carry ${carryText(r.carry)}`, r.high && `high ${r.high}`, r.check === false && 'the two signals disagree']
  .filter(Boolean).join(', ');
const cell = r => r.sign ?? (r.word === undefined ? '—' : `${r.result ?? '?'} ${r.overline}`);

function main(argv) {
  const json = argv.includes('--json'), at = argv.indexOf('--width');
  const width = at < 0 ? DEFAULT_WIDTH : Number(argv[at + 1]);
  const args = argv.filter((arg, i) => arg !== '--json' && (at < 0 || (i !== at && i !== at + 1)));
  if (args.length < 2 || args[0] === '--help' || args[0] === '-h') {
    console.log('Usage: node balanced-radix-eval.mjs <base 3..7> "<expression>" [name=value ...] [--width N] [--json]');
    console.log(`Values: decimal integers (17, -5) or digits: B:1~101 (base 3, 5, 7), L:1~2~1, R:02~1 or "L:1~2~1 R:02~1" (base 4, 6).`);
    console.log('        ~ goes before a negative digit; base 3 also reads # as -1. Words have --width digits (default 6).');
    console.log('Infix: * / % (remainder), + -, << >> (shift by digits), & (and), | (or), unary -, parentheses.');
    console.log('Functions: add 和, subtract 差, multiply 積, divide 商, remainder 余り, negate 反数, compare 比較, sign 符号,');
    console.log('           and 小, or 大, not 反転, round(a, digits) 丸め, shift(a, digits) シフト, parity(a, b, ...), parityQ(a, b, ...).');
    console.log('Base 4 and 6 compute on two signals and have add, subtract, negate, divide, remainder, compare, sign only.');
    return args.length < 2 ? 2 : 0;
  }
  try {
    const base = Number(args[0]);
    if (![3, 4, 5, 6, 7].includes(base)) throw new RadixSyntaxError('Expected a base from 3 to 7');
    if (!Number.isInteger(width) || width < 1) throw new RadixSyntaxError('Expected --width with a count of digits of 1 or more');
    const assigned = Object.fromEntries(args.slice(2).map(text => {
      const m = /^([\p{L}_][\p{L}\p{N}_]*)=(.+)$/u.exec(text);
      if (!m) throw new RadixSyntaxError(`Invalid assignment "${text}" (use name=value)`);
      const tree = parse(m[2]);
      if (variables(tree).size) throw new RadixSyntaxError(`Invalid assignment "${text}" (the value has a variable)`);
      const value = row(base, width, tree, {});
      if (value.word === undefined || value.check === false) throw new RadixSyntaxError(`Invalid assignment "${text}" (the value is not a number)`);
      // Use the exact digit literal when the value has no safe integer representation.
      const literal = base % 2 ? `B:${value.word}` : value.word;
      return [m[1], value.result ?? literal];
    }));
    const table = evaluate(base, args[1], { width, assigned });
    if (json) {
      console.log(JSON.stringify({ base, width, expression: args[1], assigned, ...table }));
    } else if (!table.variables.length) {
      const r = table.rows[0], notes = notesText(r);
      console.log((r.sign ?? `${r.result ?? '?'}  ${r.word}  ${r.overline}`) + (notes ? `  (${r.overflow ? 'overflow: ' : ''}${notes})` : ''));
    } else {
      const noted = table.rows.some(r => notesText(r));
      // A line break or a bar in the expression would break the table.
      const header = [...table.variables, args[1].replace(/\s*[\r\n]+\s*/g, ' ').replaceAll('|', '\\|'), ...(noted ? ['overflow'] : [])];
      console.log(`| ${header.join(' | ')} |`);
      console.log(`|${header.map(() => ' --- |').join('')}`);
      for (const r of table.rows) {
        console.log(`| ${[...table.variables.map(name => r.inputs[name]), cell(r), ...(noted ? [notesText(r)] : [])].join(' | ')} |`);
      }
    }
    return 0;
  } catch (error) {
    if (tooDeep(error)) error = new RadixSyntaxError('The expression is too long or nested too deep');
    if (!(error instanceof RadixSyntaxError) && !(error instanceof RangeError)) throw error;
    console.error(`balanced-radix-eval: ${error.message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
