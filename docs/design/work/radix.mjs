// README の図（11 枚）。node build.mjs radix で書き出す。
// 図に書く桁・数・文は、実装（js/balanced-radix.js）を実行して作り、言い切る文は assert で確かめる
import assert from 'node:assert/strict';
import { signedSumExample } from '../../examples/signed-sum.mjs';
import * as R from '../../../js/balanced-radix.js';
import { MONO, SERIF, INK, SUB, RULE, code, serifH, note, small, col, row, panel, card, page, arrow, label, svg } from './lib.mjs';

// ---- 桁のマス ----
// 赤は負、灰は 0、青は正。絶対値が大きいほど濃い。負の桁は上線で書く（結合文字ではなく CSS の overline）
const NEG = '#a52f25', POS = '#1e4f8f', LEFT_C = '#2f7d5a', RIGHT_C = '#6b4aa0';
const TINT = { '-3': '#e8afa8', '-2': '#f1cbc6', '-1': '#f8e4e1', 0: '#e3e6ea', 1: '#e1e9f4', 2: '#c7d7ec', 3: '#a9c1e2' };
const fg = d => (d === 0 ? SUB : d < 0 ? NEG : POS);
const num = n => (n < 0 ? `−${-n}` : `${n}`);
const signed = n => (n > 0 ? `+${n}` : num(n));
const glyph = d => (d < 0 ? `<span style="text-decoration: overline">${-d}</span>` : `${d}`);
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const round = s => Math.round(s / 5);

function cell(d, s = 40, { ring = '', pre = '' } = {}) {
  return `<div style="position: relative; box-sizing: border-box; flex: none; width: ${s}px; height: ${s}px; border-radius: ${round(s)}px; background: ${TINT[d]}; color: ${fg(d)}; font-family: ${MONO}; font-size: ${Math.round(s * 0.5)}px; font-weight: 600; line-height: ${s}px; text-align: center${ring ? `; box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px ${ring}` : ''}">${pre}${glyph(d)}</div>`;
}
const gap = (s = 40) => `<div style="flex: none; width: ${s}px; height: ${s}px"></div>`;
const lost = (s = 40) => `<div style="box-sizing: border-box; flex: none; width: ${s}px; height: ${s}px; border-radius: ${round(s)}px; border: 1.5px dashed ${NEG}; color: ${NEG}; font-size: ${Math.round(s * 0.45)}px; line-height: ${s - 3}px; text-align: center">×</div>`;
const strip = (xs, g = 4) => `<div style="display: flex; gap: ${g}px; flex: none">${xs.join('')}</div>`;
const high = w => [...w.digits].reverse(); // 上の桁から
const cells = (w, s = 40, opt = () => ({})) => strip(high(w).map((d, i) => cell(d, s, opt(i))));
const inline = (w, fs = 15) => code(high(w).map(glyph).join(''), fs);
const tag = (s, color) => `<span style="display: inline-block; flex: none; box-sizing: border-box; min-width: 28px; padding: 0 9px; border-radius: 11px; background: ${color}; color: #ffffff; font-size: 13px; line-height: 22px; font-weight: 600; text-align: center; white-space: nowrap">${s}</span>`;
// 行をまとめて囲む枠（復元した列など）
const framed = (inner, color) => `<div style="margin: -5px; padding: 5px; border-radius: 12px; box-shadow: inset 0 0 0 2px ${color}">${inner}</div>`;
const even = (g, ...xs) => `<div style="display: flex; gap: ${g}px; align-items: stretch">${xs.join('')}</div>`; // 高さをそろえる行
const line = (g, ...xs) => `<div style="display: flex; gap: ${g}px; align-items: center">${xs.join('')}</div>`;
const mono = (s, fs = 15, color = INK, weight = 400) => `<span style="font-family: ${MONO}; font-size: ${fs}px; color: ${color}; font-weight: ${weight}; white-space: nowrap">${s}</span>`;
// 語を「16 − 8 − 1 = 7」の形で読む
const reading = w => `${high(w).map((d, i) => d * w.base ** (w.digits.length - 1 - i)).filter(Boolean).map((t, i) => (i ? (t < 0 ? ` − ${-t}` : ` + ${t}`) : num(t))).join('') || '0'} = ${num(R.toInteger(w))}`;

// ---- 1. 基数ごとの桁 ----
function digitsFig() {
  const KINDS = [[3, R.BALANCED], [4, R.LEFT], [4, R.RIGHT], [5, R.BALANCED], [6, R.LEFT], [6, R.RIGHT], [7, R.BALANCED]];
  const SIBLING = { 3: 'trit-logic', 4: 'quadit-logic', 5: 'quint-logic' };
  const head = s => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}">${s}</div>`;
  const rule = `<div style="grid-column: 1 / -1; height: 1px; background: ${RULE}"></div>`;
  const rows = KINDS.map(([base, form]) => {
    const [lo, hi] = R.digitRange(base, form), [min, max] = R.range(base, 3, form);
    assert.equal(R.toUnsigned(R.fromDigits(base, [lo], form))[0], 0);
    assert.equal(R.toUnsigned(R.fromDigits(base, [hi], form))[0], base - 1);
    const name = form === R.RIGHT ? '' : `<b style="font-family: ${SERIF}; font-size: 20px; font-weight: 600">${base} 進</b>`;
    const kind = form === R.LEFT ? tag('L 左寄せ', LEFT_C) : form === R.RIGHT ? tag('R 右寄せ', RIGHT_C) : `<span style="font-size: 14px; color: ${SUB}">平衡</span>`;
    return `${form === R.RIGHT ? '' : rule}
<div style="display: flex; align-items: center; gap: 12px"><div style="width: 56px">${name}</div>${kind}</div>
${strip(span(-3, 3).map(v => (v >= lo && v <= hi ? cell(v) : gap())))}
<div>${mono(`${num(min)} 〜 ${max}`)}</div>
<div style="display: flex; align-items: baseline; gap: 14px">${mono(`u = d + ${-lo}`)}${mono(`0〜${base - 1}`, 14, SUB)}<span style="font-size: 13px; color: ${SUB}">${form === R.RIGHT ? '' : SIBLING[base] ?? ''}</span></div>`;
  }).join('\n');
  const axis = strip(span(-3, 3).map(v => `<div style="flex: none; width: 40px; text-align: center; font-family: ${MONO}; font-size: 13px; line-height: 20px; color: ${SUB}">${num(v)}</div>`));
  const d4 = R.dualRange(4, 3), d6 = R.dualRange(6, 3);
  assert.deepEqual([d4[0], d6[0]], [-d4[1], -d6[1]]);
  return page({
    title: '基数ごとの桁',
    sub: '3・5・7 進は 0 の左右が同じ個数。4・6 進は、左寄せ（L）と右寄せ（R）の 2 通りを持つ',
    body: `<div style="display: grid; grid-template-columns: 172px 304px 150px 1fr; column-gap: 36px; row-gap: 12px; align-items: center">
${head('基数と形')}${axis}${head('3 桁の語の範囲')}${head('符号なしの桁 u と、渡す先')}
${rows}
</div>`,
    foot: `赤は負の桁、灰は 0、青は正の桁です。負の桁は上線で書きます。4・6 進には真ん中の桁が無いので、負の側が 1 つ多い L と、正の側が 1 つ多い R の 2 本で同じ数を持ちます。3 桁で 2 本とも表せる範囲は、4 進が ±${d4[1]}、6 進が ±${d6[1]} です。`,
  });
}

