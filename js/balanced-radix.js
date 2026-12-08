// 平衡 n 進（3・5・7）と、偶数の基数（4・6）の左寄せ・右寄せの信号で、固定幅の語の算術を行う。
// 語は { base, form, digits }。digits[i] は base の i 乗の桁で、digits[0] がいちばん下の桁。
// 2 信号の語は { left, right }（同じ数を左寄せと右寄せの 2 本で持つ）。表の正本は docs/OPERATIONS.md。

// 桁の形。平衡は −(b−1)/2〜+(b−1)/2、左寄せは −b/2〜b/2−1、右寄せは −(b/2−1)〜b/2
export const BALANCED = 'balanced', LEFT = 'left', RIGHT = 'right';

const formOf = base => (base % 2 ? BALANCED : undefined);
const MIRROR = { [BALANCED]: BALANCED, [LEFT]: RIGHT, [RIGHT]: LEFT };

// 桁の下限。基数と形の組が正しいかもここで確かめる
function lowOf(base, form) {
  if (![3, 4, 5, 6, 7].includes(base)) throw new RangeError('Expected a base from 3 to 7');
  if (base % 2) {
    if (form !== BALANCED) throw new RangeError('Base 3, 5 and 7 take the form BALANCED');
    return (1 - base) / 2;
  }
  if (form === LEFT) return -base / 2;
  if (form === RIGHT) return 1 - base / 2;
  throw new RangeError('Base 4 and 6 take the form LEFT or RIGHT');
}
function count(n, what, min = 0) {
  if (!Number.isInteger(n) || n < min) throw new RangeError(`Expected ${what}`);
  return n;
}
const make = (base, form, digits) => Object.freeze({ base, form, digits: Object.freeze(digits) });
// 語の検査。桁の下限を返す
function read(w) {
  if (w === null || typeof w !== 'object') throw new RangeError('Expected a word');
  const low = lowOf(w.base, w.form);
  const fail = () => { throw new RangeError(`Expected digits from ${low} to ${low + w.base - 1}`); };
  if (!Array.isArray(w.digits) || !w.digits.length) fail();
  // for...of は配列の穴も undefined として回る（some・every は穴を飛ばす）
  for (const d of w.digits) if (!Number.isInteger(d) || d < low || d >= low + w.base) fail();
  return low;
}
function same(a, b) {
  read(a);
  read(b);
  if (a.base !== b.base || a.form !== b.form || a.digits.length !== b.digits.length) {
    throw new RangeError('Expected words of the same base, form and width');
  }
}
function balanced(w) {
  read(w);
  if (w.form !== BALANCED) throw new RangeError('Only for base 3, 5 and 7');
}
// t を base で割った余りを、桁の範囲 low〜low+base−1 から選ぶ。
// 先に余りを取る（t − low を先に作ると、t が安全な整数の端のときに丸まる）
const fit = (t, base, low) => ((t % base - low) % base + base) % base + low;
// raw[i] を下の桁から順に桁の範囲へ収め、収まらない分を上の桁へ送る。最後に残った分が carry
function settle(base, form, raw, carry = 0) {
  const low = lowOf(base, form);
  const digits = raw.map(r => {
    const t = r + carry, m = t % base, d = fit(m, base, low);
    // (t − d) / base を、丸めの起きない 2 つの商に分ける
    carry = (t - m) / base + (m - d) / base;
    return d;
  });
  return { word: make(base, form, digits), carry, overflow: carry !== 0 };
}
function carryIn(c) {
  if (c !== -1 && c !== 0 && c !== 1) throw new RangeError('Expected a carry of -1, 0 or 1');
  return c;
}

