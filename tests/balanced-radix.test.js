// 語の演算を、普通の整数の計算と総当たりで照合する。
import { deepEqual, equal, ok, throws } from 'node:assert/strict';
import { test } from 'node:test';
import * as B from '../js/balanced-radix.js';

const { BALANCED, LEFT, RIGHT } = B;
// 基数と形の 7 通り
const KINDS = [[3, BALANCED], [5, BALANCED], [7, BALANCED], [4, LEFT], [4, RIGHT], [6, LEFT], [6, RIGHT]];
const ODD = KINDS.filter(([, form]) => form === BALANCED);
const all = (base, width, form) => {
  const [min, max] = B.range(base, width, form);
  return Array.from({ length: max - min + 1 }, (_, i) => B.word(base, width, min + i, form));
};
// 範囲を一周させた値
const wrap = (value, base, width, form) => {
  const [min] = B.range(base, width, form), m = base ** width;
  return ((value - min) % m + m) % m + min;
};
const int = B.toInteger;

test('digit ranges and word ranges follow the formulas', () => {
  deepEqual(KINDS.map(([b, f]) => B.digitRange(b, f)), [[-1, 1], [-2, 2], [-3, 3], [-2, 1], [-1, 2], [-3, 2], [-2, 3]]);
  deepEqual(B.range(3, 5), [-121, 121]); // Libra の 5 トリットの語
  for (const [base, form] of KINDS) {
    for (let n = 1; n <= 4; n++) {
      const [low, high] = B.digitRange(base, form), s = (base ** n - 1) / (base - 1);
      deepEqual(B.range(base, n, form), [low * s, high * s]);
      equal(B.range(base, n, form)[1] - B.range(base, n, form)[0] + 1, base ** n);
    }
  }
  for (const base of [4, 6]) for (let n = 1; n <= 4; n++) {
    const j = (base / 2 - 1) * (base ** n - 1) / (base - 1);
    deepEqual(B.dualRange(base, n), [-j, j]);
  }
});

test('integers, digits and text convert back and forth', () => {
  for (const [base, form] of KINDS) {
    const [min, max] = B.range(base, 3, form);
    const seen = new Set();
    for (let v = min; v <= max; v++) {
      const w = B.word(base, 3, v, form);
      equal(int(w), v);
      equal(w.digits.reduce((s, d, i) => s + d * base ** i, 0), v);
      deepEqual(B.fromDigits(base, w.digits, form), w);
      deepEqual(B.parse(base, B.format(w), form), w);
      deepEqual(B.parse(base, B.format(w, true), form), w);
      seen.add(B.format(w));
    }
    equal(seen.size, base ** 3);
    throws(() => B.word(base, 3, max + 1, form), RangeError);
    throws(() => B.word(base, 3, min - 1, form), RangeError);
  }
  equal(B.format(B.word(3, 5, 17)), '011̅01̅');
  equal(B.format(B.word(3, 5, 17), true), '01~10~1');
  equal(int(B.parse(5, '1~2')), 3); // 要件定義書の例
  deepEqual(B.parse(3, '1#0#'), B.parse(3, '1~10~1')); // Libra の書き方
  equal(Object.is(B.word(3, 2, 0).digits[0], 0), true);
});

test('unsigned digits shift every digit by the lowest digit', () => {
  const offset = { [BALANCED]: b => (b - 1) / 2, [LEFT]: b => b / 2, [RIGHT]: b => b / 2 - 1 };
  for (const [base, form] of KINDS) {
    for (const w of all(base, 2, form)) {
      const u = B.toUnsigned(w);
      deepEqual(u, w.digits.map(d => d + offset[form](base)));
      ok(u.every(x => x >= 0 && x < base));
      deepEqual(B.fromUnsigned(base, u, form), w);
      // 各信号は、普通の b 進に一定の数を足したもの
      equal(u[0] + u[1] * base, int(w) + offset[form](base) * (base + 1));
      deepEqual(B.digitwise(x => x, w), w);
      deepEqual(B.digitwise(x => base - 1 - x, w).digits, B.negate(w).digits.map(d => d + B.digitRange(base, form)[0] + B.digitRange(base, form)[1]));
    }
  }
  deepEqual(B.digitwise(Math.min, B.parse(4, '1~20', LEFT), B.parse(4, '0~11', LEFT)), B.parse(4, '0~20', LEFT));
});