// ---- 2. 語と桁上げ ----
function wordFig() {
  const a = R.word(3, 5, 100), b = R.word(3, 5, 50), s = R.add(a, b), [min, max] = R.range(3, 5), got = R.toInteger(s.word);
  assert.ok(150 > max && s.overflow && s.carry === 1 && got === 150 - 3 ** 5);
  assert.deepEqual(R.parse(3, '11#01'), a);
  const ws = high(a).map((d, i) => ({ d, w: 3 ** (4 - i) }));
  const lattice = `<div style="display: grid; grid-template-columns: repeat(5, 56px); gap: 6px; justify-items: center; font-family: ${MONO}">
${ws.map(x => cell(x.d, 56)).join('')}
${ws.map(x => `<div style="font-size: 13px; line-height: 18px; color: ${SUB}">× ${x.w}</div>`).join('')}
${ws.map(x => `<div style="font-size: 15px; line-height: 20px; font-weight: 600; color: ${fg(x.d)}">${x.d ? signed(x.d * x.w) : '0'}</div>`).join('')}
</div>`;
  const ways = [['上線（既定の出力）', inline(a, 18), 'format(w)'], ['ASCII', mono(R.format(a, true), 18), 'format(w, true)'], ['Libra の #（3 進、読むだけ）', mono('11#01', 18), "parse(3, '11#01')"]];
  const writing = `<div style="display: grid; grid-template-columns: auto auto 1fr; column-gap: 20px; row-gap: 10px; align-items: baseline">
${ways.map(([k, v, f]) => `<div style="font-size: 14px; white-space: nowrap">${k}</div><div>${v}</div><div>${mono(f, 13, SUB)}</div>`).join('')}
<div style="font-size: 14px">語の範囲</div><div style="grid-column: 2 / -1">${mono(`${num(min)} 〜 ${max}`, 18)}</div>
</div>`;

  // 筆算。桁ごとの桁上げを実装と同じ決まりでたどる
  const carries = [0];
  a.digits.forEach((d, i) => carries.push((d + b.digits[i] + carries[i] - s.word.digits[i]) / 3));
  assert.equal(carries[5], s.carry);
  const S = 44, lab = t => `<div style="width: 84px; font-family: ${MONO}; font-size: 16px; line-height: ${S}px; text-align: right; white-space: nowrap">${t}</div>`;
  const up = c => `<div style="flex: none; width: ${S}px; height: 22px; font-family: ${MONO}; font-size: 13px; line-height: 22px; text-align: center; font-weight: 600; color: ${fg(c)}">${c ? signed(c) : ''}</div>`;
  const sum = `<div style="display: flex; flex-direction: column; gap: 6px; flex: none">
${line(10, `<div style="width: 84px; font-size: 13px; line-height: 22px; text-align: right; color: ${SUB}">桁上げ</div>`, strip([...carries].reverse().map(up)))}
${line(10, lab('100'), strip([gap(S), ...high(a).map(d => cell(d, S))]))}
${line(10, lab('+ 50'), strip([gap(S), ...high(b).map(d => cell(d, S))]))}
<div style="margin-left: 94px; height: 2px; background: ${INK}"></div>
${line(10, lab(`語は ${num(got)}`), strip([cell(s.carry, S, { ring: INK }), ...high(s.word).map(d => cell(d, S))]))}
<div style="margin-left: 94px; width: ${S + 28}px; margin-top: 2px; font-size: 13px; line-height: 18px; color: ${SUB}; white-space: nowrap">桁上げの出力 ${signed(s.carry)}</div>
</div>`;

  // 数直線。範囲の外へ出た 150 が、3⁵ = 243 だけ戻って −93 になる
  const x = v => 40 + (v + 135) * (400 / 300), Y = 92;
  const dot = (v, fill, t, color = INK) => `<circle cx="${x(v)}" cy="${Y}" r="6" fill="${fill}" stroke="${color}" stroke-width="2"></circle>${label(t, x(v), Y - 16, { color, mono: true, fs: 14, weight: 600 })}`;
  const lineSvg = svg(480, 176, `数直線。範囲は ${min} から ${max}。100 に 50 を足した 150 は範囲の外で、243 だけ戻って ${got} になる`,
    `<path d="M ${x(min)} ${Y} L ${x(max)} ${Y}" stroke="#aeb5bd" stroke-width="8" stroke-linecap="round" fill="none"></path>
<path d="M ${x(max)} ${Y} L ${x(165)} ${Y}" stroke="#aeb5bd" stroke-width="2" stroke-dasharray="4 5" fill="none"></path>
${[min, 0, max].map(v => `<path d="M ${x(v)} ${Y + 8} L ${x(v)} ${Y + 14}" stroke="${SUB}" stroke-width="1.5"></path>${label(num(v), x(v), Y + 30, { mono: true })}`).join('')}
<path d="M ${x(100)} ${Y - 38} Q ${x(125)} ${Y - 66} ${x(150) - 3} ${Y - 40}" fill="none" stroke="${INK}" stroke-width="2"></path>${arrow(x(150) - 5, Y - 43, x(150), Y - 36, { width: 2 })}
${label('+ 50', x(125), Y - 62, { mono: true, color: INK })}
<path d="M ${x(150)} ${Y + 9} C ${x(150)} ${Y + 76} ${x(got)} ${Y + 76} ${x(got)} ${Y + 20}" fill="none" stroke="${NEG}" stroke-width="2" stroke-dasharray="6 5"></path>${arrow(x(got), Y + 22, x(got), Y + 9, { color: NEG })}
${label('− 243', (x(150) + x(got)) / 2, Y + 78, { mono: true, color: NEG })}
${dot(got, INK, num(got))}${dot(100, INK, '100')}${dot(150, '#ffffff', '150', NEG)}`);

  return page({
    title: '語と桁上げ',
    sub: '語は、決まった桁数の数。範囲を超えた加算は、語が回って桁上げを出す（平衡 3 進 5 桁の例）',
    body: even(24,
      panel(col(18, serifH('100 を 5 桁で持つ'), line(20, lattice, `<div style="font-family: ${SERIF}; font-size: 26px; white-space: nowrap; padding-bottom: 50px">= 100</div>`)), 488),
      panel(col(18, serifH('書き方は 3 通り'), writing), 488))
    + panel(col(20, serifH('100 + 50 は範囲を超える'), row(44, sum, col(8, lineSvg,
      note(`上の桁は 1 + 1 = 2 で、桁の範囲（−1〜1）を超えます。2 − 3 = ${num(s.word.digits[4])} を置いて、${signed(s.carry)} を上へ送ります。`),
      note(`語は ${num(got)}、<code style="font-family: ${MONO}">overflow</code> は真。桁上げを 5 桁ぶん上の重み（3 の 5 乗 = 243）で読めば、243 + (${num(got)}) = 150 に戻ります。`)))), 1000),
    foot: `桁上げを次の語の <code style="font-family: ${MONO}">carry</code> に渡すと、語をつないだ長い数の加算になります。減算の桁上げも、借りではなく同じ向きです。`,
  });
}

