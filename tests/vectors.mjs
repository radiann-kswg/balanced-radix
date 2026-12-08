// tests/vectors.txt を書き出す: node tests/vectors.mjs
// js/balanced-radix.js の結果を 1 行 1 件（「演算 基数 形 引数… = 結果」）で並べる。
// tests/Test-BalancedRadix.ps1 が、同じ行を C# の実装で確かめる。
// 語は ASCII の書き方（負の桁は前に ~）。形は B（平衡）・L（左寄せ）・R（右寄せ）。例外になる件は結果が !。
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as R from '../js/balanced-radix.js';

const FILE = fileURLToPath(new URL('vectors.txt', import.meta.url));
const KINDS = [[3, 'B'], [5, 'B'], [7, 'B'], [4, 'L'], [4, 'R'], [6, 'L'], [6, 'R']];
const FORM = { B: R.BALANCED, L: R.LEFT, R: R.RIGHT };
const A = w => R.format(w, true);
const D = d => R.formatDual(d, true);
const tried = fn => { try { return fn(); } catch { return '!'; } };

export function lines() {
  // 乱数は種を固定する（書き出すたびに同じ行になる）
  let seed = 20261207;
  const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  const out = [];
  const put = (left, right) => out.push(`${left} = ${right}`);

  for (const [base, f] of KINDS) {
    const form = FORM[f], [low, high] = R.digitRange(base, form), k = `${base} ${f}`;
    const forms = base % 2 ? ['B'] : ['L', 'R'];
    for (const width of [1, 4, 12]) {
      const random = () => R.fromDigits(base, Array.from({ length: width }, () => low + rnd(base)), form);
      const edge = d => R.fromDigits(base, Array(width).fill(d), form);
      const pairs = [
        [edge(low), edge(low)], [edge(high), edge(high)], [edge(low), edge(high)], [edge(0), random()], [random(), edge(0)],
        ...Array.from({ length: 5 }, () => [random(), random()]),
      ];
      for (const [a, b] of pairs) {
        const x = A(a), y = A(b), v = R.toInteger(a);
        put(`int ${k} ${x}`, v);
        put(`word ${k} ${width} ${v}`, x);
        put(`fmt ${k} ${x}`, R.format(a));
        put(`uns ${k} ${x}`, R.toUnsigned(a).reverse().join(''));
        for (const c of [-1, 0, 1]) {
          const s = R.add(a, b, c), d = R.subtract(a, b, c);
          put(`add ${k} ${x} ${y} ${c}`, `${A(s.word)} ${s.carry}`);
          put(`sub ${k} ${x} ${y} ${c}`, `${A(d.word)} ${d.carry}`);
        }
        put(`neg ${k} ${x}`, A(R.negate(a)));
        for (const g of forms) {
          const t = R.toForm(a, FORM[g]);
          put(`form ${k} ${x} ${g}`, `${A(t.word)} ${t.carry}`);
        }
        put(`cmp ${k} ${x} ${y}`, R.compare(a, b));
        put(`sign ${k} ${x}`, R.sign(a));
        for (const places of [-2, -1, 1, 2]) put(`shift ${k} ${x} ${places}`, A(R.shift(a, places)));
        put(`div ${k} ${x} ${y}`, tried(() => { const q = R.divide(a, b); return `${A(q.quotient)} ${A(q.remainder)}`; }));
        if (f !== 'B') continue;
        const m = R.multiply(a, b);
        put(`mul ${k} ${x} ${y}`, `${A(m.low)} ${A(m.high)}`);
        for (const places of [0, 1, 3]) put(`round ${k} ${x} ${places}`, A(R.round(a, places)));
        put(`and ${k} ${x} ${y}`, A(R.and(a, b)));
        put(`or ${k} ${x} ${y}`, A(R.or(a, b)));
        put(`not ${k} ${x}`, A(R.not(a)));
      }
    }
  }

  // 2 信号（4・6）
  for (const base of [4, 6]) {
    for (const width of [1, 4, 12]) {
      const [min, max] = R.dualRange(base, width);
      const random = () => R.dual(base, width, min + rnd(max - min + 1));
      // 左右を別々に選ぶと、2 本が食い違う語になる
      const loose = () => Object.freeze({
        left: R.fromDigits(base, Array.from({ length: width }, () => rnd(base) - base / 2), R.LEFT),
        right: R.fromDigits(base, Array.from({ length: width }, () => rnd(base) - base / 2 + 1), R.RIGHT),
      });
      const pairs = [
        [R.dual(base, width, min), R.dual(base, width, min)], [R.dual(base, width, max), R.dual(base, width, max)],
        [R.dual(base, width, max), R.dual(base, width, min)], [random(), R.dual(base, width, 0)],
        ...Array.from({ length: 5 }, () => [random(), random()]), [loose(), random()], [loose(), loose()],
      ];
      for (const [a, b] of pairs) {
        const x = D(a), y = D(b), ok = R.dualCheck(a);
        put(`dcheck ${base} ${x}`, ok ? 1 : 0);
        put(`dint ${base} ${x}`, tried(() => R.dualToInteger(a)));
        if (ok) put(`dual ${base} ${width} ${R.dualToInteger(a)}`, x);
        put(`dneg ${base} ${x}`, D(R.dualNegate(a)));
        for (const [cl, cr] of [[0, 0], [1, 1], [-1, -1], [1, -1]]) {
          const s = R.dualAdd(a, b, { left: cl, right: cr }), d = R.dualSubtract(a, b, { left: cl, right: cr });
          put(`dadd ${base} ${x} ${y} ${cl} ${cr}`, `${D(s.word)} ${s.carry.left} ${s.carry.right}`);
          put(`dsub ${base} ${x} ${y} ${cl} ${cr}`, `${D(d.word)} ${d.carry.left} ${d.carry.right}`);
        }
        put(`dcmp ${base} ${x} ${y}`, tried(() => R.dualCompare(a, b)));
        put(`ddiv ${base} ${x} ${y}`, tried(() => { const q = R.dualDivide(a, b); return `${D(q.quotient)} ${D(q.remainder)}`; }));
      }
    }
  }

  // RAID 風のデータ保守。列は , で区切り、失われた列と、渡さない P・Q は -
  const C = columns => columns.map(c => (c ? A(c) : '-')).join(',');
  for (const [base, f] of KINDS) {
    const form = FORM[f], [low] = R.digitRange(base, form), k = `${base} ${f}`;
    for (const n of [2, 3, 4, 6]) {
      const columns = Array.from({ length: n }, () => R.fromDigits(base, Array.from({ length: 3 }, () => low + rnd(base)), form));
      const hasQ = f === 'B' && n < base, p = R.parity(columns), q = hasQ ? R.parityQ(columns) : null;
      const without = (...lost) => columns.map((c, i) => (lost.includes(i) ? null : c));
      const bad = columns.map((c, i) => (i ? c : R.add(c, R.word(base, 3, 1, form)).word));
      put(`par ${k} ${C(columns)}`, A(p));
      put(`parq ${k} ${C(columns)}`, q ? A(q) : '!');
      put(`chk ${k} ${C(columns)} ${A(p)} ${q ? A(q) : '-'}`, 1);
      put(`chk ${k} ${C(bad)} ${A(p)} ${q ? A(q) : '-'}`, 0);
      for (let i = 0; i < n; i++) {
        put(`rec ${k} ${C(without(i))} ${A(p)} -`, C(R.recover(without(i), p)));
        if (!q) continue;
        put(`rec ${k} ${C(without(i))} - ${A(q)}`, C(R.recover(without(i), null, q)));
        for (let j = i + 1; j < n; j++) put(`rec ${k} ${C(without(i, j))} ${A(p)} ${A(q)}`, C(R.recover(without(i, j), p, q)));
      }
      put(`rec ${k} ${C(without(0, 1))} ${A(p)} -`, '!');
    }
  }
  for (let stripe = 0; stripe < 7; stripe++) put(`pidx ${stripe} 3`, R.parityIndex(stripe, 3));

  // 安全な整数の端。JavaScript の結果は tests/balanced-radix.test.js が BigInt と照合している
  const MAX = Number.MAX_SAFE_INTEGER;
  for (const [base, f] of KINDS) {
    for (const v of [MAX, MAX - 1, 1 - MAX, 0 - MAX]) {
      const w = R.word(base, 40, v, FORM[f]);
      put(`word ${base} ${f} 40 ${v}`, A(w));
      put(`int ${base} ${f} ${A(w)}`, R.toInteger(w));
    }
  }
  // 商を丸めたあとの積が安全な整数を超える除算
  for (const [x, y] of [[9007199254740981, 3002399751580331], [-MAX, 6004799503160661], [MAX, -4503599627370497]]) {
    const a = R.word(3, 35, x), b = R.word(3, 35, y), q = R.divide(a, b);
    put(`div 3 B ${A(a)} ${A(b)}`, `${A(q.quotient)} ${A(q.remainder)}`);
  }
  // Q を渡したら、P だけで足りる経路でも Q の前提（3・5・7 進、列は base−1 本まで）を確かめる
  const l = v => R.word(4, 1, v, R.LEFT), t = v => R.word(3, 1, v);
  put(`rec 4 L ${C([null, l(1)])} ${A(l(0))} ${A(l(0))}`, tried(() => C(R.recover([null, l(1)], l(0), l(0)))));
  put(`rec 3 B ${C([null, t(1), t(1)])} ${A(t(0))} ${A(t(0))}`, tried(() => C(R.recover([null, t(1), t(1)], t(0), t(0)))));
  return out;
}

if (process.argv[1] === FILE.replace(/\.txt$/, '.mjs')) {
  const all = lines();
  writeFileSync(FILE, all.join('\n') + '\n');
  console.log(`${all.length} lines -> tests/vectors.txt`);
}