test('add and subtract return the wrapped word and the carry', () => {
  for (const [base, form] of KINDS) {
    for (const width of base === 3 ? [1, 2, 3] : [1, 2]) {
      const words = all(base, width, form), m = base ** width;
      for (const a of words) for (const b of words) for (const c of [-1, 0, 1]) {
        for (const [op, exact] of [[B.add, int(a) + int(b) + c], [B.subtract, int(a) - int(b) + c]]) {
          const r = op(a, b, c);
          equal(int(r.word) + r.carry * m, exact);
          equal(int(r.word), wrap(exact, base, width, form));
          ok([-1, 0, 1].includes(r.carry));
          equal(r.overflow, r.carry !== 0);
        }
      }
    }
  }
  const r = B.add(B.word(3, 5, 100), B.word(3, 5, 50)); // 150 は 5 桁の範囲 ±121 を超える
  deepEqual([int(r.word), r.carry, r.overflow], [-93, 1, true]);
  // 2 語をつなぐ: 下の語の carry を上の語へ渡す
  const low = B.add(B.word(3, 2, 4), B.word(3, 2, 3)), high = B.add(B.word(3, 2, 1), B.word(3, 2, 0), low.carry);
  equal(int(high.word) * 9 + int(low.word), 9 + 4 + 3);
});

test('negate mirrors the digits, and the form for base 4 and 6', () => {
  for (const [base, form] of KINDS) {
    for (const w of all(base, 2, form)) {
      const n = B.negate(w);
      equal(int(n), 0 - int(w));
      equal(n.form, { [BALANCED]: BALANCED, [LEFT]: RIGHT, [RIGHT]: LEFT }[form]);
      deepEqual(B.negate(n), w);
      ok(n.digits.every(d => !Object.is(d, -0)));
    }
  }
});

test('toForm rewrites a number between the left and the right form', () => {
  for (const base of [4, 6]) {
    for (const w of all(base, 2, LEFT)) {
      const r = B.toForm(w, RIGHT);
      equal(int(r.word) + r.carry * base ** 2, int(w));
      equal(r.overflow, int(w) < B.range(base, 2, RIGHT)[0]);
      if (!r.overflow) deepEqual(B.toForm(r.word, LEFT).word, w);
    }
  }
  throws(() => B.toForm(B.word(3, 2, 1), LEFT), RangeError);
});

test('compare and sign are three-valued', () => {
  for (const [base, form] of KINDS) {
    const words = all(base, 2, form);
    for (const a of words) {
      equal(B.sign(a), Math.sign(int(a)));
      for (const b of words) equal(B.compare(a, b), Math.sign(int(a) - int(b)));
    }
  }
});

test('shift moves the digits and drops what leaves the word', () => {
  for (const [base, form] of KINDS) {
    for (const w of all(base, 3, form)) {
      equal(int(B.shift(w, 1)), wrap(int(w) * base, base, 3, form));
      deepEqual(B.shift(w, 0), w);
      deepEqual(B.shift(w, 3).digits, [0, 0, 0]);
      deepEqual(B.shift(w, -1).digits, [w.digits[1], w.digits[2], 0]);
    }
  }
  equal(int(B.shift(B.word(3, 5, 5), 2)), 45);
});

test('multiply fills two words (base 3, 5, 7)', () => {
  for (const [base, form] of ODD) {
    for (const width of base === 3 ? [1, 2, 3] : [1, 2]) {
      const words = all(base, width, form);
      for (const a of words) for (const b of words) {
        const { low, high } = B.multiply(a, b);
        equal(int(high) * base ** width + int(low), int(a) * int(b) + 0);
        equal(low.digits.length, width);
        equal(high.digits.length, width);
      }
    }
  }
  throws(() => B.multiply(B.word(4, 2, 1, LEFT), B.word(4, 2, 1, LEFT)), RangeError);
});