// ---- 語 ----
// 桁の範囲 [下限, 上限]
export function digitRange(base, form = formOf(base)) {
  const low = lowOf(base, form);
  return [low, low + base - 1];
}
// 1 が width 桁並んだ数 (base^width − 1)/(base − 1)。下から積み上げる（べき乗を先に作ると、端点より先に丸まる）
function ones(base, width) {
  let s = 0;
  // 安全な整数を超えたら止める（どの端点も超えるので、呼び出し側の safe が RangeError にする）
  for (let i = count(width, 'a width of 1 or more', 1); i > 0 && s <= Number.MAX_SAFE_INTEGER; i--) s = s * base + 1;
  return s;
}
function safe(ends) {
  if (!ends.every(Number.isSafeInteger)) throw new RangeError('The range is not within the safe integers');
  return ends;
}
// width 桁の語で表せる数の範囲 [最小, 最大]。端点が安全な整数の外なら RangeError
export function range(base, width, form = formOf(base)) {
  const low = lowOf(base, form), s = ones(base, width);
  return safe([low * s, (low + base - 1) * s]);
}
// 整数から語を作る。範囲の外は RangeError
export function word(base, width, value = 0, form = formOf(base)) {
  count(width, 'a width of 1 or more', 1);
  if (!Number.isSafeInteger(value)) throw new RangeError('Expected a safe integer');
  const r = settle(base, form, [value, ...Array(width - 1).fill(0)]);
  if (r.overflow) throw new RangeError(`${value} does not fit in ${width} digits of base ${base}`);
  return r.word;
}
export function toInteger(w) {
  read(w);
  const base = BigInt(w.base), limit = BigInt(Number.MAX_SAFE_INTEGER);
  let value = 0n;
  for (let i = w.digits.length - 1; i >= 0; i--) {
    value = value * base + BigInt(w.digits[i]);
    // 桁を足した後に検査する。安全な範囲を出た絶対値は、残りの桁を足しても縮まらない。
    if (value < -limit || value > limit) throw new RangeError('The value is not a safe integer');
  }
  return Number(value);
}
// 桁の配列（digits[0] がいちばん下の桁）から語を作る
export function fromDigits(base, digits, form = formOf(base)) {
  // 写しを作り、−0 を 0 にする。穴は undefined になり、数でない要素と一緒に read が退ける
  const w = make(base, form, Array.isArray(digits) ? Array.from(digits, d => (typeof d === 'number' ? d + 0 : d)) : digits);
  read(w);
  return w;
}
// 符号なしの桁（0〜base−1）。平衡は d+(b−1)/2、左寄せは d+b/2、右寄せは d+b/2−1
export function toUnsigned(w) {
  const low = read(w);
  return w.digits.map(d => d - low);
}
export function fromUnsigned(base, unsigned, form = formOf(base)) {
  const low = lowOf(base, form);
  if (!Array.isArray(unsigned)) throw new RangeError('Expected an array of digits');
  // オフセットを足すと小数が整数に丸まることがあるため、先に整数か確かめる。
  return fromDigits(base, Array.from(unsigned, u => (Number.isInteger(u) ? u + low : u)), form);
}
// 符号なしの桁ごとに fn を当てる。兄弟パッケージの演算を渡すための口
export function digitwise(fn, first, ...rest) {
  read(first);
  rest.forEach(w => same(first, w));
  const columns = [first, ...rest].map(toUnsigned);
  return fromUnsigned(first.base, columns[0].map((_, i) => fn(...columns.map(c => c[i]))), first.form);
}
// 上の桁から書く。負の桁は上線つき（U+0305）、ascii なら前に ~
export function format(w, ascii = false) {
  read(w);
  return [...w.digits].reverse().map(d => (d < 0 ? (ascii ? `~${-d}` : `${-d}̅`) : `${d}`)).join('');
}
// 負の桁は前に ~ か、後ろに上線。3 進は Libra と同じ # も −1 と読む
export function parse(base, text, form = formOf(base)) {
  if (typeof text !== 'string') throw new RangeError('Expected a string');
  const digits = [];
  let minus = false;
  for (const ch of text) {
    if (ch === '~' && !minus) minus = true;
    else if (ch >= '1' && ch <= '9') { digits.push(minus ? -ch : +ch); minus = false; }
    else if (ch === '0' && !minus) digits.push(0);
    else if (ch === '̅' && digits.at(-1) > 0) digits.push(-digits.pop());
    else if (ch === '#' && base === 3 && !minus) digits.push(-1);
    else throw new RangeError(`Unexpected "${ch}" in "${text}"`);
  }
  if (minus) throw new RangeError(`Unexpected end of "${text}"`);
  return fromDigits(base, digits.reverse(), form);
}

