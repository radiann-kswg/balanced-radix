import { deepEqual, equal, match, throws } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { RadixSyntaxError, evaluate, parse } from '../skills/balanced-radix/scripts/balanced-radix-eval.mjs';

const script = fileURLToPath(new URL('../skills/balanced-radix/scripts/balanced-radix-eval.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const one = (base, text, options) => evaluate(base, text, options).rows[0];

test('evaluates decimal and digit literals, infix operators and functions', () => {
  equal(one(3, '100 + 50').result, 150);
  equal(one(3, 'B:11~101').result, 100);
  equal(one(3, 'B:1#').result, 2);                      // Libra の # は −1
  equal(one(3, '1 + 2 * 3').result, 7);
  equal(one(3, '(1 + 2) * 3').result, 9);
  equal(one(3, '10 - 3 - 2').result, 5);
  equal(one(3, '-5 + 2').result, -3);
  equal(one(3, '- - 5').result, 5);
  equal(one(3, '100 / 7').result, 14);
  equal(one(3, '100 % 7').result, 2);
  equal(one(3, '7 / 2').result, 3);                     // ちょうど半分は 0 に近い商（3 余り 1）
  equal(one(3, '余り(7, 2)').result, 1);
  equal(one(5, '2 << 2').result, 50);
  equal(one(5, '1 + 1 << 1').result, 10);               // (1 + 1) << 1
  equal(one(5, 'round(88, 2) >> 1').result, 20);
  equal(one(3, '4 & -4').result, -4);                   // 桁ごとの小さい方
  equal(one(3, '大(4, 反転(4))').result, 4);
  equal(one(3, 'NOT(4)').result, -4);
  equal(one(7, 'compare(3, -4)').sign, '+1');
  equal(one(7, '符号(3 - 4)').sign, '-1');
  equal(one(3, 'parity(5, -3, 7)', { width: 3 }).result, -9);
  equal(one(3, 'x + 1', { assigned: { x: 2 } }).result, 3);
});

test('reports carries, the high word of a product, and wrapped results', () => {
  deepEqual(one(3, '100 + 50', { width: 5 }), { inputs: {}, overflow: true, carry: 1, result: -93, word: '~10~1~10', overline: '1̅01̅1̅0', unsigned: [0, 1, 0, 0, 1] });
  equal(one(3, '100 + 21', { width: 5 }).overflow, false);
  const product = one(5, '-7 * 9', { width: 3 });
  deepEqual([product.result, product.overflow, product.high], [62, true, '00~1']);
});

test('base 4 and 6 compute on two signals', () => {
  const seven = one(4, '7', { width: 3 });
  deepEqual([seven.result, seven.word, seven.check], [7, 'L:1~2~1 R:02~1', true]);
  equal(one(4, '-(L:1~2~1)', { width: 3 }).word, 'L:0~21 R:~121');
  equal(one(4, 'R:02~1 + 1', { width: 3 }).result, 8);
  equal(one(4, 'L:1\tR:1', { width: 1 }).result, 1);
  equal(one(6, '100 / 7').result, 14);
  equal(one(6, 'compare(-3, 2)').sign, '-1');
  // 片方の信号だけがあふれると、2 本が食い違う
  const wrapped = one(4, '17 + 17', { width: 3 });
  deepEqual([wrapped.result, wrapped.check, wrapped.carry], [null, false, { left: 1, right: 0 }]);
  equal(one(4, 'L:1~2~1 R:020', { width: 3 }).check, false);
  throws(() => one(4, '3 * 2'), RangeError);
  throws(() => one(4, 'B:11'), RangeError);
});

test('enumerates unassigned variables over the whole word', () => {
  const table = evaluate(3, 'a + b', { width: 1 });
  deepEqual(table.variables, ['a', 'b']);
  deepEqual(table.rows.map(r => [r.inputs.a, r.inputs.b, r.result, r.carry ?? 0]), [
    [-1, -1, 1, -1], [-1, 0, -1, 0], [-1, 1, 0, 0], [0, -1, -1, 0], [0, 0, 0, 0], [0, 1, 1, 0], [1, -1, 0, 0], [1, 0, 1, 0], [1, 1, -1, 1],
  ]);
  equal(evaluate(4, 'a + 1', { width: 1 }).rows.length, 3);          // 2 信号で表せるのは −1〜1
  equal(evaluate(3, 'a / b', { width: 1 }).rows[1].result, null);    // 0 で割る行は空
  throws(() => evaluate(3, 'a + b'), RadixSyntaxError);
});

test('a count of digits may be a variable or the result of an operation', () => {
  equal(one(3, 'shift(1, n)', { width: 2, assigned: { n: 1 } }).result, 3);
  equal(one(3, '1 << n', { width: 2, assigned: { n: 1 } }).result, 3);
  equal(one(3, '9 >> n', { assigned: { n: 2 } }).result, 1);
  equal(one(5, 'round(88, 1 + 1)').result, 100);
  // 表では、桁数にできない行（丸めの負の桁数）だけが空になる
  deepEqual(evaluate(3, 'round(a, n)', { width: 1 }).rows.map(r => [r.inputs.a, r.inputs.n, r.result]), [
    [-1, -1, null], [-1, 0, -1], [-1, 1, 0], [0, -1, null], [0, 0, 0], [0, 1, 0], [1, -1, null], [1, 0, 1], [1, 1, 0],
  ]);
  throws(() => one(3, 'shift(1, compare(1, 2))'), RangeError);
});

test('a word too wide for a safe integer keeps its digits', () => {
  const wide = one(7, `B:${'3'.repeat(40)} + 1`, { width: 40 });
  deepEqual([wide.result, wide.word, wide.carry], [null, '~3'.repeat(40), 1]);
  throws(() => evaluate(7, 'a + 1', { width: 40 }), RadixSyntaxError); // 総当たりにはできない
  throws(() => evaluate(9, 'a + 1', { width: 1 }), /base from 3 to 7/); // 基数の誤りは、行数の誤りにしない
});

test('a single signal is converted to both signals by its digits', () => {
  for (const [base, width, outerDigit] of [[4, 28, 2], [6, 22, 3]]) {
    const zeros = '0'.repeat(width - 1);
    const digits = '1' + zeros; // b^(width − 1) exceeds the safe integers but fits both signals.
    const pair = 'L:' + digits + ' R:' + digits;
    for (const prefix of ['L:', 'R:']) {
      const value = one(base, prefix + digits, { width });
      deepEqual([value.result, value.word, value.check], [null, pair, true]);
    }
    // The extreme leading digit places the value outside the other signal's range.
    throws(() => one(base, 'L:~' + outerDigit + zeros, { width }), /does not fit in both signals/);
    throws(() => one(base, 'R:' + outerDigit + zeros, { width }), /does not fit in both signals/);
  }
});

test('rejects what it cannot read', () => {
  for (const text of ['', '5 +', '(1', '1 2', 'nope(1)', '1 ~ 2', '1~1', 'a b']) throws(() => parse(text), RadixSyntaxError, text);
  throws(() => one(3, '1 / 0'), RangeError);
  throws(() => one(3, '1000'), RangeError);              // 6 桁に入らない
  throws(() => one(3, 'B:12'), RangeError);
  throws(() => one(3, 'B:1111111'), RangeError);
  throws(() => one(3, 'compare(1, 2) + 1'), RangeError);
});

test('command line', () => {
  equal(run('3', '100 + 50', '--width', '5').stdout.trim(), '-93  ~10~1~10  1̅01̅1̅0  (overflow: carry +1)');
  equal(run('4', '7', '--width', '3').stdout.trim(), '7  L:1~2~1 R:02~1  L:12̅1̅ R:021̅');
  equal(run('7', 'compare(a, b)', 'a=3', 'b=-4').stdout.trim(), '+1');
  equal(run('3', 'a & -a', '--width', '1').stdout.replaceAll('\r', ''), '| a | a & -a |\n| --- | --- |\n| -1 | -1 1̅ |\n| 0 | 0 0 |\n| 1 | -1 1̅ |\n');
  match(run('3', 'a + b', '--width', '1').stdout, /\| 1 \| 1 \| -1 1̅ \| carry \+1 \|/);
  const scalar = JSON.parse(run('3', 'x + 1', 'x=B:1~1', '--json').stdout);
  deepEqual([scalar.assigned.x, scalar.rows[0].inputs.x, scalar.rows[0].result], [2, 2, 3]);
  for (const args of [[], ['3'], ['9', '1'], ['3', '5 +'], ['3', '1 / 0'], ['3', 'a', 'a=?'], ['3', '1', '--width', '0']]) equal(run(...args).status, 2, args.join(' '));
  // 代入の右辺は、値の決まった式だけ（変数が残る式を総当たりの 1 行目で代用しない）
  for (const args of [['3', 'x', 'x=y', '--width', '1', '--json'], ['3', 'x', 'x=x'], ['3', 'x + y', 'x=y + 1', 'y=1']]) {
    const r = run(...args);
    deepEqual([r.status, r.stdout], [2, ''], args.join(' '));
  }
  equal(run('3', 'x + 1', 'x=2 * 3').stdout.split('  ')[0], '7');
  equal(run('3', 'shift(1, n)', 'n=1', '--width', '2').stdout.split('  ')[0], '3');
  equal(run('7', `B:${'3'.repeat(40)}`, '--width', '40').stdout.split('  ')[0], '?');
  // 式の中の改行は、表の見出しでは空白にする。JSON の expression は入力のまま
  equal(run('3', 'a\n+ b', '--width', '1').stdout.replaceAll('\r', '').split('\n')[0], '| a | b | a + b | overflow |');
  equal(JSON.parse(run('3', 'a\n+ b', '--width', '1', '--json').stdout).expression, 'a\n+ b');
  // スタックに収まらない長さ・深さの式は入力エラー。表の行を「値が無い」と読まない
  for (const text of ['('.repeat(15000) + '1' + ')'.repeat(15000), `a + ${Array(9000).fill('1').join('+')}`]) {
    const r = run('3', text, '--width', '1');
    deepEqual([r.status, r.stdout, /too long or nested too deep/.test(r.stderr)], [2, '', true]);
  }
  equal(run('--help', 'x').status, 0);
});

test('assignments preserve exact digits when the value is outside the safe integers', () => {
  throws(() => one(3, 'x', { assigned: { x: 'xx1' } }), RadixSyntaxError);
  const trits = '1' + '0'.repeat(35);
  const odd = run('3', 'x >> 2', 'x=B:' + trits, '--width', '36', '--json');
  equal(odd.status, 0, odd.stderr);
  const ternary = JSON.parse(odd.stdout);
  deepEqual([ternary.assigned.x, ternary.rows[0].inputs.x, ternary.rows[0].result], ['B:' + trits, 'B:' + trits, 5559060566555523]);

  const digits = '1' + '0'.repeat(27);
  const pair = 'L:' + digits + ' R:' + digits;
  const even = run('4', 'x - x', 'x=R:' + digits, '--width', '28', '--json');
  equal(even.status, 0, even.stderr);
  const quaternary = JSON.parse(even.stdout);
  deepEqual([quaternary.assigned.x, quaternary.rows[0].inputs.x, quaternary.rows[0].result], [pair, pair, 0]);

  equal(run('4', 'x', 'x=L:1 R:0', '--width', '1', '--json').status, 2);
  equal(run('3', 'x', 'x=sign(1)', '--width', '1', '--json').status, 2);
});
