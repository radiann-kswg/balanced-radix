// Runs the JavaScript examples of README.md and compares each result with the value
// written at the start of the comment beside it, and checks that every linked file exists.
import { equal, ok } from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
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

test('README links to files that exist', () => {
  const targets = [...readme.matchAll(/\]\((?!https?:)([^)#]+)/g)].map(link => link[1]);
  ok(targets.length >= 10);
  for (const target of targets) ok(existsSync(new URL(`../${target}`, import.meta.url)), target);
});