// ---- 3. 1 桁の表 ----
function opTable(base, sym, fn) {
  const [lo, hi] = R.digitRange(base), ds = span(lo, hi), S = 48;
  const h = (inner, color = SUB) => `<div style="width: ${S}px; height: ${S}px; line-height: ${S}px; text-align: center; font-family: ${MONO}; font-size: 20px; font-weight: 600; color: ${color}">${inner}</div>`;
  const tip = c => `<span style="margin-right: 4px; font-size: 15px; color: ${fg(c)}">${glyph(c)}</span>`;
  let ups = 0;
  const body = ds.map(y => h(glyph(y), fg(y)) + ds.map(x => {
    const [d, upper] = fn(x, y);
    assert.deepEqual(fn(y, x), [d, upper]);
    ups += upper !== 0;
    return cell(d, S, { pre: upper ? tip(upper) : '' });
  }).join('')).join('');
  return { ups, html: col(8, `<div style="font-family: ${SERIF}; font-size: 16px; line-height: 22px; font-weight: 600">${base} 進</div>`,
    `<div style="display: grid; grid-template-columns: repeat(${ds.length + 1}, ${S}px); gap: 4px">${h(sym)}${ds.map(x => h(glyph(x), fg(x))).join('')}${body}</div>`) };
}
function tablesFig() {
  const one = (base, v) => R.word(base, 1, v);
  const plus = base => opTable(base, '+', (x, y) => { const s = R.add(one(base, x), one(base, y)); return [s.word.digits[0], s.carry]; });
  const times = base => opTable(base, '×', (x, y) => { const p = R.multiply(one(base, x), one(base, y)); return [p.low.digits[0], p.high.digits[0]]; });
  const a3 = plus(3), a5 = plus(5), m3 = times(3), m5 = times(5);
  assert.equal(m3.ups, 0);
  const s22 = R.add(one(5, 2), one(5, 2)), p22 = R.multiply(one(5, 2), one(5, 2));
  assert.deepEqual([s22.word.digits[0], s22.carry, p22.low.digits[0], p22.high.digits[0]], [-1, 1, -1, 1]);
  const side = (...xs) => `<div style="width: 360px; display: flex; flex-direction: column; gap: 10px; padding-top: 30px">${xs.join('')}</div>`;
  return page({
    title: '1 桁の加算と乗算',
    sub: '語の演算は、この 1 桁の表を桁ごとに当てて、桁上げをつないだもの',
    body: panel(col(18, serifH('加算: 桁と桁上げ'), row(40, a3.html, a5.html, side(
      note('大きい字が和の桁、その左の小さい字が桁上げです。2 つ並べると、2 桁の数として読めます。'),
      note(`和が桁の範囲を超えると、基数ぶん戻して桁上げを出します。5 進の 2 + 2 = 4 は、桁 ${glyph(-1)} と桁上げ +1（5 − 1 = 4）。`),
      small(`桁上げが出るのは、3 進で 9 通りのうち ${a3.ups} 通り、5 進で 25 通りのうち ${a5.ups} 通り。`)))), 1000)
    + panel(col(18, serifH('乗算: 下の桁と上の桁'), row(40, m3.html, m5.html, side(
      note('大きい字が積の下の桁、その左の小さい字が上の桁です。'),
      note(`3 進の積は、いつも 1 桁に収まります。5 進の 2 × 2 = 4 は、上の桁 1 と下の桁 ${glyph(-1)}。`),
      small(`5 進で上の桁が出るのは、±2 どうしを掛ける ${m5.ups} 通り。語の <code style="font-family: ${MONO}">multiply</code> は、上の語と下の語の 2 語を返します。`)))), 1000),
    foot: 'どちらの表も、左上から右下への対角線について対称です（順序を入れ替えても同じ）。乗算の表は、0 の行と列を境に符号が入れ替わります。',
  });
}

// ---- 4. 2 本の信号 ----
function dualFig() {
  const d = R.dual(4, 3, 7), neg = R.dualNegate(d), S = 36;
  const L = tag('L', LEFT_C), Rt = tag('R', RIGHT_C);
  const sig = (t, body, text = '') => line(12, t, body, text ? mono(text, 14) : '');
  assert.ok(R.dualCheck(d) && R.dualToInteger(neg) === -7);
  assert.deepEqual(neg.left, R.negate(d.right));

  const a = card(col(14, serifH('同じ 7 を 2 本で持つ', 17),
    col(10, sig(L, cells(d.left, S), reading(d.left)), sig(Rt, cells(d.right, S), reading(d.right))),
    note(`2 本が同じ数なら、照合 <code style="font-family: ${MONO}">dualCheck</code> は真。`)), 488);

  const cross = svg(84, 88, '2 本を入れ替える矢印', arrow(4, 18, 80, 70, { color: SUB }) + arrow(4, 70, 80, 18, { color: SUB }));
  const b = card(col(14, serifH('符号反転は、入れ替えて桁を反転', 17),
    line(10, col(16, sig(L, cells(d.left, S)), sig(Rt, cells(d.right, S))), cross, col(16, sig(L, cells(neg.left, S)), sig(Rt, cells(neg.right, S)))),
    note(`7 が ${num(R.dualToInteger(neg))} になります。左寄せの N の桁を反転すると、右寄せの −N になるためです。`)), 488);

  // 誤りの総当たり（OPERATIONS.md の数と同じ数え方）
  const hit = (w, side, i, delta) => {
    const moved = [...w[side].digits], [lo, hi] = R.digitRange(4, w[side].form);
    moved[i] += delta;
    return moved[i] < lo || moved[i] > hi ? null : { ...w, [side]: R.fromDigits(4, moved, w[side].form) };
  };
  let single = 0, both = 0;
  for (const n of span(...R.dualRange(4, 3))) for (let i = 0; i < 3; i++) {
    for (const side of ['left', 'right']) for (const delta of [-3, -2, -1, 1, 2, 3]) {
      const bad = hit(R.dual(4, 3, n), side, i, delta);
      if (bad) { single++; assert.ok(!R.dualCheck(bad)); }
    }
    for (const delta of [-1, 1]) {
      const half = hit(R.dual(4, 3, n), 'left', i, delta), bad = half && hit(half, 'right', i, delta);
      if (bad) { both++; assert.ok(R.dualCheck(bad)); }
    }
  }
  const bad = hit(d, 'right', 1, -1);
  assert.ok(!R.dualCheck(bad));
  const c = card(col(14, serifH('片方の 1 桁の誤りは、照合で見つかる', 17),
    col(10, sig(L, cells(d.left, S), reading(d.left)), sig(Rt, cells(bad.right, S, i => (i === 1 ? { ring: NEG } : {})), reading(bad.right)), `<div style="font-size: 14px; line-height: 22px; font-weight: 600; color: ${NEG}">L は 7、R は ${R.toInteger(bad.right)}。照合が合わない</div>`),
    small(`4 進 3 桁の総当たり: 片方の 1 桁の誤り ${single} 通りは、すべて見つかります。両方の同じ桁が同じ向きに 1 ずれた ${both} 通りは、見つかりません。`)), 488);

  const x = R.dual(4, 3, 17), s = R.dualAdd(x, x), T = 30, [lmin, lmax] = R.range(4, 3, R.LEFT), max = R.dualRange(4, 3)[1];
  assert.ok(s.overflow && !R.dualCheck(s.word) && s.carry.left === 1 && s.carry.right === 0 && 34 > lmax);
  const op = t => `<span style="font-family: ${MONO}; font-size: 16px; color: ${SUB}">${t}</span>`;
  const sumRow = (t, side) => line(8, t, cells(x[side], T), op('+'), cells(x[side], T), op('='),
    s.carry[side] ? cell(s.carry[side], T, { ring: INK }) : gap(T), cells(s.word[side], T));
  const e = card(col(14, serifH('加算は信号ごと。片方だけあふれることがある', 17),
    col(12, sumRow(L, 'left'), sumRow(Rt, 'right')),
    small(`17 + 17 = 34。L の範囲は ${num(lmin)}〜${lmax} なので、L だけが桁上げ ${signed(s.carry.left)} を出して ${num(R.toInteger(s.word.left))} になります。R は ${R.toInteger(s.word.right)}。2 本が食い違い、照合が合わなくなります。`)), 488);

  return page({
    title: '2 本の信号（4・6 進）',
    sub: '同じ数を、左寄せ（L）と右寄せ（R）の 2 本で持つ。4 進 3 桁の例',
    body: even(24, a, b) + even(24, c, e),
    foot: `4 進の左寄せの桁は ${num(R.digitRange(4, R.LEFT)[0])}〜${R.digitRange(4, R.LEFT)[1]}、右寄せの桁は ${num(R.digitRange(4, R.RIGHT)[0])}〜${R.digitRange(4, R.RIGHT)[1]} です。3 桁で 2 本とも表せる範囲は ±${max} で、<code style="font-family: ${MONO}">dualAdd</code> はこの範囲を超えると <code style="font-family: ${MONO}">overflow</code> を真にします。`,
  });
}