test('round drops the low digits and lands on the nearest multiple (base 3, 5, 7)', () => {
  for (const [base] of ODD) {
    for (const w of all(base, 3)) {
      for (let k = 0; k <= 3; k++) {
        const r = int(B.round(w, k)), unit = base ** k;
        equal(r % unit + 0, 0);
        ok(Math.abs(int(w) - r) <= (unit - 1) / 2); // ちょうど半分にはならない
        equal(r, Math.round(int(w) / unit) * unit + 0);
        deepEqual(B.shift(B.shift(w, -k), k), B.round(w, k));
      }
    }
  }
  equal(int(B.round(B.word(3, 5, 17), 2)), 18);
  throws(() => B.round(B.word(4, 2, 1, LEFT), 1), RangeError);
});

test('and, or, not work digit by digit (base 3, 5, 7)', () => {
  for (const [base] of ODD) {
    const words = all(base, 2);
    for (const a of words) {
      deepEqual(B.not(a), B.negate(a));
      for (const b of words) {
        deepEqual(B.and(a, b).digits, a.digits.map((d, i) => Math.min(d, b.digits[i])));
        deepEqual(B.or(a, b).digits, a.digits.map((d, i) => Math.max(d, b.digits[i])));
        deepEqual(B.not(B.and(a, b)), B.or(B.not(a), B.not(b))); // ド・モルガン
      }
    }
  }
  // Libra: AND は小さい方、OR は大きい方、NOT は符号反転
  deepEqual(B.and(B.parse(3, '1#0'), B.parse(3, '01#')), B.parse(3, '0##'));
  deepEqual(B.or(B.parse(3, '1#0'), B.parse(3, '01#')), B.parse(3, '110'));
  throws(() => B.and(B.word(4, 2, 1, LEFT), B.word(4, 2, 1, LEFT)), RangeError);
});

test('divide gives the nearest remainder, toward zero on a tie', () => {
  for (const [base, form] of KINDS) {
    const words = all(base, 2, form), [min, max] = B.range(base, 2, form);
    for (const a of words) for (const b of words) {
      if (int(b) === 0) { throws(() => B.divide(a, b), RangeError); continue; }
      const x = int(a), y = int(b), half = 2 * Math.abs(x % y) === Math.abs(y);
      const q = Math.round(Math.abs(x / y) - (half ? 0.5 : 0)) * Math.sign(x) * Math.sign(y) + 0;
      if (q < min || q > max) { throws(() => B.divide(a, b), RangeError); continue; } // 左寄せ・右寄せの端だけ
      const r = B.divide(a, b);
      equal(int(r.quotient), q);
      equal(int(r.quotient) * y + int(r.remainder), x);
      ok(2 * Math.abs(int(r.remainder)) <= Math.abs(y));
      if (half) equal(Math.sign(int(r.remainder)), Math.sign(x));
    }
  }
  const d = (x, y) => { const r = B.divide(B.word(5, 3, x), B.word(5, 3, y)); return [int(r.quotient), int(r.remainder)]; };
  deepEqual(d(7, 3), [2, 1]);
  deepEqual(d(8, 3), [3, -1]); // 余りは最近接
  deepEqual(d(7, 2), [3, 1]); // ちょうど半分は、商を 0 に近い方へ
  deepEqual(d(-7, 2), [-3, -1]);
  deepEqual(d(7, -2), [-3, 1]);
});

test('dual words: the two signals agree on the joint range', () => {
  for (const base of [4, 6]) {
    const [min, max] = B.dualRange(base, 3);
    for (let v = min; v <= max; v++) {
      const d = B.dual(base, 3, v);
      ok(B.dualCheck(d));
      equal(B.dualToInteger(d), v);
      // R(−N) は L(N) の桁ごとの反転。符号反転は、信号の入れ替えと桁の反転
      deepEqual(B.dual(base, 3, -v).right.digits, d.left.digits.map(x => 0 - x));
      deepEqual(B.dualNegate(d), B.dual(base, 3, -v));
      deepEqual(B.parseDual(base, B.formatDual(d)), d);
      deepEqual(B.parseDual(base, B.formatDual(d, true)), d);
    }
    throws(() => B.dual(base, 3, max + 1), RangeError);
    throws(() => B.dual(base, 3, min - 1), RangeError);
  }
  equal(B.formatDual(B.dual(4, 3, 2), true), 'L:01~2 R:002');
  throws(() => B.dual(3, 3, 1), RangeError);
});

