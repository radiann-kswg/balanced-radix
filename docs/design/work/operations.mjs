// docs/OPERATIONS.md を、js/balanced-radix.js の実行結果から組み立てる（表のマスを手で写さないため）。
// 使い方: node docs/design/work/operations.mjs
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import * as R from '../../../js/balanced-radix.js';

const KINDS = [[3, R.BALANCED], [5, R.BALANCED], [7, R.BALANCED], [4, R.LEFT], [4, R.RIGHT], [6, R.LEFT], [6, R.RIGHT]];
const ODD = KINDS.filter(([, form]) => form === R.BALANCED);
const FORM = { [R.BALANCED]: '平衡', [R.LEFT]: '左寄せ', [R.RIGHT]: '右寄せ' };
const kind = (base, form) => `${base} 進${form === R.BALANCED ? '' : `・${FORM[form]}`}`;
const num = n => String(n).replace('-', '−');
const span = (low, high) => Array.from({ length: high - low + 1 }, (_, i) => low + i);
const digits = (base, form) => span(...R.digitRange(base, form));
const one = (base, form, d) => R.fromDigits(base, [d], form);
const F = w => R.format(w);
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- |').join('')}`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const each = (kinds, fn) => kinds.map(([base, form]) => fn(base, form)).join('\n\n');
// 2 入力の 1 桁の表。行が a、列が b
const grid = (base, form, title, cell) => table(
  [title, ...digits(base, form).map(b => F(one(base, form, b)))],
  digits(base, form).map(a => [`**${F(one(base, form, a))}**`, ...digits(base, form).map(b => cell(one(base, form, a), one(base, form, b)))]));
// 桁上げと桁を 2 桁の数として書く（桁上げが 0 なら 1 桁）
const carried = r => (r.carry ? F(one(r.word.base, r.word.form, r.carry)) : '') + F(r.word);

// ---- 基数と桁 ----
const digitTable = table(['基数', '形', '桁', '1 桁', '2 桁', '3 桁', '5 桁', '符号なしの桁 u'], KINDS.map(([base, form]) => {
  const [low, high] = R.digitRange(base, form);
  return [base, FORM[form], `${num(low)}〜${num(high)}`, ...[1, 2, 3, 5].map(n => R.range(base, n, form).map(num).join('〜')), `d ${low < 0 ? '+' : '−'} ${Math.abs(low)}`];
}));
const dualRangeTable = table(['基数', '1 桁', '2 桁', '3 桁', '5 桁'], [4, 6].map(base => [base, ...[1, 2, 3, 5].map(n => `±${R.dualRange(base, n)[1]}`)]));

// ---- 表記 ----
const notation = table(
  ['数', '3 進（3 桁）', '5 進（2 桁）', '7 進（2 桁）', '4 進（3 桁）', '6 進（2 桁）'],
  span(-10, 10).map(n => [num(n), F(R.word(3, 3, n)), F(R.word(5, 2, n)), F(R.word(7, 2, n)), R.formatDual(R.dual(4, 3, n)), R.formatDual(R.dual(6, 2, n))]));

// ---- 加算 ----
const addTables = each(KINDS, (base, form) => `**${kind(base, form)}**\n\n${grid(base, form, 'a + b', (a, b) => carried(R.add(a, b)))}`);
// 桁上げの入力を含めても、桁上げの出力は −1・0・+1 に収まる
for (const [base, form] of KINDS) {
  for (const a of digits(base, form)) for (const b of digits(base, form)) for (const c of [-1, 0, 1]) {
    assert.ok(Math.abs(R.add(one(base, form, a), one(base, form, b), c).carry) <= 1);
    assert.ok(Math.abs(R.subtract(one(base, form, a), one(base, form, b), c).carry) <= 1);
  }
}
const wrap = (() => {
  const a = R.word(3, 5, 100), b = R.word(3, 5, 50), s = R.add(a, b), [min, max] = R.range(3, 5);
  assert.equal(R.toInteger(s.word) + s.carry * 3 ** 5, 150);
  return `平衡 3 進 5 桁の語の範囲は ${num(min)}〜${max} です。100（\`${F(a)}\`）に 50（\`${F(b)}\`）を足すと 150 で、範囲を超えます。結果の語は \`${F(s.word)}\`（${num(R.toInteger(s.word))}）、桁上げは ${num(s.carry)} です。語の値に 桁上げ×3⁵ を足すと、${num(R.toInteger(s.word))} + 243 = 150 に戻ります。`;
})();