// ---- 5. RAID 風のデータ保守 ----
function raidFig() {
  const values = [38, -17, 5, 60], columns = values.map(v => R.word(5, 3, v)), p = R.parity(columns), q = R.parityQ(columns), S = 36;
  const gone = [1, 3], holed = columns.map((c, k) => (gone.includes(k) ? null : c)), back = R.recover(holed, p, q);
  assert.ok(R.checkParity(columns, p, q));
  assert.deepEqual(back, columns);
  const DARK = '#3a3f45';
  const name = (t, dark) => `<div style="width: 44px; flex: none">${dark ? tag(t, DARK) : `<span style="font-size: 14px; white-space: nowrap">${t}</span>`}</div>`;
  const val = (w, color = INK) => `<div style="width: 40px; text-align: right">${w ? mono(num(R.toInteger(w)), 14, color) : ''}</div>`;
  const stage = (title, list, ring = () => '') => col(12, `<div style="font-size: 14px; line-height: 22px; font-weight: 600; white-space: nowrap">${title}</div>`, col(8,
    ...list.map((w, k) => line(10, name(`列 ${k}`), w ? (ring(k) ? framed(cells(w, S), ring(k)) : cells(w, S)) : strip([lost(S), lost(S), lost(S)]), val(w))),
    `<div style="height: 1px; background: ${RULE}"></div>`,
    line(10, name('P', true), cells(p, S), val(null)), line(10, name('Q', true), cells(q, S), val(null))));
  const to = t => `<div style="align-self: center; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 96px">${svg(64, 16, '次へ', arrow(2, 8, 62, 8, { color: SUB }))}<div style="font-size: 13px; line-height: 18px; color: ${SUB}; text-align: center">${t}</div></div>`;
  const sumOf = f => columns.map((c, k) => f(glyph(c.digits[0]), k)).join(' + ');
  const calc = (t, body, d) => `<div style="white-space: nowrap">${tag(t, DARK)}<span style="margin-left: 12px; font-family: ${MONO}; font-size: 14px">(${body}) mod 5 = <b style="color: ${fg(d)}">${glyph(d)}</b></span></div>`;
  const worked = row(40,
    col(8, note('P は、列の桁ごとの和を 5 で割った余り。桁上げはつなぎません。', 420), note('Q は、列 k に係数 k + 1 を掛けてから足します。', 420)),
    col(8, small('いちばん下の桁の計算'), calc('P', sumOf(g => g), p.digits[0]), calc('Q', sumOf((g, k) => `${k + 1}·${g}`), q.digits[0])));

  const n = 5, idx = span(0, n - 1).map(st => R.parityIndex(st, n));
  assert.deepEqual([...idx].sort(), span(0, n - 1));
  const box = (t, on) => `<div style="box-sizing: border-box; width: 48px; height: 32px; border-radius: 6px; font-family: ${MONO}; font-size: 14px; font-weight: 600; line-height: ${on ? 32 : 30}px; text-align: center; ${on ? `background: ${DARK}; color: #ffffff` : `background: #ffffff; border: 1px solid ${RULE}; color: ${SUB}`}">${t}</div>`;
  const hd = t => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}; text-align: center; white-space: nowrap">${t}</div>`;
  const grid = `<div style="display: grid; grid-template-columns: 44px repeat(${n}, 48px); gap: 6px; align-items: center; flex: none">
<div></div>${span(0, n - 1).map(k => hd(`列 ${k}`)).join('')}
${idx.map((pi, st) => hd(`段 ${st}`) + span(0, n - 1).map(k => box(k === pi ? 'P' : 'D', k === pi)).join('')).join('')}
</div>`;

  return page({
    title: 'RAID 風のデータ保守',
    sub: '同じ形の語を列として並べ、パリティの語 P・Q から、失われた列を復元する（5 進 3 桁の例）',
    body: panel(col(22, row(0, stage('4 列と、P・Q', columns), to('2 列を失う'), stage('列 1 と列 3 が無い', holed), to('recover'), stage('P と Q から復元', back, k => (gone.includes(k) ? LEFT_C : ''))), `<div style="height: 1px; background: ${RULE}"></div>`, worked), 1000)
    + panel(row(40, grid, col(10, serifH('RAID 5 風: 段ごとにパリティの列を回す'),
      note(`<code style="font-family: ${MONO}">parityIndex(stripe, columns)</code> は、段のパリティを置く列の番号です。最後の列から始めて、段が進むごとに 1 つ前へ回します。`, 520),
      note(`5 列なら、段 0 は列 ${idx[0]}、段 1 は列 ${idx[1]}、…、段 4 は列 ${idx[4]}。5 段で一巡し、どの列も同じ回数だけパリティを持ちます。`, 520))), 1000),
    foot: `P だけなら 1 列、P と Q があれば 2 列まで復元できます。P は 3〜7 進で使えます。Q は係数の逆数が要るので、素数の基数（3・5・7 進）だけで、列は b − 1 本までです。`,
  });
}

// ---- 6〜10. 「詳しく」の章の図 ----
// 見出し（右寄せ）・桁のマス・読み方を 1 行に並べる
const rowOf = (lab, body, text = '', w = 76) => line(12, `<div style="flex: none; width: ${w}px; text-align: right">${typeof lab === 'string' ? mono(lab, 14) : lab}</div>`, body, text ? mono(text, 13, SUB) : '');
const ruleLine = (ml = 88, w = 196) => `<div style="margin-left: ${ml}px; width: ${w}px; height: 2px; background: ${INK}"></div>`;
const all = (base, width, form) => span(...R.range(base, width, form));

