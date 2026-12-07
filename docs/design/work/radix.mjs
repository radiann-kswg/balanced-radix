// README の図（5 枚）。node build.mjs radix で書き出す。
// 図に書く桁・数・文は、実装（js/balanced-radix.js）を実行して作り、言い切る文は assert で確かめる
import assert from 'node:assert/strict';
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

export const figures = {
  RadixDigits: { title: 'RadixDigits', png: 'digits.png', html: digitsFig() },
  RadixWord: { title: 'RadixWord', png: 'word.png', html: wordFig() },
  RadixTables: { title: 'RadixTables', png: 'tables.png', html: tablesFig() },
  RadixDual: { title: 'RadixDual', png: 'dual.png', html: dualFig() },
  RadixRaid: { title: 'RadixRaid', png: 'raid.png', html: raidFig() },
};