// ---- 符号反転・比較・シフト・丸め ----
const negateExample = (() => {
  const a = R.word(5, 3, 38), l = R.word(4, 3, 7, R.LEFT), n = R.negate(l);
  assert.equal(n.form, R.RIGHT);
  return `- 平衡 5 進の 38 は \`${F(a)}\`、−38 は \`${F(R.negate(a))}\` です。\n- 4 進・左寄せの 7 は \`${F(l)}\` です。桁を反転した \`${F(n)}\` は、右寄せの語として −7 を表します。`;
})();
const shiftExample = (() => {
  const a = R.word(3, 5, 17);
  return table(['式', '語', '数'], [['`a`', F(a), 17], ...[1, 2, -1, -2].map(k => [`\`shift(a, ${k})\``, F(R.shift(a, k)), num(R.toInteger(R.shift(a, k)))])]);
})();
// 平衡では、下の桁を切ると最近接の倍数になる
for (const [base] of ODD) {
  for (const n of span(...R.range(base, 3))) for (const k of [1, 2]) {
    assert.ok(Math.abs(n - R.toInteger(R.round(R.word(base, 3, n), k))) <= (base ** k - 1) / 2);
  }
}
const roundExample = table(['数', '語（5 進 3 桁）', '`round(a, 1)`', '数', '`round(a, 2)`', '数'], [38, 37, 13, 12, -12, -13, -38].map(n => {
  const a = R.word(5, 3, n), r1 = R.round(a, 1), r2 = R.round(a, 2);
  return [num(n), F(a), F(r1), num(R.toInteger(r1)), F(r2), num(R.toInteger(r2))];
}));

// ---- 乗算 ----
const multiplyTables = each(ODD, (base, form) => `**${kind(base, form)}**\n\n${grid(base, form, 'a × b', (a, b) => {
  const p = R.multiply(a, b);
  return (R.sign(p.high) ? F(p.high) : '') + F(p.low);
})}`);
const multiplyExample = (() => {
  const a = R.word(3, 5, 100), b = R.word(3, 5, 50), p = R.multiply(a, b);
  assert.equal(R.toInteger(p.high) * 3 ** 5 + R.toInteger(p.low), 5000);
  return `平衡 3 進 5 桁で 100 × 50 = 5000 は、上の語が \`${F(p.high)}\`（${num(R.toInteger(p.high))}）、下の語が \`${F(p.low)}\`（${num(R.toInteger(p.low))}）です。${num(R.toInteger(p.high))} × 243 + ${R.toInteger(p.low) < 0 ? `(${num(R.toInteger(p.low))})` : R.toInteger(p.low)} = 5000。`;
})();

// ---- 1 桁の論理 ----
const logicTables = each(ODD, (base, form) => [
  `**${kind(base, form)}**`,
  grid(base, form, '`and(a, b)`', (a, b) => F(R.and(a, b))),
  grid(base, form, '`or(a, b)`', (a, b) => F(R.or(a, b))),
  table(['a', ...digits(base, form).map(d => F(one(base, form, d)))], [['`not(a)`', ...digits(base, form).map(d => F(R.not(one(base, form, d))))]]),
].join('\n\n'));

// ---- 除算 ----
const divideTable = table(['a', ...[2, 3, 4, 5, -2].map(b => `÷ ${num(b)}`)], span(-7, 7).map(a => [`**${num(a)}**`, ...[2, 3, 4, 5, -2].map(b => {
  const q = R.divide(R.word(3, 4, a), R.word(3, 4, b)), [x, r] = [R.toInteger(q.quotient), R.toInteger(q.remainder)];
  assert.ok(x * b + r === a && 2 * Math.abs(r) <= Math.abs(b));
  return `${num(x)} 余り ${num(r)}`;
})]));