// ---- 6. 語の中身と書き方 ----
function layoutFig() {
  const a = R.word(3, 5, 100), l = R.word(4, 3, 7, R.LEFT), r = R.word(4, 3, 7, R.RIGHT), d = R.dual(4, 3, 7), S = 48;
  assert.deepEqual(a.digits, [1, 0, -1, 1, 1]);
  assert.deepEqual([R.format(a, true), R.formatDual(d, true)], ['11~101', 'L:1~2~1 R:02~1']);
  for (const s of ['11~101', '11#01', R.format(a)]) assert.deepEqual(R.parse(3, s), a);
  assert.deepEqual(R.parseDual(4, 'L:1~2~1 R:02~1'), d);
  assert.deepEqual([d.left, d.right], [l, r]);
  assert.deepEqual(R.word(3, 5, 100, R.BALANCED), a); // 3・5・7 進は形を省ける
  assert.throws(() => R.word(4, 3, 7), RangeError);   // 4・6 進は形を渡す
  const lab = s => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}; white-space: nowrap">${s}</div>`;
  const under = (xs, f) => xs.map(x => `<div style="text-align: center; font-family: ${MONO}; font-size: 13px; line-height: 20px; color: ${SUB}">${f(x)}</div>`).join('');
  const inside = `<div style="display: grid; grid-template-columns: 140px repeat(5, ${S}px); gap: 6px 6px; align-items: center">
${lab('書く順（左が上の桁）')}${high(a).map(x => cell(x, S)).join('')}
${lab('<span style="font-family: ' + MONO + '">digits</span> の番号')}${under([4, 3, 2, 1, 0], i => `[${i}]`)}
${lab('重み')}${under([4, 3, 2, 1, 0], i => `× ${3 ** i}`)}
</div>`;
  const forms = col(10,
    rowOf(tag('L 左寄せ', LEFT_C), cells(l, 40), reading(l), 84),
    rowOf(tag('R 右寄せ', RIGHT_C), cells(r, 40), reading(r), 84));
  const ways = [
    ['上線つき', inline(a, 18), 'format(w)', '読める'],
    ['ASCII（負の桁の前に ~）', mono(R.format(a, true), 18), 'format(w, true)', '読める'],
    ['Libra の #（−1。3 進だけ）', mono('11#01', 18), '—', '読める'],
    ['2 信号（4 進の 7）', mono(R.formatDual(d, true), 18), 'formatDual(d, true)', 'parseDual'],
  ];
  const head = s => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}">${s}</div>`;
  const writing = `<div style="display: grid; grid-template-columns: 232px 250px 250px 1fr; column-gap: 24px; row-gap: 12px; align-items: baseline">
${head('書き方')}${head('例')}${head('出力')}${head('入力（<span style="font-family: ' + MONO + '">parse</span>）')}
${ways.map(([k, v, f, p]) => `<div style="font-size: 14px; white-space: nowrap">${k}</div><div>${v}</div><div>${f === '—' ? `<span style="color: ${SUB}">—</span>` : mono(f, 14)}</div><div>${p === '読める' ? `<span style="font-size: 14px">${p}</span>` : mono(p, 14)}</div>`).join('')}
</div>`;
  return page({
    title: '語の中身と書き方',
    sub: '語は、基数・形・桁の並びの 3 つで決まる。桁は下から数え、文字にするときだけ上の桁から書く',
    body: even(24,
      panel(col(16, serifH('桁は下から数える'), inside,
        note(`<code style="font-family: ${MONO}">word(3, 5, 100).digits</code> は <code style="font-family: ${MONO}">[${a.digits.join(', ')}]</code>。<br>いちばん下の桁が <code style="font-family: ${MONO}">digits[0]</code> です。`)), 488),
      panel(col(16, serifH('4・6 進は、形を渡して作る'), forms,
        note(`<code style="font-family: ${MONO}">word(4, 3, 7, LEFT)</code> と <code style="font-family: ${MONO}">word(4, 3, 7, RIGHT)</code>。同じ 7 でも、桁の並びが違います。3・5・7 進は、形を省けます。`)), 488))
    + panel(col(16, serifH('同じ語の書き方'), writing), 1000),
    foot: `基数・形・幅の違う語どうしの演算、範囲に入らない整数や桁、読めない文字は、JavaScript では <code style="font-family: ${MONO}">RangeError</code> になります。<br>加算・減算が範囲を超えるのはエラーではなく、一周した語と桁上げを返します。`,
  });
}

// ---- 7. 符号反転・比較・シフト・丸め ----
function signFig() {
  const S = 36, a = R.word(3, 5, 17), l = R.word(4, 3, 7, R.LEFT), nl = R.negate(l);
  assert.equal(nl.form, R.RIGHT);
  for (const n of all(3, 5)) {
    const w = R.word(3, 5, n);
    assert.deepEqual(R.negate(w).digits, w.digits.map(x => -x || 0));
    assert.equal(R.toInteger(R.shift(w, -1)), Math.round(n / 3) || 0); // 奇数の基数では、ちょうど半分が無い
    assert.equal(R.sign(w), Math.sign(n));
  }
  const neg = card(col(14, serifH('符号反転は、桁ごとに符号を変える', 17),
    col(8, rowOf('17', cells(a, S), reading(a)), rowOf('negate', cells(R.negate(a), S), reading(R.negate(a)))),
    col(8, rowOf(tag('L', LEFT_C), cells(l, S), reading(l)), rowOf(tag('R', RIGHT_C), cells(nl, S), reading(nl))),
    note('補数も、符号の桁も要りません。<br>4・6 進では、左寄せの語を反転すると右寄せの語になります。')), 488);

  // 比較: 上の桁から見て、最初に違う桁で決まる
  const x = R.word(5, 3, -8), y = R.word(5, 3, 3), first = high(x).findIndex((v, i) => v !== high(y)[i]);
  for (const n of all(5, 3)) for (const m of all(5, 3)) {
    const p = high(R.word(5, 3, n)), q = high(R.word(5, 3, m)), i = p.findIndex((v, k) => v !== q[k]);
    assert.equal(R.compare(R.word(5, 3, n), R.word(5, 3, m)), i < 0 ? 0 : Math.sign(p[i] - q[i]));
  }
  const top = high(x).findIndex(v => v !== 0);
  assert.equal(R.sign(x), Math.sign(high(x)[top]));
  const cmp = card(col(14, serifH('比較と符号は、上の桁から見る', 17),
    col(8, rowOf(num(-8), cells(x, S, i => (i === first ? { ring: INK } : {})), reading(x)), rowOf('3', cells(y, S, i => (i === first ? { ring: INK } : {})), reading(y))),
    note(`上から見て、最初に違う桁（黒い輪郭）の大小が、語の大小です。<br>${glyph(high(x)[first])} は ${high(y)[first]} より小さいので、<code style="font-family: ${MONO}">compare</code> は ${num(R.compare(x, y))}。`),
    small(`<code style="font-family: ${MONO}">sign</code> は、0 でないいちばん上の桁の符号です。−8 では ${glyph(high(x)[top])} なので ${num(R.sign(x))}。<br>5 進 3 桁の総当たりで確かめました。`)), 488);

  const up = R.shift(a, 1), down = R.shift(a, -1);
  const sh = card(col(14, serifH('シフトは、基数を掛ける・割る', 17),
    col(8, rowOf('17', cells(a, S), reading(a)), rowOf('shift +1', cells(up, S), reading(up)), rowOf('shift −1', cells(down, S), reading(down))),
    note(`上へ 1 桁で 3 倍（${R.toInteger(up)}）。下へ 1 桁は、3 で割ったいちばん近い整数です（17 ÷ 3 = 5.67 → ${R.toInteger(down)}）。`),
    small('空いた桁は 0、はみ出した桁は捨てます。')), 488);

  const r1 = R.word(5, 3, 38), r2 = R.word(5, 3, 37);
  for (const n of all(5, 3)) { const got = R.toInteger(R.round(R.word(5, 3, n), 1)); assert.ok(got % 5 === 0 && Math.abs(got - n) <= 2); }
  assert.throws(() => R.round(R.word(4, 3, 7, R.LEFT), 1), RangeError);
  const low = i => (i === 2 ? { ring: INK } : {});
  const rd = card(col(14, serifH('丸めは、下の桁を 0 にするだけ', 17),
    row(28,
      col(8, rowOf('38', cells(r1, S, low), '', 44), rowOf('round', cells(R.round(r1, 1), S, low), `= ${R.toInteger(R.round(r1, 1))}`, 44)),
      col(8, rowOf('37', cells(r2, S, low), '', 28), rowOf('', cells(R.round(r2, 1), S, low), `= ${R.toInteger(R.round(r2, 1))}`, 28))),
    note('5 進の下の桁は −2〜2 なので、切った分は基数の半分を超えません。切るだけで、いちばん近い 5 の倍数になります。'),
    small(`3・5・7 進だけの演算です。左寄せ・右寄せでは成り立ちません。`)), 488);

  return page({
    title: '符号反転・比較・シフト・丸め',
    sub: '平衡 n 進では、どれも桁を見るだけで決まる。補数も符号の桁も要らない（3 進 5 桁と 5 進 3 桁の例）',
    body: even(24, neg, cmp) + even(24, sh, rd),
    foot: `<code style="font-family: ${MONO}">toForm(w, form)</code> は、4・6 進の語を、同じ数のままもう一方の形の桁で書き直します。入らなければ桁上げが出ます。`,
  });
}

