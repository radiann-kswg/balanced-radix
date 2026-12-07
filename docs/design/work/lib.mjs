// 図の共通部品。マスの値は呼び出し側が実装を実行して渡す。
export const SANS = "'BIZ UDPGothic', 'Noto Sans JP', 'Yu Gothic', 'Hiragino Sans', sans-serif";
export const SERIF = "'Noto Serif JP', 'BIZ UDPMincho', 'Yu Mincho', 'Hiragino Mincho ProN', serif";
export const MONO = "'Cascadia Mono', Consolas, 'BIZ UDGothic', monospace";
export const INK = '#222222', SUB = '#5c6166', PANEL = '#f3f4f6', RULE = '#d5d8dc';

export const code = (s, fs = 14) => `<span style="font-family: ${MONO}; font-size: ${fs}px">${s}</span>`;
export const h2 = (s, sub = '') => `<div style="white-space: nowrap; line-height: 24px"><b style="font-family: ${MONO}; font-size: 16px">${s}</b>${sub ? `<span style="margin-left: 12px; font-size: 13px; color: ${SUB}">${sub}</span>` : ''}</div>`;
export const serifH = (s, fs = 18) => `<div style="font-family: ${SERIF}; font-size: ${fs}px; line-height: ${fs + 10}px; font-weight: 600">${s}</div>`;
export const note = (s, w = '') => `<div style="${w ? `width: ${w}px; ` : ''}font-size: 14px; line-height: 22px; color: ${INK}">${s}</div>`;
export const small = s => `<div style="font-size: 13px; line-height: 20px; color: ${SUB}">${s}</div>`;
export const col = (gap, ...xs) => `<div style="display: flex; flex-direction: column; gap: ${gap}px">${xs.join('')}</div>`;
export const row = (gap, ...xs) => `<div style="display: flex; gap: ${gap}px; align-items: flex-start">${xs.join('')}</div>`;
export const panel = (inner, w, extra = '') => `<div style="box-sizing: border-box; ${w ? `width: ${w}px; ` : ''}padding: 24px; border-radius: 16px; background: ${PANEL}; ${extra}">${inner}</div>`;
export const card = (inner, w) => `<div style="box-sizing: border-box; ${w ? `width: ${w}px; ` : ''}padding: 18px 20px; border-radius: 12px; border: 1px solid ${RULE}; background: #ffffff">${inner}</div>`;

export function page({ title, sub, body, foot }) {
  return `<div style="position: relative; width: 1128px; height: {{H}}; box-sizing: border-box; padding: 52px 64px 56px; background: #ffffff; color: ${INK}; font-family: ${SANS}">
<h1 style="margin: 0; white-space: nowrap; font-family: ${SERIF}; font-size: 26px; line-height: 36px; font-weight: 600">${title}</h1>
<p style="margin: 4px 0 0; white-space: nowrap; font-size: 14px; line-height: 20px; color: ${SUB}">${sub}</p>
<div style="margin-top: 36px; display: flex; flex-direction: column; gap: 36px">
${body}
</div>${foot ? `
<div style="margin-top: 36px; padding-top: 22px; border-top: 1px solid ${RULE}; font-size: 14px; line-height: 22px; color: ${SUB}">${foot}</div>` : ''}
</div>`;
}

// ---- SVG ----
const f1 = n => Math.round(n * 10) / 10;
// 矢印（頭は三角形で描く。marker を使わないので id がぶつからない）
export function arrow(x1, y1, x2, y2, { dash = false, color = INK, head = true, width = 2 } = {}) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const hx = head ? x2 - ux * 9 : x2, hy = head ? y2 - uy * 9 : y2;
  let s = `<path d="M ${f1(x1)} ${f1(y1)} L ${f1(hx)} ${f1(hy)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dash ? ' stroke-dasharray="6 6"' : ''}></path>`;
  if (head) s += `<path d="M ${f1(x2)} ${f1(y2)} L ${f1(x2 - ux * 11 - uy * 5)} ${f1(y2 - uy * 11 + ux * 5)} L ${f1(x2 - ux * 11 + uy * 5)} ${f1(y2 - uy * 11 - ux * 5)} Z" fill="${color}" stroke="none"></path>`;
  return s;
}
// 2 点の間を、両端の円の半径ぶん縮めた矢印
export function link(p, q, r, opts) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
  return arrow(p[0] + ux * r, p[1] + uy * r, q[0] - ux * r, q[1] - uy * r, opts);
}
export const label = (s, x, y, { anchor = 'middle', fs = 13, color = SUB, mono = false, weight = 400 } = {}) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font-family: ${mono ? MONO : SANS}; font-size: ${fs}px; font-weight: ${weight}; fill: ${color}">${s}</text>`;
export const svg = (w, h, aria, inner) => `<svg role="img" aria-label="${aria}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display: block; flex: none">${inner}</svg>`;
