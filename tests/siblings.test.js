// 兄弟パッケージ（サブモジュール trit/・quadit/・quint/）との照合。
// つなぐのは符号なしの桁（0〜b−1）だけ。サブモジュールを取っていなければ、その照合は省く（git submodule update --init）。
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as R from '../js/balanced-radix.js';

// 幅 2 の語をすべて
function words(base, form) {
  const [low, high] = R.digitRange(base, form), all = [];
  for (let a = low; a <= high; a++) for (let b = low; b <= high; b++) all.push(R.fromDigits(base, [a, b], form));
  return all;
}
// サブモジュールの読み込み。無ければ省いたと出す
async function sibling(t, path) {
  const url = new URL(`../${path}`, import.meta.url);
  if (existsSync(url)) return import(url);
  t.skip(`${path.split('/')[0]}/ が無い（git submodule update --init）`);
}
// 1 桁の語に 1 を足した結果（桁上げは捨てる）
const next = w => R.add(w, R.word(w.base, 1, 1, w.form)).word;

test('実行時のコードは、ほかのファイルを読み込まない', () => {
  assert.doesNotMatch(readFileSync(new URL('../js/balanced-radix.js', import.meta.url), 'utf8'), /\bimport\b|\brequire\(/);
});

test('trit-logic: 3 進の小・大・反転は and・or・not、1 を足すのは cycleUp', async t => {
  const trit = await sibling(t, 'trit/js/trit.js');
  if (!trit) return;
  const T = [false, null, true], on = fn => (...u) => T.indexOf(fn(...u.map(x => T[x])));
  for (const a of words(3, R.BALANCED)) {
    assert.deepEqual(R.digitwise(on(trit.not), a), R.not(a));
    for (const b of words(3, R.BALANCED)) {
      assert.deepEqual(R.digitwise(on(trit.and), a, b), R.and(a, b));
      assert.deepEqual(R.digitwise(on(trit.or), a, b), R.or(a, b));
    }
  }
  for (const d of [-1, 0, 1]) {
    const w = R.word(3, 1, d);
    assert.deepEqual(R.digitwise(on(trit.cycleUp), w), next(w));
  }
});

test('quint-logic: 5 進の小・大・反転は min・max・mirror、1 を足すのは generate', async t => {
  const quint = await sibling(t, 'quint/js/quint.js');
  if (!quint) return;
  for (const a of words(5, R.BALANCED)) {
    assert.deepEqual(R.digitwise(quint.mirror, a), R.not(a));
    for (const b of words(5, R.BALANCED)) {
      assert.deepEqual(R.digitwise(quint.min, a, b), R.and(a, b));
      assert.deepEqual(R.digitwise(quint.max, a, b), R.or(a, b));
    }
  }
  for (const d of [-2, -1, 0, 1, 2]) {
    const w = R.word(5, 1, d);
    assert.deepEqual(R.digitwise(quint.generate, w), next(w));
  }
});

test('quadit-logic: 4 進の符号反転は not、1 を足すのは turn。論理は符号なしの桁で渡す', async t => {
  const quadit = await sibling(t, 'quadit/js/quadit.js');
  if (!quadit) return;
  for (const form of [R.LEFT, R.RIGHT]) {
    for (const a of words(4, form)) {
      // 符号反転で左寄せと右寄せが入れ替わっても、符号なしの桁は not（3 − u）になる
      assert.deepEqual(R.toUnsigned(R.negate(a)), R.toUnsigned(a).map(quadit.not));
      for (const b of words(4, form)) {
        for (const op of [quadit.and, quadit.or, quadit.xor, quadit.min, quadit.max]) {
          assert.deepEqual(R.toUnsigned(R.digitwise(op, a, b)), R.toUnsigned(a).map((u, i) => op(u, R.toUnsigned(b)[i])));
        }
        // 並びはそのまま: 符号なしの桁の小・大は、数の大小と食い違わない
        assert.equal(R.compare(R.digitwise(quadit.min, a, b), R.digitwise(quadit.max, a, b)) <= 0, true);
      }
    }
    for (const w of words(4, form).filter(x => x.digits[1] === 0).map(x => R.fromDigits(4, [x.digits[0]], form))) {
      assert.deepEqual(R.digitwise(quadit.turn, w), next(w));
    }
  }
});