// ---- 8. 乗算と除算 ----
function mulDivFig() {
  const S = 40, a = R.word(3, 5, 100), b = R.word(3, 5, 50), p = R.multiply(a, b), [, max] = R.range(3, 5);
  const hi = R.toInteger(p.high), lo = R.toInteger(p.low);
  assert.ok(5000 > max && hi * 3 ** 5 + lo === 5000);
  const lab = (t, w = 84) => `<div style="flex: none; width: ${w}px; font-family: ${MONO}; font-size: 16px; line-height: ${S}px; text-align: right; white-space: nowrap">${t}</div>`;
  const five = (S + 4) * 5 - 4;
  const product = `<div style="display: flex; flex-direction: column; gap: 6px; flex: none">
${line(10, lab('100'), `<div style="width: ${five + 16}px"></div>`, cells(a, S))}
${line(10, lab('× 50'), `<div style="width: ${five + 16}px"></div>`, cells(b, S))}
<div style="margin-left: 94px; height: 2px; background: ${INK}"></div>
${line(10, lab('5000'), cells(p.high, S), `<div style="width: 6px"></div>`, cells(p.low, S))}
${line(10, lab(''), `<div style="width: ${five}px; text-align: center">${mono(`high = ${hi}`, 14)}</div>`, `<div style="width: 6px"></div>`, `<div style="width: ${five}px; text-align: center">${mono(`low = ${num(lo)}`, 14)}</div>`)}
</div>`;

  // 除算: 最近接の余り
  const D = (n, m) => { const q = R.divide(R.word(3, 5, n), R.word(3, 5, m)); return [R.toInteger(q.quotient), R.toInteger(q.remainder)]; };
  assert.deepEqual([D(8, 3), D(7, 2), D(-7, 2), D(100, 7)], [[3, -1], [3, 1], [-3, -1], [14, 2]]);
  for (const n of all(3, 5)) {
    const w = R.word(3, 5, n), [q, r] = D(n, 3);
    assert.equal(r, w.digits[0]); assert.equal(q, R.toInteger(R.shift(w, -1))); // 3 で割った余りは、いちばん下の桁
    for (const m of [2, 3, 5, 7, -4]) { const [qq, rr] = D(n, m); assert.ok(qq * m + rr === n && Math.abs(rr) * 2 <= Math.abs(m)); }
  }
  const x = v => 30 + v * 40, Y = 44;
  const lineSvg = svg(460, 104, '数直線。8 は、3 の倍数の 6 より 9 に近い。8 = 3 × 3 − 1',
    `<path d="M ${x(0)} ${Y} L ${x(9.6)} ${Y}" stroke="#aeb5bd" stroke-width="2" fill="none"></path>
${span(0, 9).map(v => `<path d="M ${x(v)} ${Y - (v % 3 ? 4 : 8)} L ${x(v)} ${Y + (v % 3 ? 4 : 8)}" stroke="${v % 3 ? '#aeb5bd' : INK}" stroke-width="${v % 3 ? 1.5 : 2}"></path>${v % 3 ? '' : label(`${v}`, x(v), Y + 28, { mono: true, color: INK, fs: 14, weight: 600 })}`).join('')}
<circle cx="${x(8)}" cy="${Y}" r="6" fill="${INK}"></circle>${label('8', x(8), Y - 16, { mono: true, color: INK, fs: 14, weight: 600 })}
<path d="M ${x(9)} ${Y + 40} L ${x(8) + 6} ${Y + 40}" fill="none" stroke="${NEG}" stroke-width="2"></path>${arrow(x(8) + 14, Y + 40, x(8), Y + 40, { color: NEG })}
${label('3 × 3', x(9) + 8, Y + 45, { anchor: 'start', mono: true, color: INK })}${label('− 1', x(8) - 8, Y + 45, { anchor: 'end', mono: true, color: NEG, weight: 600 })}
<path d="M ${x(6)} ${Y - 26} L ${x(8) - 14} ${Y - 26}" fill="none" stroke="#aeb5bd" stroke-width="2" stroke-dasharray="4 5"></path>${label('切り捨てなら 2 余り 2', x(6), Y - 32, { anchor: 'start' })}`);
  const ns = span(4, 10), T = 44;
  const hd = s => `<div style="font-size: 13px; line-height: ${T}px; color: ${SUB}; white-space: nowrap">${s}</div>`;
  const numCell = v => `<div style="width: ${T}px; text-align: center; font-family: ${MONO}; font-size: 16px; line-height: ${T}px">${num(v)}</div>`;
  const tableOf = `<div style="display: grid; grid-template-columns: 96px repeat(${ns.length}, ${T}px); gap: 4px; align-items: center">
${hd('割られる数')}${ns.map(numCell).join('')}
${hd('商')}${ns.map(n => numCell(D(n, 3)[0])).join('')}
${hd('余り')}${ns.map(n => cell(D(n, 3)[1], T)).join('')}
</div>`;
  return page({
    title: '乗算と除算',
    sub: '積は 2 語ぶんで返す。除算の余りは、いちばん近い倍数からのずれ（平衡 3 進 5 桁の例）',
    body: panel(row(48, col(18, serifH('100 × 50 は 2 語になる'), product),
      `<div style="width: 380px; padding-top: 46px; display: flex; flex-direction: column; gap: 10px">${note(`5000 は 1 語（±${max}）に入りません。<br><code style="font-family: ${MONO}">multiply</code> は、上の語 <code style="font-family: ${MONO}">high</code> と下の語 <code style="font-family: ${MONO}">low</code> を返します。`)}${note(`${hi} × 243 + (${num(lo)}) = 5000。<br>243 は 3 の 5 乗です。`)}${small('multiply は 3・5・7 進にあります。')}</div>`), 1000)
    + panel(col(18, serifH('余りは、いちばん近い倍数からのずれ'), row(48,
      col(10, small('8 ÷ 3'), lineSvg, note(`8 は 6 より 9 に近いので、商は 3、余りは −1 です（8 = 3 × 3 − 1）。`, 460)),
      col(10, small('3 で割る'), tableOf,
        note(`3 で割った余りは −1・0・1 のどれかで、平衡 3 進のいちばん下の桁と同じです。商は <code style="font-family: ${MONO}">shift(w, −1)</code> と同じになります。`, 444)))), 1000),
    foot: `|余り| は |除数| の半分以下です。ちょうど半分のときは、商を 0 に近い方にします（7 ÷ 2 は 3 余り 1、−7 ÷ 2 は −3 余り −1）。<br>除算は語を整数に直して行い、桁ごとに商を決める除算回路の再現ではありません。`,
  });
}