test('dual words: one wrong digit in one signal is always detected', () => {
  // 要件定義書 2 節の総当たり（基数 4・3 桁）。6 進でも同じことを確かめる
  const counts = {};
  for (const base of [4, 6]) {
    const [min, max] = B.dualRange(base, 3);
    let single = 0, detected = 0, both = 0, missed = 0, equalDigits = 0;
    for (let v = min; v <= max; v++) {
      const d = B.dual(base, 3, v);
      if (d.left.digits.every((x, i) => x === d.right.digits[i])) equalDigits++;
      for (let i = 0; i < 3; i++) {
        for (const side of ['left', 'right']) {
          const [low, high] = B.digitRange(base, d[side].form);
          for (let x = low; x <= high; x++) {
            if (x === d[side].digits[i]) continue;
            single++;
            if (!B.dualCheck({ ...d, [side]: B.fromDigits(base, d[side].digits.with(i, x), d[side].form) })) detected++;
          }
        }
        for (const e of [-1, 1]) { // 両方の信号の同じ桁が同じ向きにずれる
          const l = d.left.digits[i] + e, r = d.right.digits[i] + e;
          if (l < -base / 2 || l > base / 2 - 1 || r < 1 - base / 2 || r > base / 2) continue;
          both++;
          if (B.dualCheck({ left: B.fromDigits(base, d.left.digits.with(i, l), LEFT), right: B.fromDigits(base, d.right.digits.with(i, r), RIGHT) })) missed++;
        }
      }
    }
    equal(detected, single);
    equal(missed, both);
    counts[base] = [max - min + 1, equalDigits, single, both];
  }
  deepEqual(counts[4], [43, 27, 774, 144]);
});

test('dual words: add and subtract run on each signal', () => {
  for (const base of [4, 6]) {
    const [min, max] = B.dualRange(base, 2), m = base ** 2;
    for (let x = min; x <= max; x++) for (let y = min; y <= max; y++) {
      const a = B.dual(base, 2, x), b = B.dual(base, 2, y);
      for (const [op, exact] of [[B.dualAdd, x + y], [B.dualSubtract, x - y]]) {
        const r = op(a, b);
        equal(int(r.word.left) + r.carry.left * m, exact);
        equal(int(r.word.right) + r.carry.right * m, exact);
        equal(r.overflow, exact < min || exact > max);
        equal(B.dualCheck(r.word), r.carry.left === r.carry.right);
        if (!r.overflow) deepEqual(r.word, B.dual(base, 2, exact));
      }
      equal(B.dualCompare(a, b), Math.sign(x - y));
      if (y === 0) { throws(() => B.dualDivide(a, b), RangeError); continue; }
      const q = B.dualDivide(a, b);
      equal(B.dualToInteger(q.quotient) * y + B.dualToInteger(q.remainder), x);
      ok(2 * Math.abs(B.dualToInteger(q.remainder)) <= Math.abs(y));
    }
  }
  const r = B.dualAdd(B.dual(4, 2, 1), B.dual(4, 2, 1), { left: 1, right: 1 });
  deepEqual(r.word, B.dual(4, 2, 3));
  const broken = { left: B.word(4, 2, 1, LEFT), right: B.word(4, 2, 2, RIGHT) };
  equal(B.dualCheck(broken), false);
  throws(() => B.dualToInteger(broken), RangeError);
  throws(() => B.dualCompare(broken, B.dual(4, 2, 0)), RangeError);
});

