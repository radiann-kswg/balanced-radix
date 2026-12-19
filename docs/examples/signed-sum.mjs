// 平衡三進 3 桁だけの教材。表では上位から、語の API には下位から渡す。
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { format, fromUnsigned, parse, toInteger, toUnsigned } from '../../js/balanced-radix.js';

function reflected(width) {
  if (width === 0) return [[]];
  const tails = reflected(width - 1);
  return [0, 1, 2].flatMap(d =>
    (d === 1 ? [...tails].reverse() : tails).map(tail => [d, ...tail]));
}

function step(from, to) {
  const delta = to.map((d, i) => d - from[i]);
  return { delta, l1: delta.reduce((s, d) => s + Math.abs(d), 0) };
}

export function signedSumExample() {
  // 独立な参照。符号付きのまま全 27 語を走査し、位の重みを使って整数値を求める。
  const reference = new Map();
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    if (a + b + c === 0) reference.set([a, b, c].join(','), 9 * a + 3 * b + c);
  }
  assert.equal(reference.size, 7);

  // 各桁に 1 を足すと、桁和 0 は通常三進の桁和 3 に対応する。
  const all = reflected(3);
  assert.equal(all.length, 27);
  assert.equal(new Set(all.map(u => u.join(''))).size, 27);
  const rows = [];
  for (const u of all) {
    if (u[0] + u[1] + u[2] !== 3) continue;
    const word = fromUnsigned(3, [...u].reverse());
    const digits = [...word.digits].reverse();
    const key = digits.join(',');
    const value = toInteger(word);
    assert.deepEqual(digits, u.map(d => d - 1));
    assert.deepEqual(toUnsigned(word).reverse(), u);
    assert.equal(value, reference.get(key));
    assert.ok(reference.delete(key), '重複または対象外の語');
    for (const ascii of [false, true]) assert.deepEqual(parse(3, format(word, ascii)), word);

    const previous = rows.at(-1);
    const move = previous && step(previous.digits, digits);
    if (move) {
      assert.deepEqual(move, step(previous.unsigned, u));
      assert.deepEqual([...move.delta].sort(), [-1, 0, 1]);
      assert.equal(move.l1, 2);
    }
    rows.push({ word, digits, unsigned: u, value, nonzero: digits.filter(d => d !== 0).length, move });
  }
  assert.equal(reference.size, 0);
  const back = step(rows.at(-1).digits, rows[0].digits);
  assert.deepEqual(back, { delta: [-2, 0, 2], l1: 4 });
  return { rows, back };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { rows, back } = signedSumExample();
  console.log('全 27 語から符号付き桁和 0 の 7 語を抽出（上位から表示）');
  console.log('順\t各桁+1\t平衡\tASCII\t整数値\t非ゼロ\t前の語からの差\tL1');
  rows.forEach(({ word, unsigned, value, nonzero, move }, i) => {
    console.log([i + 1, unsigned.join(''), format(word), format(word, true), value, nonzero,
      move ? `[${move.delta}]` : '—', move?.l1 ?? '—'].join('\t'));
  });
  console.log(`末尾で停止。折返し ${format(rows.at(-1).word, true)} → ${format(rows[0].word, true)} は差 [${back.delta}]、L1 = ${back.l1}`);
}