// ---- 算術 ----
// a + b + carry。結果は { word, carry, overflow }。範囲を超えたら一周し、超えた向きが carry（−1・0・+1）
export function add(a, b, carry = 0) {
  same(a, b);
  return settle(a.base, a.form, a.digits.map((d, i) => d + b.digits[i]), carryIn(carry));
}
// a − b + carry
export function subtract(a, b, carry = 0) {
  same(a, b);
  return settle(a.base, a.form, a.digits.map((d, i) => d - b.digits[i]), carryIn(carry));
}
// 符号反転は桁ごと。左寄せの語は右寄せに、右寄せの語は左寄せになる
export function negate(w) {
  read(w);
  return make(w.base, MIRROR[w.form], w.digits.map(d => 0 - d));
}
// 同じ数を別の形の桁で書き直す（左寄せ ⇔ 右寄せ）。結果は add と同じ形
export function toForm(w, form) {
  read(w);
  return settle(w.base, form, w.digits);
}
// 上の桁から比べる。−1・0・+1
export function compare(a, b) {
  same(a, b);
  for (let i = a.digits.length - 1; i >= 0; i--) {
    if (a.digits[i] !== b.digits[i]) return a.digits[i] < b.digits[i] ? -1 : 1;
  }
  return 0;
}
// 符号は、0 でないいちばん上の桁の符号
export function sign(w) {
  read(w);
  return Math.sign(w.digits.findLast(d => d !== 0) ?? 0);
}
// 桁を places 桁ぶん上へ（負なら下へ）ずらす。空いた桁は 0、はみ出した桁は捨てる
export function shift(w, places) {
  read(w);
  if (!Number.isInteger(places)) throw new RangeError('Expected an integer count of digits');
  return make(w.base, w.form, w.digits.map((_, i) => w.digits[i - places] ?? 0));
}
// 以下は平衡（3・5・7）だけ
// 積は 2 語ぶん。a × b = high × base^width + low
export function multiply(a, b) {
  same(a, b);
  balanced(a);
  const n = a.digits.length, raw = Array(2 * n).fill(0);
  a.digits.forEach((x, i) => b.digits.forEach((y, j) => { raw[i + j] += x * y; }));
  const { digits } = settle(a.base, a.form, raw).word;
  return { low: make(a.base, a.form, digits.slice(0, n)), high: make(a.base, a.form, digits.slice(n)) };
}
// 下の places 桁を 0 にする。平衡では、これが base^places の倍数へのいちばん近い丸めになる
export function round(w, places) {
  balanced(w);
  count(places, 'a count of digits from 0');
  return make(w.base, w.form, w.digits.map((d, i) => (i < places ? 0 : d)));
}
// 1 桁の論理: 桁ごとの小さい方・大きい方・反転（Libra の AND・OR・NOT）。反転は符号反転と同じ
export function and(a, b) {
  same(a, b);
  balanced(a);
  return make(a.base, a.form, a.digits.map((d, i) => Math.min(d, b.digits[i])));
}
export function or(a, b) {
  same(a, b);
  balanced(a);
  return make(a.base, a.form, a.digits.map((d, i) => Math.max(d, b.digits[i])));
}
export function not(w) {
  balanced(w);
  return negate(w);
}