test('RAID 4/5: the parity is the digitwise sum mod the base, and rebuilds one column', () => {
  for (const [base, form] of KINDS) {
    const words = all(base, 2, form), step = Math.ceil(words.length / 12);
    const some = words.filter((_, i) => i % step === 0);
    for (const a of some) for (const b of some) for (const c of some) {
      const columns = [a, b, c], p = B.parity(columns);
      ok(p.digits.every((d, i) => (d - a.digits[i] - b.digits[i] - c.digits[i]) % base === 0));
      ok(B.checkParity(columns, p));
      for (let k = 0; k < 3; k++) deepEqual(B.recover(columns.with(k, null), p), columns);
      equal(B.checkParity(columns, B.add(p, B.word(base, 2, 1, form)).word), false);
    }
  }
  throws(() => B.recover([null, null, B.word(3, 2, 1)], B.word(3, 2, 0)), RangeError);
  throws(() => B.parity([B.word(3, 2, 1), null]), RangeError);
  throws(() => B.parity([B.word(3, 2, 1), B.word(3, 3, 1)]), RangeError);
  // RAID 5: パリティ列は最後の列から前へ回る
  deepEqual([0, 1, 2, 3, 4].map(s => B.parityIndex(s, 4)), [3, 2, 1, 0, 3]);
});

test('RAID 6: P and Q rebuild any two lost columns (base 3, 5, 7)', () => {
  for (const [base] of ODD) {
    const words = all(base, 2), step = Math.ceil(words.length / 5), some = words.filter((_, i) => i % step === 0);
    const n = base - 1; // データ列の上限
    const rows = some.flatMap(a => some.map(b => Array.from({ length: n }, (_, k) => [a, b, B.add(a, b).word, B.negate(a), B.shift(b, 1), B.subtract(a, b).word][k])));
    for (const columns of rows) {
      const p = B.parity(columns), q = B.parityQ(columns);
      ok(B.checkParity(columns, p, q));
      for (let i = 0; i < n; i++) {
        deepEqual(B.recover(columns.with(i, null), p, q), columns);
        deepEqual(B.recover(columns.with(i, null), null, q), columns); // P も失った
        deepEqual(B.recover(columns.with(i, null), p, null), columns); // Q も失った
        for (let j = i + 1; j < n; j++) deepEqual(B.recover(columns.with(i, null).with(j, null), p, q), columns);
      }
      deepEqual(B.recover(columns, null, null), columns); // P と Q を失った。列から作り直せる
    }
    const tooMany = Array.from({ length: base }, () => B.word(base, 2, 1));
    throws(() => B.parityQ(tooMany), RangeError);
    ok(B.parity(tooMany)); // P だけなら何列でもよい
  }
  throws(() => B.parityQ([B.word(4, 2, 1, LEFT)]), RangeError);
  throws(() => B.recover([null, null], B.word(3, 2, 0), null), RangeError);
});

test('wrong arguments are rejected', () => {
  for (const base of [2, 8, 3.5, '3', null]) throws(() => B.word(base, 2, 0), RangeError);
  throws(() => B.word(4, 2, 0), RangeError); // 4・6 は形が要る
  throws(() => B.word(3, 2, 0, LEFT), RangeError);
  throws(() => B.word(3, 0, 0), RangeError);
  throws(() => B.word(3, 2, 0.5), RangeError);
  throws(() => B.fromDigits(3, [2, 0]), RangeError);
  throws(() => B.fromDigits(3, []), RangeError);
  throws(() => B.fromUnsigned(3, [3]), RangeError);
  for (const text of ['', '2', '1~', '~~1', '~0', '0̅', '1 0', 'x']) throws(() => B.parse(3, text), RangeError, text);
  throws(() => B.parse(5, '1#'), RangeError); // # は 3 進だけ
  throws(() => B.add(B.word(3, 2, 1), B.word(3, 3, 1)), RangeError);
  throws(() => B.add(B.word(3, 2, 1), B.word(5, 2, 1)), RangeError);
  throws(() => B.add(B.word(4, 2, 1, LEFT), B.word(4, 2, 1, RIGHT)), RangeError);
  throws(() => B.add(B.word(3, 2, 1), B.word(3, 2, 1), 2), RangeError);
  throws(() => B.add({ base: 3, form: BALANCED, digits: [5] }, B.word(3, 1, 1)), RangeError);
  throws(() => B.toInteger(B.fromDigits(7, Array(40).fill(3))), RangeError);
  throws(() => B.parseDual(4, '01~2 002'), RangeError);
  throws(() => B.parityIndex(0, 1), RangeError);
});