// ---- 2 信号 ----
const dualFacts = (() => {
  const [min, max] = R.dualRange(4, 3), values = span(min, max), same = values.filter(n => R.format(R.dual(4, 3, n).left) === R.format(R.dual(4, 3, n).right));
  const hit = (d, side, i, delta) => {
    const moved = [...d[side].digits];
    moved[i] += delta;
    const [low, high] = R.digitRange(4, d[side].form);
    return moved[i] < low || moved[i] > high ? null : { ...d, [side]: R.fromDigits(4, moved, d[side].form) };
  };
  let single = 0, singleFound = 0, both = 0, bothFound = 0;
  for (const n of values) {
    const d = R.dual(4, 3, n);
    for (let i = 0; i < 3; i++) {
      for (const side of ['left', 'right']) for (const delta of [-3, -2, -1, 1, 2, 3]) {
        const bad = hit(d, side, i, delta);
        if (bad) { single++; singleFound += !R.dualCheck(bad); }
      }
      for (const delta of [-1, 1]) {
        const half = hit(d, 'left', i, delta), bad = half && hit(half, 'right', i, delta);
        if (bad) { both++; bothFound += !R.dualCheck(bad); }
      }
    }
    assert.deepEqual(R.negate(d.left), R.dual(4, 3, -n).right);
  }
  assert.equal(singleFound, single);
  assert.equal(bothFound, 0);
  return `基数 4・3 桁で総当たりした結果です。

- 2 本の信号の両方で表せる数は ${num(min)}〜${max} の ${values.length} 個です。そのうち ${same.length} 個は、2 本の桁の並びが同じになります（どの桁も −1・0・1 で書ける数）。
- 片方の信号の 1 桁だけを別の桁に変えた誤りは ${single} 通りあり、\`dualCheck\` は ${singleFound} 通りすべてを見つけます。
- 両方の信号の同じ桁が同じ向きに 1 だけずれた誤りは ${both} 通りあり、\`dualCheck\` は 1 つも見つけられません（2 本が同じ数だけずれるため）。
- どの数 N でも、右寄せの −N は、左寄せの N の桁ごとの反転です。`;
})();
const dualAddExample = (() => {
  const a = R.dual(4, 3, 17), s = R.dualAdd(a, a), t = R.dualAdd(a, R.dual(4, 3, 3));
  assert.ok(!R.dualCheck(s.word) && R.dualCheck(t.word));
  return table(['式', '左寄せ', '桁上げ', '右寄せ', '桁上げ', '照合'], [
    ['17 + 3', F(t.word.left), num(t.carry.left), F(t.word.right), num(t.carry.right), '合う（20）'],
    ['17 + 17', F(s.word.left), num(s.carry.left), F(s.word.right), num(s.carry.right), `合わない（左 ${num(R.toInteger(s.word.left))}、右 ${num(R.toInteger(s.word.right))}）`],
  ]);
})();
const offsetTable = table(['基数', '信号', '桁 d', '符号なしの桁 u', 'n 桁の語を普通の b 進として読んだ数'], [4, 6].flatMap(base => [R.LEFT, R.RIGHT].map(form => {
  const [low] = R.digitRange(base, form);
  // 3 桁で確かめる: 符号なしの桁を普通の b 進として読むと、N − low × S
  for (const n of span(...R.range(base, 3, form))) {
    assert.equal(R.toUnsigned(R.word(base, 3, n, form)).reduceRight((v, u) => v * base + u, 0), n - low * (base ** 3 - 1) / (base - 1));
  }
  return [base, FORM[form], digits(base, form).map(num).join(' '), `d + ${-low}`, `N + ${-low}S`];
})));

// ---- 符号なしの桁 ----
const unsignedTable = table(['基数', '形', '桁 d → 符号なしの桁 u'], KINDS.map(([base, form]) =>
  [base, FORM[form], digits(base, form).map(d => `${F(one(base, form, d))}→${R.toUnsigned(one(base, form, d))[0]}`).join('　')]));