// ---- 除算 ----
// 余りは最近接（|r| ≤ |b|/2）。ちょうど半分のときは商を 0 に近い方にする（余りの符号は割られる数と同じ）
function nearest(a, b) {
  if (b === 0) throw new RangeError('Division by zero');
  let r = a % b, q = (a - r) / b;
  if (2 * Math.abs(r) > Math.abs(b)) {
    // 商を 1 つ動かし、余りは除数 1 つぶん戻す（a − q × b と書くと、積が安全な整数を超える）
    q += Math.sign(a) * Math.sign(b);
    r -= Math.sign(a) * Math.abs(b);
  }
  return [q + 0, r + 0];
}
// 語を整数に直して割り、商と余りを同じ形の語で返す
export function divide(a, b) {
  same(a, b);
  const [q, r] = nearest(toInteger(a), toInteger(b)), n = a.digits.length;
  return { quotient: word(a.base, n, q, a.form), remainder: word(a.base, n, r, a.form) };
}

// ---- 2 信号（4・6）----
const pair = (left, right) => Object.freeze({ left, right });
function readDual(d) {
  if (d === null || typeof d !== 'object') throw new RangeError('Expected a dual word');
  read(d.left);
  read(d.right);
  if (d.left.form !== LEFT || d.right.form !== RIGHT || d.left.base !== d.right.base || d.left.digits.length !== d.right.digits.length) {
    throw new RangeError('Expected a LEFT word and a RIGHT word of the same base and width');
  }
}
// 両方の信号で表せる範囲。±(b/2−1)(bⁿ−1)/(b−1)
export function dualRange(base, width) {
  lowOf(base, LEFT);
  const j = (base / 2 - 1) * ones(base, width);
  return safe([0 - j, j]);
}
export function dual(base, width, value = 0) {
  return pair(word(base, width, value, LEFT), word(base, width, value, RIGHT));
}
// 照合: 2 本の信号が同じ数か
export function dualCheck(d) {
  readDual(d);
  const { word: left, carry } = toForm(d.right, LEFT);
  return carry === 0 && compare(left, d.left) === 0;
}
export function dualToInteger(d) {
  if (!dualCheck(d)) throw new RangeError('The two signals disagree');
  return toInteger(d.left);
}
// 符号反転は、信号を入れ替えて桁を反転する
export function dualNegate(d) {
  readDual(d);
  return pair(negate(d.right), negate(d.left));
}
// 信号ごとに足す。carry は { left, right }。どちらかの信号が範囲を超えたら overflow
function both(op, a, b, carry) {
  readDual(a);
  readDual(b);
  const l = op(a.left, b.left, carry?.left), r = op(a.right, b.right, carry?.right);
  return { word: pair(l.word, r.word), carry: { left: l.carry, right: r.carry }, overflow: l.overflow || r.overflow };
}
export function dualAdd(a, b, carry = { left: 0, right: 0 }) { return both(add, a, b, carry); }
export function dualSubtract(a, b, carry = { left: 0, right: 0 }) { return both(subtract, a, b, carry); }
export function dualCompare(a, b) {
  if (!dualCheck(a) || !dualCheck(b)) throw new RangeError('The two signals disagree');
  return compare(a.left, b.left);
}
export function dualDivide(a, b) {
  readDual(a);
  readDual(b);
  same(a.left, b.left);
  const [q, r] = nearest(dualToInteger(a), dualToInteger(b)), n = a.left.digits.length;
  return { quotient: dual(a.left.base, n, q), remainder: dual(a.left.base, n, r) };
}
export function formatDual(d, ascii = false) {
  readDual(d);
  return `L:${format(d.left, ascii)} R:${format(d.right, ascii)}`;
}
export function parseDual(base, text) {
  const m = /^L:(\S+)\s+R:(\S+)$/.exec(text);
  if (!m) throw new RangeError('Expected "L:... R:..."');
  const d = pair(parse(base, m[1], LEFT), parse(base, m[2], RIGHT));
  readDual(d);
  return d;
}