// ---- 安全な整数の端。期待値は実装を通さずに、BigInt と手で固定した値から作る ----
const MAX = Number.MAX_SAFE_INTEGER;
const exactDigits = (base, form, width, value) => {
  const b = BigInt(base), low = BigInt(B.digitRange(base, form)[0]), digits = [];
  let v = BigInt(value);
  for (let i = 0; i < width; i++) {
    const d = ((v - low) % b + b) % b + low;
    digits.push(Number(d));
    v = (v - d) / b;
  }
  equal(v, 0n);
  return digits;
};
// 定義どおりの最近接: 余りの絶対値がいちばん小さい商。同じなら 0 に近い商
const exactNearest = (a, b) => {
  const abs = x => (x < 0n ? -x : x), q0 = BigInt(a) / BigInt(b);
  return [q0 - 1n, q0, q0 + 1n].map(q => [q, BigInt(a) - q * BigInt(b)])
    .reduce((best, c) => (abs(c[1]) < abs(best[1]) || (abs(c[1]) === abs(best[1]) && abs(c[0]) < abs(best[0])) ? c : best));
};

test('integers at the ends of the safe range convert exactly', () => {
  equal(int(B.word(4, 28, MAX, LEFT)), MAX);
  deepEqual(B.word(5, 24, MAX).digits.slice(0, 3), [1, -2, 0]);
  for (const [base, form] of KINDS) {
    for (const value of [MAX, MAX - 1, MAX - 2, MAX - 3, MAX - 6, 3 - MAX, 2 - MAX, 1 - MAX, 0 - MAX]) {
      const digits = exactDigits(base, form, 40, value);
      deepEqual(B.word(base, 40, value, form).digits, digits, `word ${base} ${form} ${value}`);
      equal(int(B.fromDigits(base, digits, form)), value, `toInteger ${base} ${form} ${value}`);
    }
    // 安全な整数のすぐ外は、丸めずに RangeError
    for (const value of [2n ** 53n, 2n ** 53n + 1n, -(2n ** 53n), -(2n ** 53n) - 1n, 3n * 2n ** 53n]) {
      throws(() => int(B.fromDigits(base, exactDigits(base, form, 40, value), form)), RangeError, `${base} ${form} ${value}`);
    }
    throws(() => B.word(base, 40, MAX + 1, form), RangeError);
  }
  // 2^53 の平衡 3 進 35 桁（手で固定した桁）
  throws(() => int(B.parse(3, '1~1~10~1~11~11~1~10~1~10~1~1~100~1111001~1~111~1~1~1~1')), RangeError);
});

test('conversion of an oversized word stops before accumulating its lower digits', () => {
  const digits = Array(1000).fill(3);
  let lowReads = 0;
  Object.defineProperty(digits, 0, { get() { lowReads++; return 3; } });
  throws(() => int({ base: 7, form: BALANCED, digits }), RangeError);
  equal(lowReads, 1); // The validity check reads this digit, but integer accumulation does not.
});

test('ranges are exact up to the safe integers, and RangeError beyond', () => {
  deepEqual(B.range(7, 19), [-5699447592686571, 5699447592686571]);
  deepEqual(B.range(3, 34), [-8338590849833284, 8338590849833284]);
  deepEqual(B.dualRange(4, 27), [-6004799503160661, 6004799503160661]); // 右寄せだけの上端は安全な整数の外
  deepEqual(B.dualRange(6, 20), [-1462463376025190, 1462463376025190]);
  for (const [base, form] of KINDS) {
    for (let n = 1; n <= 12; n++) {
      const [low, high] = B.digitRange(base, form).map(BigInt), s = (BigInt(base) ** BigInt(n) - 1n) / BigInt(base - 1);
      deepEqual(B.range(base, n, form).map(BigInt), [low * s, high * s]);
    }
  }
  throws(() => B.range(3, 35), RangeError); // 25015772549499853 は安全な整数の外
  throws(() => B.range(7, 40), RangeError);
  throws(() => B.range(3, 1e12), RangeError); // 幅のぶんだけ回らずに止まる
  throws(() => B.dualRange(4, 28), RangeError);
  throws(() => B.dualRange(3, 2), RangeError);
});

