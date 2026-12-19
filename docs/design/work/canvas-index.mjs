// キャンバス「リポジトリ README 図解」の project/canvas.json に、balanced-radix のページと 11 枚の図の枠を書き足す。
// 使い方: node canvas-index.mjs <読み出した canvas.json> <書き出し先の canvas.json>
// 図の高さは out/radix/sizes.json（node build.mjs radix が書く）から取る。ほかのページの枠には触れない。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , src, dst] = process.argv;
if (!src || !dst) throw new Error('usage: node canvas-index.mjs <in canvas.json> <out canvas.json>');
const here = dirname(fileURLToPath(import.meta.url));
const sizes = JSON.parse(readFileSync(join(here, 'out', 'radix', 'sizes.json'), 'utf8'));
const index = JSON.parse(readFileSync(src, 'utf8'));

// 枠の名前（キャンバスの枠の上に出る）。1 行に 4 枚ずつ並べる
const titles = {
  RadixDigits: '基数ごとの桁',
  RadixWord: '語と桁上げ',
  RadixTables: '1 桁の加算と乗算',
  RadixDual: '2 本の信号（4・6 進）',
  RadixRaid: 'RAID 風のデータ保守',
  RadixLayout: '語の中身と書き方',
  RadixSign: '符号反転・比較・シフト・丸め',
  RadixMulDiv: '乗算と除算',
  RadixLogic: '1 桁の論理と兄弟パッケージ',
  RadixPrior: '先行事例との対応',
  RadixSignedSum: '平衡三進の桁和と整数値',
};
const names = Object.keys(titles);
for (const n of names) if (!sizes[n]) throw new Error(`sizes.json に ${n} が無い。先に node build.mjs radix`);

if (!index.pages.some(p => p.id === 'radix')) index.pages.push({ id: 'radix', name: 'balanced-radix' });
const W = 1128, GAP_X = 80, GAP_Y = 120, PER_ROW = 4;
let y = 0;
for (let r = 0; r < names.length; r += PER_ROW) {
  const row = names.slice(r, r + PER_ROW);
  row.forEach((n, i) => {
    const key = `${n}.dc.html`;
    // 人がキャンバス上で動かした枠は位置を保ち、高さと名前だけ更新する
    const old = index.boards[key];
    index.boards[key] = { ...(old ?? { x: i * (W + GAP_X), y }), w: W, h: sizes[n].h, title: titles[n], page: 'radix' };
    if (!index.order.includes(key)) index.order.push(key);
  });
  y += Math.max(...row.map(n => sizes[n].h)) + GAP_Y;
}
writeFileSync(dst, JSON.stringify(index, null, 1));
console.log(`${names.length} boards on page radix -> ${dst}`);
