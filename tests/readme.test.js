// Runs the JavaScript examples of README.md and compares each result with the value
// written at the start of the comment beside it, and checks that every linked file exists.
import { deepEqual, equal, ok } from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { signedSumExample } from '../docs/examples/signed-sum.mjs';
import * as radix from '../js/balanced-radix.js';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('README examples give the results written beside them', () => {
  let checked = 0;
  const check = (actual, expected, line) => { equal(String(actual), expected, line); checked++; };
  for (const block of readme.matchAll(/```js\r?\n([\s\S]*?)```/g)) {
    // A block runs from top to bottom, so a line can use the constants above it.
    const body = block[1].split(/\r?\n/).filter(line => !line.startsWith('import ')).map(line => {
      const example = /^(?!const )(.+?);\s*\/\/ (?:'([^']*)'|(-?\d+|true|false))/.exec(line);
      return example ? `check(${example[1]}, ${JSON.stringify(example[2] ?? example[3])}, ${JSON.stringify(line)});` : line;
    });
    new Function('check', ...Object.keys(radix), body.join('\n'))(check, ...Object.values(radix));
  }
  ok(checked >= 50, `only ${checked} examples found`);
});

test('平衡三進の桁和 0 の全 7 語、6 回の移動、折返しと比較例', () => {
  const { rows, back } = signedSumExample();
  equal(rows.map(r => r.unsigned.join('')).join(' '), '012 021 120 111 102 201 210');
  deepEqual(rows.map(r => r.value), [-8, -6, 2, 0, -2, 6, 8]);
  deepEqual(rows.slice(1).map(r => r.move.l1), [2, 2, 2, 2, 2, 2]);
  equal(back.l1, 4);
  deepEqual([rows[3], rows[6]].map(r => [radix.format(r.word, true), r.value, r.nonzero]),
    [['000', 0, 0], ['10~1', 8, 2]]);
});

test('README links to files that exist', () => {
  const targets = [...readme.matchAll(/\]\((?!https?:)([^)#]+)/g)].map(link => link[1]);
  ok(targets.length >= 10);
  for (const target of targets) ok(existsSync(new URL(`../${target}`, import.meta.url)), target);
});