test('divide stays exact where the product leaves the safe integers', () => {
  const d = (x, y) => { const r = B.divide(B.word(3, 35, x), B.word(3, 35, y)); return [int(r.quotient), int(r.remainder)]; };
  deepEqual(d(9007199254740981, 3002399751580331), [3, -12]); // 3 × 3002399751580331 は安全な整数の外
  const big = [MAX, MAX - 10, 9007199254740981, 4503599627370497, 4503599627370496, 3002399751580331, 3002399751580330, 6004799503160661, 2, 3, 7];
  for (const x of big) for (const y of big) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    deepEqual(d(sx * x, sy * y).map(BigInt), exactNearest(sx * x, sy * y), `${sx * x} / ${sy * y}`);
  }
  deepEqual(B.dualDivide(B.dual(4, 27, 6004799503160661), B.dual(4, 27, -4003199668773775)).quotient, B.dual(4, 27, -1));
});

test('sparse arrays: a hole is a lost column, and never a digit', () => {
  const a = B.word(3, 1, 1), p = B.word(3, 1, 0);
  deepEqual(B.recover([a, , a], p), [a, a, a]);
  deepEqual(B.recover([a, , a], p), B.recover([a, undefined, a], p));
  throws(() => B.parity([a, , a]), RangeError);
  throws(() => B.checkParity([a, , a], p), RangeError);
  throws(() => B.fromDigits(3, Array(1)), RangeError);
  throws(() => B.fromDigits(3, [1, , 0]), RangeError);
  throws(() => B.fromUnsigned(3, Array(2)), RangeError);
  throws(() => B.toInteger({ base: 3, form: BALANCED, digits: Array(1) }), RangeError);
  for (const digit of [true, '1', null, 0.5, Number.MIN_VALUE, -Number.MIN_VALUE, NaN, [1]]) {
    throws(() => B.fromDigits(3, [digit]), RangeError);
    throws(() => B.fromUnsigned(3, [digit]), RangeError);
  }
  equal(Object.is(B.fromDigits(3, [-0]).digits[0], 0), true);
  equal(Object.is(B.toUnsigned(B.fromUnsigned(3, [-0]))[0], 0), true);
});

test('parity and recovery reject an array-like value in place of a column array', () => {
  const p = B.word(3, 1, 0), columns = { length: 0 };
  throws(() => B.parity(columns), RangeError);
  throws(() => B.parityQ(columns), RangeError);
  throws(() => B.checkParity(columns, p), RangeError);
  throws(() => B.recover(columns, p), RangeError);
});

test('checkParity and recover check what Q needs on every path', () => {
  const l = v => B.word(4, 1, v, LEFT), t = v => B.word(3, 1, v);
  // P だけで足りる経路でも、Q を渡したら基数と列の数を確かめる
  throws(() => B.checkParity([l(1), l(1)], l(0), l(0)), RangeError);
  throws(() => B.checkParity([t(1), t(1), t(1)], t(1), t(0)), RangeError);
  equal(B.checkParity([t(1)], t(0), t(1)), false);
  throws(() => B.recover([null, l(1)], l(0), l(0)), RangeError);
  throws(() => B.recover([l(1), l(1)], l(0), l(0)), RangeError);
  throws(() => B.recover([null, t(1), t(1)], t(0), t(0)), RangeError); // 3 進の Q は 2 列まで
  deepEqual(B.recover([null, l(1)], l(0)), [l(-1), l(1)]);            // Q を渡さなければ、4 進も P で埋まる
  deepEqual(B.recover([null, t(1), t(1)], t(0)), [t(1), t(1), t(1)]);
});

test('wide words work digit by digit, beyond the safe integers', () => {
  const a = B.fromDigits(7, Array(40).fill(3)), one = B.fromDigits(7, [1, ...Array(39).fill(0)]);
  const r = B.add(a, one); // 最大の数に 1 を足すと、最小の数へ一周する
  deepEqual([r.word.digits, r.carry], [Array(40).fill(-3), 1]);
  const { low, high } = B.multiply(a, a);
  deepEqual(B.add(low, B.shift(a, 0)).carry, 0);
  equal(B.sign(high), 1);
  equal(B.compare(a, one), 1);
});