// ---- RAID 風 ----
const raid = (() => {
  const columns = [38, -17, 5, 60].map(n => R.word(5, 3, n)), p = R.parity(columns), q = R.parityQ(columns);
  const lost = [columns[0], null, columns[2], null], back = R.recover(lost, p, q);
  assert.deepEqual(back, columns);
  assert.deepEqual(R.recover([columns[0], null, columns[2], columns[3]], p), columns);
  const stripes = table(['段', ...span(0, 3).map(c => `列 ${c}`)], span(0, 4).map(s => [s, ...span(0, 3).map(c => (R.parityIndex(s, 4) === c ? '**P**' : 'データ'))]));
  return { example: table(['列', '数', '語（5 進 3 桁）'], [
    ...columns.map((c, k) => [`列 ${k}`, num(R.toInteger(c)), F(c)]),
    ['P', '', F(p)], ['Q', '', F(q)],
    ['列 1（復元）', num(R.toInteger(back[1])), F(back[1])], ['列 3（復元）', num(R.toInteger(back[3])), F(back[3])],
  ]), stripes };
})();

const text = `# 演算の仕様

balanced-radix が持つすべての演算の仕様と表です。JavaScript（\`js/balanced-radix.js\`）・Python（\`python/balanced_radix.py\`）・C#（\`unity/Runtime/BalancedRadix.cs\`）は、共通の入力範囲でこの仕様と同じ結果を返します。

- 主役は、固定幅の語（桁数の決まった数）の算術です。1 桁の論理と RAID 風のデータ保守は副です。
- このファイルの表が正本です。表のマスと例の数は \`js/balanced-radix.js\` の実行結果から生成しています（\`node docs/design/work/operations.mjs\`）。
- 桁は上線つきの数字で書きます。\`1̅\` は −1、\`2̅\` は −2 です。2 入力の表は、行が a（左）、列が b（右）です。
- 要件は [REQUIREMENTS.md](REQUIREMENTS.md) にあります。

## 基数と桁

基数は 3〜7 です。ほかの基数はエラーになります。

${digitTable}

- 「n 桁」の列は、その桁数の語で表せる数の範囲です。平衡は ±(bⁿ−1)/2 です。
- 奇数の基数（3・5・7）は、0 を真ん中にした桁の集合が取れます。これが平衡 n 進です。
- 偶数の基数（4・6）は、桁の集合が 0 の左右で同じ個数になりません。負の側が 1 つ多い「左寄せ」と、正の側が 1 つ多い「右寄せ」の 2 通りを持ちます。
- 符号なしの桁 u は 0〜b−1 です。兄弟パッケージへ渡すときに使います（「符号なしの桁と兄弟パッケージ」の節）。

偶数の基数では、同じ数を左寄せと右寄せの 2 本の信号で持ちます（2 信号の語）。両方で表せる範囲は ±(b/2−1)(bⁿ−1)/(b−1) です。

${dualRangeTable}

## 語と表記

- 語は、基数・形・桁の並びの 3 つで決まります。桁数（幅）は作るときに決め、演算で変わりません。
- 桁は下から数えます。JavaScript の \`digits[0]\`、C# の \`word[0]\` がいちばん下の桁（b⁰ の桁）です。文字にするときだけ、上の桁から書きます。
- 出力の正式な形は、負の桁に上線（結合文字 U+0305）を付けた数字です。ASCII では、負の桁の前に \`~\` を付けます（5 進の \`1~2\` は 1×5−2=3）。
- 入力は、上線つきでも \`~\` つきでも読めます。3 進は Libra と同じ \`#\`（−1）も読めます。
- 2 信号は \`L:\` と \`R:\` を付けて、左寄せ・右寄せの順に並べます。

${notation}

## 一覧

| まとまり | JavaScript | C#（\`BalancedRadix\` の静的メソッド） | 基数 | 内容 |
| --- | --- | --- | --- | --- |
| 語 | \`digitRange(base, form)\` | \`DigitRange\` | 3〜7 | 桁の範囲 [下限, 上限] |
| 語 | \`range(base, width, form)\` | \`Range\` | 3〜7 | 語で表せる数の範囲 [最小, 最大] |
| 語 | \`word(base, width, value, form)\` | \`Word\` | 3〜7 | 整数から語を作る。範囲の外はエラー |
| 語 | \`toInteger(w)\` | \`ToInteger\` | 3〜7 | 語を整数にする |
| 語 | \`fromDigits(base, digits, form)\` | \`FromDigits\`・\`ToDigits\` | 3〜7 | 桁の配列（下の桁から）との変換 |
| 語 | \`format(w, ascii)\`・\`parse(base, text, form)\` | \`Format\`・\`Parse\`・\`ToString\` | 3〜7 | 文字との変換 |
| 符号なしの桁 | \`toUnsigned(w)\`・\`fromUnsigned(base, unsigned, form)\` | \`ToUnsigned\`・\`FromUnsigned\` | 3〜7 | 桁を 0〜b−1 に直す・戻す |
| 符号なしの桁 | \`digitwise(fn, a, …)\` | \`Digitwise\` | 3〜7 | 符号なしの桁ごとに関数を当てる |
| 算術 | \`add(a, b, carry)\`・\`subtract(a, b, carry)\` | \`Add\`・\`Subtract\` | 3〜7 | 加算・減算。語と桁上げを返す |
| 算術 | \`negate(w)\` | \`Negate\` | 3〜7 | 符号反転（桁ごと）。左寄せと右寄せは入れ替わる |
| 算術 | \`toForm(w, form)\` | \`ToForm\` | 4・6 | 同じ数を、もう一方の形の桁で書き直す |
| 算術 | \`compare(a, b)\`・\`sign(w)\` | \`Compare\`・\`Sign\` | 3〜7 | 比較と符号。−1・0・+1 |
| 算術 | \`shift(w, places)\` | \`Shift\` | 3〜7 | 桁を上へ（負なら下へ）ずらす |
| 算術 | \`multiply(a, b)\` | \`Multiply\` | 3・5・7 | 乗算。下の語と上の語を返す |
| 算術 | \`round(w, places)\` | \`Round\` | 3・5・7 | 下の桁を 0 にする（最近接の丸め） |
| 1 桁の論理 | \`and(a, b)\`・\`or(a, b)\`・\`not(w)\` | \`And\`・\`Or\`・\`Not\` | 3・5・7 | 桁ごとの小さい方・大きい方・反転 |
| 除算 | \`divide(a, b)\` | \`Divide\` | 3〜7 | 商と、最近接の余り |
| 2 信号 | \`dual(base, width, value)\`・\`dualRange(base, width)\` | \`Dual\`・\`DualRange\` | 4・6 | 2 信号の語を作る・両方で表せる範囲 |
| 2 信号 | \`dualCheck(d)\`・\`dualToInteger(d)\` | \`DualCheck\`・\`DualToInteger\` | 4・6 | 照合（2 本が同じ数か）・整数にする |
| 2 信号 | \`dualNegate(d)\` | \`DualNegate\` | 4・6 | 符号反転（入れ替えて桁を反転） |
| 2 信号 | \`dualAdd(a, b, carry)\`・\`dualSubtract(a, b, carry)\` | \`DualAdd\`・\`DualSubtract\` | 4・6 | 信号ごとの加算・減算 |
| 2 信号 | \`dualCompare(a, b)\`・\`dualDivide(a, b)\` | \`DualCompare\`・\`DualDivide\` | 4・6 | 比較・除算 |
| 2 信号 | \`formatDual(d, ascii)\`・\`parseDual(base, text)\` | \`FormatDual\`・\`ParseDual\` | 4・6 | 文字との変換（\`L:… R:…\`） |
| RAID 風 | \`parity(columns)\` | \`Parity\` | 3〜7 | P: 桁ごとの和を基数で割った余り |
| RAID 風 | \`parityQ(columns)\` | \`ParityQ\` | 3・5・7 | Q: 列 k に係数 k+1 を掛けた和の余り |
| RAID 風 | \`checkParity(columns, p, q)\` | \`CheckParity\` | 3〜7 | 照合 |
| RAID 風 | \`recover(columns, p, q)\` | \`Recover\` | 3〜7 | 失われた列を埋める（P で 1 列、P と Q で 2 列） |
| RAID 風 | \`parityIndex(stripe, columns)\` | \`ParityIndex\` | — | RAID 5 風のパリティ列の番号 |

- JavaScript の \`form\` は \`BALANCED\`・\`LEFT\`・\`RIGHT\`、C# は \`DigitForm.Balanced\`・\`Left\`・\`Right\` です。3・5・7 進では省けます。
- C# では、語を受け取るメソッドは拡張メソッドとしても書けます（\`a.Add(b)\`）。
- エラーは、JavaScript では \`RangeError\` です。C# では、範囲や形の誤りが \`ArgumentException\`（\`ArgumentOutOfRangeException\` を含む）、読めない文字が \`FormatException\`、0 での割り算が \`DivideByZeroException\`、\`long\` に入らない数が \`OverflowException\` です。
- 整数との変換（\`toInteger\`）と範囲（\`range\`・\`dualRange\`）は、JavaScript では安全な整数（±(2⁵³−1)）、C# では \`long\` の端まで正確です。その外は丸めずに、JavaScript は \`RangeError\`、C# は \`OverflowException\` にします。

## 加算と減算

\`add(a, b, carry)\` は a + b + carry を、\`subtract(a, b, carry)\` は a − b + carry を計算します。

- 桁上げの入力 \`carry\` は −1・0・+1 のどれかです（省くと 0）。
- 結果は、語 \`word\`、桁上げの出力 \`carry\`（−1・0・+1）、あふれの印 \`overflow\` の 3 つです。
- 結果が語の範囲を超えたときは、bⁿ だけ一周した語を返し、超えた向きを \`carry\` で返します。\`overflow\` は \`carry\` が 0 でないことと同じです。
- どの基数と形でも、\`語の値 + carry × bⁿ\` が正しい答えになります。2 語をつなぐときは、下の語の \`carry\` を上の語の加算に渡します。
- 減算の桁上げは「借り」ではなく、加算と同じ向きです。下の語の \`subtract\` が返した \`carry\` を、そのまま上の語の \`subtract\` に渡します。

${wrap}

### 1 桁の加算表

2 つの桁の和を、桁上げと桁の 2 桁で書いた表です（桁上げが 0 のときは 1 桁）。桁上げの入力（−1・0・+1）を加えても、桁上げの出力は −1・0・+1 に収まります。

${addTables}

## 符号反転

\`negate(w)\` は、すべての桁の符号を変えます。補数は使いません。

- 平衡（3・5・7）では、結果も同じ形の語です。語の範囲が正負で同じなので、あふれません。
- 左寄せの語を反転すると、桁の集合が右寄せのものになります。そこで結果は右寄せの語になります（右寄せは左寄せになります）。
- 同じ形のまま符号を変えたいときは、\`toForm\` で書き直します。左寄せのいちばん小さい数のように、もう一方の形に入らない数では桁上げが出ます。

${negateExample}

## 比較と符号

- \`compare(a, b)\` は、上の桁から順に比べて、a < b なら −1、等しければ 0、a > b なら +1 を返します。
- \`sign(w)\` は、0 でないいちばん上の桁の符号です。符号のための桁はありません。
- どの形でも、上の桁から比べた結果は数の大小と同じです（下の桁の違いをすべて合わせても、上の桁の 1 つぶんに届かないため）。

## シフト

\`shift(w, places)\` は、桁を \`places\` 桁ぶん上へ（負なら下へ）ずらします。空いた桁は 0 で、語からはみ出した桁は捨てます。上へ 1 桁ずらすと b 倍、下へ 1 桁ずらすと b で割って丸めた数になります（平衡のとき）。

例は平衡 3 進 5 桁の 17 です。

${shiftExample}

## 丸め（3・5・7）

\`round(w, places)\` は、下の \`places\` 桁を 0 にします。平衡では、これだけで b^places の倍数へのいちばん近い丸めになります（Setun の設計者が利点に挙げた性質）。切り捨てた部分が ±(b^places−1)/2 に収まるからです。左寄せと右寄せでは成り立たないので、\`round\` は 3・5・7 進だけにあります。

${roundExample}

## 乗算（3・5・7）

\`multiply(a, b)\` は、積を 2 語ぶんで返します。a × b = high × bⁿ + low です。積が 1 語に収まるとき、\`high\` は 0 です。

${multiplyExample}

### 1 桁の乗算表

2 つの桁の積を、上の桁と下の桁の 2 桁で書いた表です（上の桁が 0 のときは 1 桁）。

${multiplyTables}

## 1 桁の論理（3・5・7）

\`and\` は桁ごとの小さい方、\`or\` は桁ごとの大きい方、\`not\` は桁ごとの符号反転です（\`not\` は \`negate\` と同じ結果）。Libra の AND・OR・NOT と同じ決まりです。語どうしで使うと、すべての桁に同時に当たります。

4・6 進の論理は持ちません。符号なしの桁に直して、兄弟パッケージに渡します。

${logicTables}

## 除算

\`divide(a, b)\` は、語を整数に直して割り、商 \`quotient\` と余り \`remainder\` を同じ形の語で返します。桁ごとに商を決める除算回路の再現ではありません。

- 余りは最近接です。|余り| ≤ |除数|/2 になるように商を選びます。a = 商 × b + 余り です。
- ちょうど半分のとき（除数が偶数で、余りが ±|除数|/2）は、**商を 0 に近い方**にします。このとき、余りの符号は割られる数と同じです。
- この決まりは、a と b の符号を変えても崩れません。(−a) ÷ b の商と余りは、a ÷ b の商と余りの符号を変えたものです。
- 0 で割るとエラーです。左寄せ・右寄せの語では、範囲の端の数どうしの商が語に入らないことがあり、そのときもエラーです（4 進・左寄せ 1 桁の −2 ÷ −1 など）。

行が割られる数 a、列が除数です。

${divideTable}

## 2 信号（4・6）

偶数の基数では、同じ数を左寄せと右寄せの 2 本で持ちます。JavaScript では \`{ left, right }\`、C# では \`DualWord\` です。

${offsetTable}

S は (bⁿ−1)/(b−1)（すべての桁が 1 の数）です。どちらの信号も、符号なしの桁で読めば、普通の b 進の数に一定の数を足したものです（3 桁で総当たりして確かめています）。

- **照合。** \`dualCheck\` は、2 本が同じ数を表しているかを返します。
- **符号反転。** \`dualNegate\` は、2 本を入れ替えて桁を反転します。左寄せの N の桁を反転すると、右寄せの −N になるからです。
- **加算・減算。** \`dualAdd\`・\`dualSubtract\` は、信号ごとに \`add\`・\`subtract\` を行います。桁上げも信号ごとです。
- **あふれ。** 2 本の範囲は違うので、片方だけがあふれることがあります。そのときは 2 本が食い違い、照合が合わなくなります。2 本の桁上げが同じなら、結果の照合は合います。
- **比較・除算。** \`dualCompare\`・\`dualDivide\` は、照合の合う語だけを受け取ります。合わない語はエラーです。

${dualFacts}

4 進 3 桁（両方で表せるのは ±21）の加算の例です。

${dualAddExample}

## 符号なしの桁と兄弟パッケージ

\`toUnsigned\` は、桁を 0〜b−1 に直します（上の「基数と桁」の表の式）。\`fromUnsigned\` は 0〜b−1 の整数の配列を元の桁に戻します。\`digitwise(fn, a, …)\` は、符号なしの桁ごとに関数を当てて語に戻します。

${unsignedTable}

符号なしの桁は、兄弟パッケージの値の並びに当てられます。

| 基数 | パッケージ | 並び（0 から） |
| --- | --- | --- |
| 3 | [trit-logic](https://github.com/radiann-kswg/trit-logic) | \`false\`・\`null\`・\`true\` |
| 4 | [quadit-logic](https://github.com/radiann-kswg/quadit-logic) | W・X・Y・Z |
| 5 | [quint-logic](https://github.com/radiann-kswg/quint-logic) | 0・1・2・3・4 |
| 6 | （6 値の論理パッケージはありません。変換だけ） | 0〜5 |

- つなぐのは並びの番号だけです。値の意味は重ねません。trit-logic の \`null\` は「並びの 1 番」に当たるだけで、平衡三進数の 0 と同じものではありません。
- 3・5・7 進では、符号なしの桁に直しても大小が変わりません。そのため 3・5 進の \`and\`・\`or\`・\`not\` は、兄弟の \`and\`・\`or\`・\`not\`（quint-logic は \`min\`・\`max\`・\`mirror\`）を \`digitwise\` で当てた結果と同じです。
- 4 進の符号反転（\`negate\`。左寄せと右寄せが入れ替わる）は、符号なしの桁では quadit-logic の \`not\`（3 − u）になります。
- 1 桁の語に 1 を足すこと（桁上げは捨てる）は、trit-logic の \`cycleUp\`、quadit-logic の \`turn\`、quint-logic の \`generate\` と同じです。
- ここに書いた対応は、サブモジュール（\`trit/\`・\`quadit/\`・\`quint/\`）を使って \`tests/siblings.test.js\` で照合しています。実行時のコードは兄弟を読み込みません。

## RAID 風のデータ保守

同じ基数・形・幅の語を「列」として並べ、パリティの語を足して、失われた列を復元します。

- **P（RAID 4/5 風、3〜7 進）。** \`parity(columns)\` は、列の桁ごとの和を基数で割った余りです（余りは桁の範囲から取ります）。桁上げはありません。
- **Q（RAID 6 風、3・5・7 進）。** \`parityQ(columns)\` は、列 k（0 から数える）に係数 k+1 を掛けてから足した和の余りです。係数どうしの差に逆数が要るので、素数の基数だけです。係数が 0 にならないよう、データ列は b−1 本までです（3 進は 2 本、5 進は 4 本、7 進は 6 本）。超えるとエラーです。
- **照合。** \`checkParity(columns, p, q)\` は、列から作り直した P（と Q）が、渡されたものと同じかを返します。Q を渡した場合は、照合の前に \`parityQ\` と同じ基数と列数の条件を確かめます。
- **復元。** \`recover(columns, p, q)\` は、失われた列（\`null\`。JavaScript では \`undefined\` と配列の穴も同じ）を埋めた列の並びを返します。P だけなら 1 列、Q だけでも 1 列、P と Q があれば 2 列まで復元できます。それより多く失われているとエラーです。Q を渡すときは、P だけで足りる場合でも \`parityQ\` と同じ条件（3・5・7 進、データ列は b−1 本まで）を確かめます。P や Q そのものが失われたときは、\`null\` を渡して列を復元し、\`parity\`・\`parityQ\` で作り直します。
- **パリティ列の番号。** \`parityIndex(stripe, columns)\` は、RAID 5 風にパリティを置く列の番号です。段が進むごとに、最後の列から 1 つずつ前へ回します（\`columns − 1 − stripe mod columns\`）。

5 進 3 桁の 4 列から P と Q を作り、列 1 と列 3 を失ったあとに復元した例です。

${raid.example}

4 列のときのパリティ列の位置です。

${raid.stripes}

## 先行事例との対応

確かめた範囲だけを書きます。出典は [REQUIREMENTS.md](REQUIREMENTS.md) の 8 節です。

- **Libra the Processor**（きっちー電子）: 値は −1・0・+1（−5V・0V・+5V）、AND は min、OR は max、NOT は符号反転、語は 5 トリットです。このパッケージでは、3 進・幅 5 の語と \`and\`・\`or\`・\`not\` が対応します。\`parse\` は Libra の表記の \`#\`（−1）を読めます。命令セットや回路の動作は再現していません。
- **Setun**（Brusentsov ら）: 桁は {−1, 0, 1} です。利点として、補数が要らないこと、符号が 3 値であること、下の桁を切るだけで最適な丸めになることが挙げられています。それぞれ \`negate\`、\`sign\`・\`compare\`、\`round\` に当たります。
- 平衡 n 進は、奇数の基数で定義されます（OEIS Wiki）。
- 偶数の基数の「左寄せ・右寄せの 2 信号」は、このパッケージの取り決めです。偶数の基数の符号付き桁の一般論は確かめていません。

## 入れていないもの

- 桁ごとに商を決める除算回路の再現（除算は整数に直して行います）
- 基数をまたぐ変換（整数を経由すればできます）
- 4・6 進の論理（兄弟パッケージに任せます）と、4・6 進の乗算・丸め
- RAID 6 風の GF(pᵏ) への拡張（4 進の Q など）

## 参考

- きっちー電子, [3値論理回路](https://rikeden.net/libra-logic/)・[Libra the Processor の仕様](https://rikeden.net/libra-spec/)
- N. P. Brusentsov, J. Ramil Alvarez, "[Ternary Computers: The Setun and the Setun 70](https://dl.ifip.org/db/conf/ifip9/sorucom2006/BrusentsovA06.pdf)", 2006
- [Balanced numeral systems](https://oeis.org/wiki/Balanced_numeral_systems)（OEIS Wiki）
`;

writeFileSync(new URL('../../OPERATIONS.md', import.meta.url), text);
console.log(`docs/OPERATIONS.md: ${text.split('\n').length} lines`);