// ---- 9. 1 桁の論理と兄弟パッケージ ----
function logicFig() {
  const S = 40, a = R.word(3, 3, 5), b = R.word(3, 3, -5), and = R.and(a, b), or = R.or(a, b), not = R.not(a);
  assert.deepEqual(and.digits, a.digits.map((x, i) => Math.min(x, b.digits[i])));
  assert.deepEqual(or.digits, a.digits.map((x, i) => Math.max(x, b.digits[i])));
  assert.deepEqual(not, R.negate(a));
  assert.deepEqual(R.digitwise(Math.min, a, b), and);
  assert.deepEqual(R.digitwise((u, v) => Math.max(u, v), a, b), or);
  const val = w => mono(`= ${num(R.toInteger(w))}`, 14, SUB);
  const logic = col(8,
    rowOf('a', cells(a, S), `= ${num(R.toInteger(a))}`, 92), rowOf('b', cells(b, S), `= ${num(R.toInteger(b))}`, 92),
    `<div style="margin-left: 104px; width: ${S * 3 + 8}px; height: 1px; background: ${RULE}"></div>`,
    rowOf('and(a, b)', cells(and, S), `= ${num(R.toInteger(and))}`, 92), rowOf('or(a, b)', cells(or, S), `= ${num(R.toInteger(or))}`, 92), rowOf('not(a)', cells(not, S), `= ${num(R.toInteger(not))}`, 92));

  // 符号なしの桁と、兄弟パッケージでの並び
  const MAP = [[3, R.BALANCED, 'trit-logic', ['false', 'null', 'true']], [5, R.BALANCED, 'quint-logic', ['0', '1', '2', '3', '4']], [4, R.LEFT, 'quadit-logic', ['W', 'X', 'Y', 'Z']], [4, R.RIGHT, 'quadit-logic', ['W', 'X', 'Y', 'Z']]];
  const C = 36, sub13 = s => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}; white-space: nowrap">${s}</div>`;
  const mapRow = ([base, form, pkg, names]) => {
    const [lo, hi] = R.digitRange(base, form), ds = span(lo, hi);
    ds.forEach((d, i) => assert.equal(R.toUnsigned(R.fromDigits(base, [d], form))[0], i));
    const kind = form === R.LEFT ? tag('L', LEFT_C) : form === R.RIGHT ? tag('R', RIGHT_C) : '';
    return `<div><div style="display: flex; align-items: center; gap: 8px; height: ${C}px"><b style="font-family: ${SERIF}; font-size: 17px; font-weight: 600; white-space: nowrap">${base} 進</b>${kind}</div>${sub13(pkg)}</div>
<div style="display: grid; grid-template-columns: repeat(5, ${C}px); gap: 2px 4px; justify-items: center">${ds.map(d => cell(d, C)).join('')}${'<div></div>'.repeat(5 - ds.length)}${ds.map((d, i) => `<div style="font-family: ${MONO}; font-size: 13px; line-height: 18px; color: ${SUB}">${i}</div>`).join('')}</div>
<div style="display: grid; grid-template-columns: repeat(5, 40px); gap: 4px; justify-items: center; align-self: start; height: ${C}px; align-items: center">${names.map(n => `<div style="font-family: ${MONO}; font-size: 12px; font-weight: 600">${n}</div>`).join('')}</div>`;
  };
  const mapping = `<div style="display: grid; grid-template-columns: 96px auto auto; column-gap: 24px; row-gap: 14px; align-items: start">
<div></div>${sub13('桁 d と、符号なしの桁 u')}${sub13('兄弟での並び')}
${MAP.map(mapRow).join('\n')}
</div>`;
  return page({
    title: '1 桁の論理と兄弟パッケージ',
    sub: '3・5・7 進の and・or・not は桁ごとの小・大・反転。ほかの論理は、桁を符号なしに直して兄弟パッケージへ渡す',
    body: even(24,
      panel(col(16, serifH('桁ごとの小・大・反転'), logic,
        note(`<code style="font-family: ${MONO}">and</code> は桁ごとの小さい方、<code style="font-family: ${MONO}">or</code> は大きい方、<br><code style="font-family: ${MONO}">not</code> は符号反転です（3 進 3 桁の例）。<br>Libra の AND・OR・NOT と同じ決まりです。`)), 372),
      panel(col(16, serifH('符号なしの桁にして、兄弟へ渡す'), mapping,
        note(`<code style="font-family: ${MONO}">digitwise(fn, a, b)</code> は、符号なしの桁ごとに <code style="font-family: ${MONO}">fn</code> を当てます。<code style="font-family: ${MONO}">digitwise(Math.min, a, b)</code> は <code style="font-family: ${MONO}">and(a, b)</code> と同じ結果です。`)), 604)),
    foot: 'つなぐのは並びの番号だけで、値の意味は重ねません。trit-logic の null は「並びの 1 番」に当たるだけで、平衡三進数の 0 と同じものではありません。<br>兄弟の関数は使う側が渡し、このパッケージは兄弟を読み込みません。6 進と 7 進は、符号なしの桁（0〜5、0〜6）への変換だけです。',
  });
}