// ---- RAID 風のデータ保守 ----
// 列は同じ基数・形・幅の語。失われた列は null か undefined で渡す（配列の穴も失われた列）
function shape(columns, p, q) {
  if (!Array.isArray(columns)) throw new RangeError('Expected an array of columns');
  const model = columns.find(w => w != null) ?? p ?? q;
  if (!model) throw new RangeError('Expected at least one word');
  columns.forEach(w => w == null || same(model, w));
  if (p != null) same(model, p);
  if (q != null) same(model, q);
  return model;
}
// 列ごとに係数を掛けた桁ごとの和を、基数で割った余り
function weighted(columns, weight) {
  const model = shape(columns), low = read(model);
  for (const c of columns) if (c == null) throw new RangeError('A column is missing');
  return make(model.base, model.form, model.digits.map((_, i) => fit(columns.reduce((s, c, k) => s + weight(k) * c.digits[i], 0), model.base, low)));
}
// RAID 4/5 風の P: 桁ごとの和を基数で割った余り
export function parity(columns) { return weighted(columns, () => 1); }
// RAID 6 風の Q: 列 k に係数 k+1 を掛けて足す。素数の基数（3・5・7）だけで、列は base−1 本まで
function takesQ(model, columns) {
  balanced(model);
  if (columns.length >= model.base) throw new RangeError(`Q takes at most ${model.base - 1} columns in base ${model.base}`);
}
export function parityQ(columns) {
  takesQ(shape(columns), columns);
  return weighted(columns, k => k + 1);
}
export function checkParity(columns, p, q) {
  const model = shape(columns, p, q);
  if (q != null) takesQ(model, columns);
  return compare(parity(columns), p) === 0 && (q == null || compare(parityQ(columns), q) === 0);
}
// 失われた列（null）を埋めた列の配列を返す。P だけなら 1 列、P と Q があれば 2 列まで。
// P か Q が失われたときは null を渡し、埋めた列から parity・parityQ で作り直す
export function recover(columns, p, q) {
  const model = shape(columns, p, q), low = read(model), { base, form } = model;
  if (q != null) takesQ(model, columns); // Q を使わない経路でも、Q の前提（基数と列の数）を確かめる
  const lost = [], filled = [];
  for (let k = 0; k < columns.length; k++) {
    const column = columns[k]; // 配列の穴も undefined として読む。
    if (column == null) lost.push(k);
    filled.push(column ?? make(base, form, model.digits.map(() => 0)));
  }
  if (lost.length > (p != null) + (q != null)) throw new RangeError('Too many lost columns');
  if (!lost.length) return filled;
  // 残りの列だけで作った P・Q との差が、失われた列の和と、係数つきの和
  const rest = (target, sum) => target.digits.map((d, i) => d - sum.digits[i]);
  const inverse = g => [1, 2, 3, 4, 5, 6].find(x => (fit(g, base, 0) * x) % base === 1);
  const [i, j] = lost;
  let found;
  if (lost.length === 2) {
    const a = rest(p, parity(filled)), b = rest(q, parityQ(filled)), inv = inverse(j - i);
    const dj = a.map((x, n) => (b[n] - (i + 1) * x) * inv);
    found = [a.map((x, n) => x - dj[n]), dj];
  } else if (p != null) {
    found = [rest(p, parity(filled))];
  } else {
    found = [rest(q, parityQ(filled)).map(x => x * inverse(i + 1))];
  }
  lost.forEach((k, n) => { filled[k] = make(base, form, found[n].map(t => fit(t, base, low))); });
  return filled;
}
// RAID 5 風のパリティ列の番号。段が進むごとに、最後の列から 1 つずつ前へ回す
export function parityIndex(stripe, columns) {
  return count(columns, 'a count of columns of 2 or more', 2) - 1 - count(stripe, 'a stripe number from 0') % columns;
}