// ---- 10. 先行事例との対応 ----
function priorFig() {
  const S = 32, libra = R.parse(3, '11#01'), a = R.word(3, 5, 17), r1 = R.word(5, 3, 38);
  assert.equal(R.toInteger(libra), 100); assert.equal(libra.digits.length, 5);
  assert.deepEqual(R.digitRange(3), [-1, 1]);
  for (const base of [3, 5, 7]) { const [lo, hi] = R.digitRange(base); assert.equal(lo, -hi); }
  for (const base of [4, 6]) assert.throws(() => R.digitRange(base), RangeError);
  const who = (name, by) => `<div style="width: 180px; flex: none"><div style="font-family: ${SERIF}; font-size: 18px; line-height: 26px; font-weight: 600">${name}</div><div style="font-size: 13px; line-height: 20px; color: ${SUB}">${by}</div></div>`;
  const facts = xs => `<div style="width: 280px; flex: none; display: flex; flex-direction: column; gap: 4px">${xs.map(x => `<div style="font-size: 14px; line-height: 22px">${x}</div>`).join('')}</div>`;
  const fn = s => `<code style="font-family: ${MONO}; font-size: 13px">${s}</code>`;
  const item = (name, by, known, demo) => card(row(28, who(name, by), facts(known), `<div style="display: flex; flex-direction: column; gap: 10px">${demo.join('')}</div>`), 1000);
  const to = svg(28, 16, 'から', arrow(2, 8, 26, 8, { color: SUB }));
  return page({
    title: '先行事例との対応',
    sub: '確かめた範囲だけを書く。左から、先行事例、確かめたこと、このパッケージで当たるもの',
    body: item('Libra the Processor', 'きっちー電子', ['値は −1・0・+1', 'AND は min、OR は max、<br>NOT は符号反転', '語は 5 トリット。−1 を # と書く'], [
      line(12, mono('11#01', 16, INK, 600), to, cells(libra, S), mono('= 100', 14, SUB)),
      small(`3 進・幅 5 の語、${fn('and')}・${fn('or')}・${fn('not')}、${fn('parse')} の #`)])
    + item('Setun', 'Brusentsov ら', ['桁は {−1, 0, 1}', '補数が要らない。符号が 3 値', '下の桁を切るだけで最適な丸めになる'], [
      line(12, cells(a, S), to, cells(R.negate(a), S)),
      small(`${fn('negate')}（17 が −17）、${fn('sign')}・${fn('compare')}（−1・0・+1）、<br>${fn('round')}（5 進の 38 が ${R.toInteger(R.round(r1, 1))}）`)])
    + item('OEIS Wiki', '平衡 n 進の定義', ['平衡 n 進は、奇数の基数で定義される'], [
      col(6, ...[3, 5, 7].map(base => line(10, mono(`${base} 進`, 13, SUB), strip(span(...R.digitRange(base)).map(d => cell(d, 26)), 2)))),
      small('3・5・7 進の桁。0 の左右が同じ個数')]),
    foot: `Libra の命令セットや回路の動作は再現していません。4・6 進の「左寄せ・右寄せの 2 本の信号」は、このパッケージの取り決めです。<br>偶数の基数の符号付き桁の一般論は、確かめていません。出典は docs/REQUIREMENTS.md の 8 節にあります。`,
  });
}

// ---- 11. 符号付き桁和を保つ 7 語 ----
function signedSumFig() {
  const { rows, back } = signedSumExample();
  assert.deepEqual(rows.map(r => r.value), [-8, -6, 2, 0, -2, 6, 8]);
  const zero = rows[3], eight = rows[6];
  assert.deepEqual([zero.nonzero, eight.nonzero], [0, 2]);
  assert.deepEqual(high(eight.word), [1, 0, -1]);

  const header = ['順', '各桁に +1', '平衡三進', '整数値', '前の語からの差'];
  // 差は桁と同じ色の約束（+1 は青、−1 は赤、0 は灰）で、3 桁の位置をそろえて書く
  const deltaCols = ds => `<div style="display:grid;grid-template-columns:repeat(3,38px);text-align:center">${ds.map(d => mono(d ? signed(d) : '0', 18, fg(d), d ? 600 : 400)).join('')}</div>`;
  const tagNo = n => `<span style="flex:none;width:44px;font-size:16px;color:${SUB};white-space:nowrap">${n} 番</span>`;
  const tableRow = (items, bg = 'white') => `<div style="display:grid;grid-template-columns:48px 102px 146px 88px 152px;align-items:center;text-align:center;background:${bg};padding:10px 0;border-bottom:1px solid ${RULE}">
    ${items.map(x => `<div style="display:flex;justify-content:center">${x}</div>`).join('')}
  </div>`;
  const table = tableRow(header.map(h => `<b>${h}</b>`), '#f3f4f6') +
    rows.map(({ unsigned, word, value, move }, i) => tableRow([
      mono(i + 1, 17, SUB), mono(unsigned.join(''), 20), cells(word, 36), mono(num(value), 21, INK, 600),
      move ? deltaCols(move.delta) : mono('—', 18, SUB),
    ], i === 3 || i === 6 ? '#fff6e3' : 'white')).join('');
  const read = ({ word, value, nonzero }, n) => col(8,
    line(14, tagNo(n), cells(word, 42), mono('= ' + num(value), 24, INK, 700)),
    note(`桁和 0　／　非ゼロ桁 ${nonzero} 個`));
  const example = panel(col(16,
    serifH('4 番と 7 番を比べる'),
    read(zero, 4), read(eight, 7),
    note('左の桁を 1 増やし、右の桁を 1 減らす。<br>桁和の差は 1 − 1 = 0。<br>整数値の差は 9 − 1 = 8。')), 428);
  const end = card(col(12,
    serifH('7 番で停止'),
    line(12, tagNo(7), cells(eight.word, 34), mono('→', 20, SUB), tagNo(1), cells(rows[0].word, 34)),
    note(`先頭へ戻すと差は (${back.delta.map(signed).join(', ')})。<br>L1 = ${back.l1} で、1 単位の移動にはならない。`)), 428);
  return page({
    title: '平衡三進　桁和が 0 でも、整数値は変わる',
    sub: '上位から a、b、c と書く。桁和は a + b + c、整数値は 9a + 3b + c。上線の付いた 1 は −1 を表す。',
    body: row(36, col(16, serifH('反射順から取り出した 7 語'), `<div>${table}</div>`,
      note('先頭から末尾までの 6 回は、毎回 1 桁が +1、別の 1 桁が −1。<br>各桁の差の絶対値を足すと、どの移動も L1 = 2。')),
      col(20, example, end)),
    foot: '左表の「各桁に +1」は通常三進の桁和 3 の列。右上の比較は表で色を付けた 2 語の例で、連続する 1 歩とは異なる。',
  }).replaceAll('font-size: 14px', 'font-size: 16px');
}

export const figures = {
  RadixDigits: { title: 'RadixDigits', png: 'digits.png', html: digitsFig() },
  RadixWord: { title: 'RadixWord', png: 'word.png', html: wordFig() },
  RadixTables: { title: 'RadixTables', png: 'tables.png', html: tablesFig() },
  RadixDual: { title: 'RadixDual', png: 'dual.png', html: dualFig() },
  RadixRaid: { title: 'RadixRaid', png: 'raid.png', html: raidFig() },
  RadixLayout: { title: 'RadixLayout', png: 'layout.png', html: layoutFig() },
  RadixSign: { title: 'RadixSign', png: 'sign_shift.png', html: signFig() },
  RadixMulDiv: { title: 'RadixMulDiv', png: 'mul_div.png', html: mulDivFig() },
  RadixLogic: { title: 'RadixLogic', png: 'digit_logic.png', html: logicFig() },
  RadixPrior: { title: 'RadixPrior', png: 'prior.png', html: priorFig() },
  RadixSignedSum: { title: 'RadixSignedSum', png: 'signed_sum.png', html: signedSumFig() },
};
